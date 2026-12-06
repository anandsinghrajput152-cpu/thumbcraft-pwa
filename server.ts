import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredPin {
  salt: string;
  hash: string;
}

interface OtpRecord {
  code: string;
  expiresAt: number;
  name: string;
}

let claimedOwnerPin: StoredPin | null = null;
const otpStore = new Map<string, OtpRecord>();

function hashPin(pin: string, salt: string): string {
  return crypto.scryptSync(pin, salt, 64).toString('hex');
}

function verifyPinAgainstHash(pin: string, stored: StoredPin): boolean {
  const derived = crypto.scryptSync(pin, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(payload: Record<string, unknown>, ttlMs: number): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + ttlMs;
  const body = Buffer.from(JSON.stringify({ ...payload, exp: expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return { token: `${body}.${sig}`, expiresAt };
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function isOwnerTokenValid(req: Request): boolean {
  const token = getBearerToken(req);
  if (!token) return false;
  const payload = verifyToken(token);
  return payload !== null && payload.role === 'owner';
}

function getEnvOwnerPin(): string {
  return (process.env.OWNER_PIN || '').trim();
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

// Shared preview/fallback studio state stored safely in memory on the server
// so mobile-OTP clients and owner actions stay consistent across API calls.
interface ServerStudioState {
  orders: Record<string, unknown>[];
  portfolio: Record<string, unknown>[];
  settings: {
    defaultPrice: number;
    defaultDeliveryHours: number;
    ownerWhatsapp: string;
    ownerEmail: string;
    supportWhatsapp: string;
    supportEmail: string;
    apkDownloadUrl: string;
    apkVersion: string;
    apkFileSize: string;
  };
}

const serverStudioState: ServerStudioState = {
  orders: [],
  portfolio: [],
  settings: {
    defaultPrice: 19,
    defaultDeliveryHours: 6,
    ownerWhatsapp: '919876543210',
    ownerEmail: 'studio@thumbcraft.in',
    supportWhatsapp: '919876543210',
    supportEmail: 'support@thumbcraft.in',
    apkDownloadUrl: '/downloads/thumbcraft.apk',
    apkVersion: 'v1.0.0',
    apkFileSize: '18.4 MB',
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Owner PIN status
  app.get('/api/owner/status', (_req: Request, res: Response) => {
    const envPin = getEnvOwnerPin();
    res.json({
      pinConfigured: Boolean(envPin) || claimedOwnerPin !== null,
      envOverride: Boolean(envPin),
    });
  });

  // First-run inline Owner PIN setup (locks once claimed or if OWNER_PIN env is set)
  app.post('/api/owner/setup-pin', (req: Request, res: Response) => {
    const envPin = getEnvOwnerPin();
    if (envPin || claimedOwnerPin !== null) {
      res.status(409).json({ error: 'Owner PIN is already configured. Please verify your existing PIN.' });
      return;
    }
    const pin = sanitizeText(req.body?.pin, 12);
    if (!/^\d{4,12}$/.test(pin)) {
      res.status(400).json({ error: 'PIN must be 4 to 12 digits.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    claimedOwnerPin = { salt, hash: hashPin(pin, salt) };
    const session = signToken({ role: 'owner' }, 4 * 60 * 60 * 1000);
    res.json({ ok: true, ...session });
  });

  // Owner PIN verification
  app.post('/api/owner/verify-pin', (req: Request, res: Response) => {
    const pin = sanitizeText(req.body?.pin, 12);
    if (!/^\d{4,12}$/.test(pin)) {
      res.status(400).json({ error: 'Enter a valid 4+ digit PIN.' });
      return;
    }
    const envPin = getEnvOwnerPin();
    let valid = false;
    if (envPin) {
      const a = Buffer.from(pin);
      const b = Buffer.from(envPin);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (claimedOwnerPin) {
      valid = verifyPinAgainstHash(pin, claimedOwnerPin);
    } else {
      res.status(400).json({ error: 'Owner PIN has not been set up yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect Owner PIN. / गलत ओनर पिन।' });
      return;
    }
    const session = signToken({ role: 'owner' }, 4 * 60 * 60 * 1000);
    res.json({ ok: true, ...session });
  });

  // Mobile OTP send & verify
  app.post('/api/auth/send-otp', (req: Request, res: Response) => {
    const rawMobile = sanitizeText(req.body?.mobile, 20).replace(/\D/g, '');
    const name = sanitizeText(req.body?.name, 80);
    if (!/^\d{10}$/.test(rawMobile)) {
      res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
      return;
    }
    if (!name) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(rawMobile, {
      code,
      expiresAt: Date.now() + 5 * 60 * 1000,
      name,
    });
    res.json({ ok: true, previewOtp: code, expiresInSeconds: 300 });
  });

  app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
    const rawMobile = sanitizeText(req.body?.mobile, 20).replace(/\D/g, '');
    const code = sanitizeText(req.body?.code, 10);
    const record = otpStore.get(rawMobile);
    if (!record || record.expiresAt < Date.now()) {
      res.status(401).json({ error: 'OTP expired or not requested. Please request a new OTP.' });
      return;
    }
    if (record.code !== code) {
      res.status(401).json({ error: 'Invalid OTP code. / गलत ओटीपी।' });
      return;
    }
    otpStore.delete(rawMobile);
    const uid = `mob_${rawMobile}`;
    const session = signToken({ role: 'client', uid, mobile: rawMobile, name: record.name }, 24 * 60 * 60 * 1000);
    res.json({
      ok: true,
      user: {
        uid,
        name: record.name,
        mobile: rawMobile,
        email: '',
        authMode: 'mobile',
      },
      ...session,
    });
  });

  // Public studio settings & portfolio read for fallback / mobile sessions
  app.get('/api/studio/state', (_req: Request, res: Response) => {
    res.json({
      settings: serverStudioState.settings,
      portfolio: serverStudioState.portfolio,
      orders: serverStudioState.orders,
    });
  });

  app.post('/api/studio/orders', (req: Request, res: Response) => {
    const order = req.body?.order;
    if (!order || typeof order !== 'object' || typeof order.id !== 'string') {
      res.status(400).json({ error: 'Invalid order payload.' });
      return;
    }
    const idx = serverStudioState.orders.findIndex((o) => o.id === order.id);
    if (idx >= 0) {
      serverStudioState.orders[idx] = order;
    } else {
      serverStudioState.orders.unshift(order);
    }
    res.json({ ok: true });
  });

  app.post('/api/studio/owner/settings', (req: Request, res: Response) => {
    if (!isOwnerTokenValid(req)) {
      res.status(401).json({ error: 'Owner authentication required.' });
      return;
    }
    const next = req.body?.settings;
    if (!next || typeof next !== 'object') {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }
    serverStudioState.settings = {
      defaultPrice: Math.max(1, Number(next.defaultPrice) || 19),
      defaultDeliveryHours: Math.max(1, Number(next.defaultDeliveryHours) || 6),
      ownerWhatsapp: sanitizeText(next.ownerWhatsapp, 24),
      ownerEmail: sanitizeText(next.ownerEmail, 120),
      supportWhatsapp: sanitizeText(next.supportWhatsapp, 24),
      supportEmail: sanitizeText(next.supportEmail, 120),
      apkDownloadUrl: sanitizeText(next.apkDownloadUrl, 500) || '/downloads/thumbcraft.apk',
      apkVersion: sanitizeText(next.apkVersion, 32) || 'v1.0.0',
      apkFileSize: sanitizeText(next.apkFileSize, 32) || '18.4 MB',
    };
    res.json({ ok: true, settings: serverStudioState.settings });
  });

  app.post('/api/studio/owner/portfolio', (req: Request, res: Response) => {
    if (!isOwnerTokenValid(req)) {
      res.status(401).json({ error: 'Owner authentication required.' });
      return;
    }
    const portfolio = req.body?.portfolio;
    if (!Array.isArray(portfolio)) {
      res.status(400).json({ error: 'Invalid portfolio list.' });
      return;
    }
    serverStudioState.portfolio = portfolio.slice(0, 40);
    res.json({ ok: true });
  });

  // Bilingual Ask THUMBCRAFT AI endpoint powered by Gemini 4 Hydrogen
  app.post('/api/ask-ai', async (req: Request, res: Response) => {
    const question = sanitizeText(req.body?.question, 500);
    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }

    const userName = sanitizeText(req.body?.userName, 80) || 'Creator';
    const latestOrder = req.body?.latestOrder && typeof req.body.latestOrder === 'object' ? req.body.latestOrder : null;
    const settings = req.body?.studioSettings && typeof req.body.studioSettings === 'object' ? req.body.studioSettings : serverStudioState.settings;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini AI key is not configured in environment secrets. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contextText = JSON.stringify({
        clientName: userName,
        latestOrder: latestOrder
          ? {
              id: latestOrder.id,
              title: latestOrder.title,
              ratio: latestOrder.ratio,
              status: latestOrder.status,
              decision: latestOrder.decision,
              payment: latestOrder.payment,
              price: latestOrder.price,
              deliveryHours: latestOrder.deliveryHours,
              statusNote: latestOrder.statusNote,
            }
          : null,
        studioPolicy: {
          fallbackPriceINR: settings.defaultPrice ?? 19,
          fallbackDeliveryHours: settings.defaultDeliveryHours ?? 6,
          supportWhatsapp: settings.supportWhatsapp || '919876543210',
          supportEmail: settings.supportEmail || 'support@thumbcraft.in',
          quoteWindowSeconds: 30,
          workflow: [
            '01. Order details received & reviewed by team.',
            '02. Final price & estimated delivery time shared within 30 seconds for client approval.',
            '03. Designing starts after client approval; track progress in Your Orders.',
            '04. Completion update + payment details or QR code sent on WhatsApp.',
            '05. Client sends payment screenshot to the same WhatsApp number for verification, then receives the final thumbnail.',
          ],
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Client question: "${question}"\n\nStudio & Order Context:\n${contextText}`,
        config: {
          systemInstruction:
            'You are the helpful THUMBCRAFT Studio Support Assistant. Answer the creator concisely using ONLY the provided context. Always provide a clear English answer AND a natural, friendly Hindi translation. Never invent order IDs, prices, or policies not in the context.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answerEn: {
                type: Type.STRING,
                description: 'Concise, helpful answer in English (2-4 sentences).',
              },
              answerHi: {
                type: Type.STRING,
                description: 'Accurate, friendly Hindi translation of the answer (Devanagari script).',
              },
            },
            required: ['answerEn', 'answerHi'],
          },
        },
      });

      const raw = (response.text || '{}').trim();
      const parsed = JSON.parse(raw) as { answerEn?: string; answerHi?: string };
      res.json({
        answerEn: parsed.answerEn || 'Please check Your Orders for the latest status.',
        answerHi: parsed.answerHi || 'कृपया नवीनतम अपडेट के लिए Your Orders देखें।',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reach Gemini AI service.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THUMBCRAFT studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
