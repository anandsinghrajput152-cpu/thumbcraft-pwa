import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { PortfolioSample, UserProfile } from '../types/studio';
import { cleanText, sanitizeSafeUrl } from '../utils/sanitize';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';

const PORTFOLIO_STORAGE_KEY = 'thumbcraft_portfolio_v1';

export const DEFAULT_PORTFOLIO_SAMPLES: PortfolioSample[] = [
  {
    id: 'sample_ultimate_gaming',
    title: 'ULTIMATE GAMING',
    imageUrl: '/src/assets/images/thumb_ultimate_gaming_1796534025659.jpg',
    gradient: 'from-[#3b1c7a] via-[#1b1f3b] to-[#0f3f3c]',
    category: 'Gaming',
    isPublic: true,
    createdAtIso: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'sample_big_reveal',
    title: 'BIG REVEAL',
    imageUrl: '/src/assets/images/thumb_big_reveal_1796534025734.jpg',
    gradient: 'from-[#78350f] via-[#2c1945] to-[#121a2d]',
    category: 'Creator Vlog',
    isPublic: true,
    createdAtIso: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'sample_top_5_secrets',
    title: 'TOP 5 SECRETS',
    imageUrl: '/src/assets/images/thumb_top_secrets_1796534025015.jpg',
    gradient: 'from-[#1e1b4b] via-[#12263a] to-[#0b3b2c]',
    category: 'Documentary',
    isPublic: true,
    createdAtIso: '2026-01-03T00:00:00.000Z',
  },
  {
    id: 'sample_new_challenge',
    title: 'NEW CHALLENGE',
    imageUrl: '/src/assets/images/thumb_new_challenge_1796534032412.jpg',
    gradient: 'from-[#5b21b6] via-[#1e293b] to-[#92400e]',
    category: 'Challenge',
    isPublic: true,
    createdAtIso: '2026-01-04T00:00:00.000Z',
  },
];

function readLocalPortfolio(): PortfolioSample[] {
  try {
    const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (!raw) return DEFAULT_PORTFOLIO_SAMPLES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as PortfolioSample[];
    }
    return DEFAULT_PORTFOLIO_SAMPLES;
  } catch {
    return DEFAULT_PORTFOLIO_SAMPLES;
  }
}

function writeLocalPortfolio(samples: PortfolioSample[]): void {
  try {
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(samples.slice(0, 40)));
  } catch {
    // Ignore storage quota limits
  }
}

async function syncPortfolioToServer(samples: PortfolioSample[], ownerToken?: string | null): Promise<void> {
  if (!ownerToken) return;
  try {
    await fetch('/api/studio/owner/portfolio', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ portfolio: samples }),
    });
  } catch {
    // Ignore offline error
  }
}

export const PortfolioService = {
  subscribePortfolio(
    authReady: boolean,
    user: UserProfile | null,
    onData: (samples: PortfolioSample[]) => void
  ): () => void {
    onData(readLocalPortfolio());

    if (!authReady || !user || user.authMode !== 'google' || !auth?.currentUser || !db) {
      return () => {};
    }

    const q = query(
      collection(db, 'portfolio'),
      where('isPublic', '==', true),
      limit(30)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          onData(readLocalPortfolio());
          return;
        }
        const items = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            title: cleanText(data.title, 80),
            imageUrl: sanitizeSafeUrl(data.imageUrl),
            gradient: cleanText(data.gradient, 160) || 'from-[#4c1d95] to-[#121a2d]',
            category: cleanText(data.category, 40) || 'Sample',
            isPublic: Boolean(data.isPublic),
            createdAtIso: new Date().toISOString(),
          } satisfies PortfolioSample;
        });
        writeLocalPortfolio(items);
        onData(items);
      },
      () => {
        // Silently retain local/default samples on error
        onData(readLocalPortfolio());
      }
    );

    return unsubscribe;
  },

  async addSample(
    title: string,
    imageUrl: string,
    user: UserProfile | null,
    ownerToken?: string | null
  ): Promise<PortfolioSample[]> {
    const cleanTitle = cleanText(title, 80);
    if (!cleanTitle) {
      throw new Error('Please enter a sample title.');
    }
    const safeImg = sanitizeSafeUrl(imageUrl);
    const id = `sample_${Date.now()}`;
    const sample: PortfolioSample = {
      id,
      title: cleanTitle.toUpperCase(),
      imageUrl: safeImg,
      gradient: 'from-[#5b21b6] via-[#1e293b] to-[#065f46]',
      category: 'Sample',
      isPublic: true,
      createdAtIso: new Date().toISOString(),
    };

    const next = [sample, ...readLocalPortfolio()];
    writeLocalPortfolio(next);
    void syncPortfolioToServer(next, ownerToken);

    if (user?.isAdmin && auth?.currentUser && db) {
      const path = `portfolio/${id}`;
      try {
        await setDoc(doc(db, 'portfolio', id), {
          id: sample.id,
          title: sample.title,
          imageUrl: sample.imageUrl.slice(0, 195000),
          gradient: sample.gradient,
          category: sample.category,
          isPublic: true,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }

    return next;
  },

  async removeSample(
    sampleId: string,
    user: UserProfile | null,
    ownerToken?: string | null
  ): Promise<PortfolioSample[]> {
    const next = readLocalPortfolio().filter((s) => s.id !== sampleId);
    writeLocalPortfolio(next);
    void syncPortfolioToServer(next, ownerToken);

    if (user?.isAdmin && auth?.currentUser && db) {
      const path = `portfolio/${sampleId}`;
      try {
        await deleteDoc(doc(db, 'portfolio', sampleId));
      } catch {
        // Sample may only exist in local defaults
      }
    }

    return next;
  },
};
