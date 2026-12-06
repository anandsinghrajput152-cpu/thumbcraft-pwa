import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { StudioSettings, UserProfile } from '../types/studio';
import { cleanText, formatWhatsappDigits, sanitizeSafeUrl } from '../utils/sanitize';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';

const SETTINGS_STORAGE_KEY = 'thumbcraft_settings_v1';

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  defaultPrice: 19,
  defaultDeliveryHours: 6,
  ownerWhatsapp: '919876543210',
  ownerEmail: 'studio@thumbcraft.in',
  supportWhatsapp: '919876543210',
  supportEmail: 'support@thumbcraft.in',
  apkDownloadUrl: '/downloads/thumbcraft.apk',
  apkVersion: 'v1.0.0',
  apkFileSize: '18.4 MB',
};

function readLocalSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    return {
      defaultPrice: Math.max(1, Number(parsed.defaultPrice) || 19),
      defaultDeliveryHours: Math.max(1, Number(parsed.defaultDeliveryHours) || 6),
      ownerWhatsapp: cleanText(parsed.ownerWhatsapp || DEFAULT_STUDIO_SETTINGS.ownerWhatsapp, 24),
      ownerEmail: cleanText(parsed.ownerEmail || DEFAULT_STUDIO_SETTINGS.ownerEmail, 120),
      supportWhatsapp: cleanText(parsed.supportWhatsapp || DEFAULT_STUDIO_SETTINGS.supportWhatsapp, 24),
      supportEmail: cleanText(parsed.supportEmail || DEFAULT_STUDIO_SETTINGS.supportEmail, 120),
      apkDownloadUrl: sanitizeSafeUrl(parsed.apkDownloadUrl) || DEFAULT_STUDIO_SETTINGS.apkDownloadUrl,
      apkVersion: cleanText(parsed.apkVersion || DEFAULT_STUDIO_SETTINGS.apkVersion, 32),
      apkFileSize: cleanText(parsed.apkFileSize || DEFAULT_STUDIO_SETTINGS.apkFileSize, 32),
    };
  } catch {
    return DEFAULT_STUDIO_SETTINGS;
  }
}

function writeLocalSettings(settings: StudioSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage limits
  }
}

async function syncSettingsToServer(settings: StudioSettings, ownerToken?: string | null): Promise<void> {
  if (!ownerToken) return;
  try {
    await fetch('/api/studio/owner/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ settings }),
    });
  } catch {
    // Ignore offline error
  }
}

export const SettingsService = {
  async loadSettings(authReady: boolean, user: UserProfile | null): Promise<StudioSettings> {
    let settings = readLocalSettings();

    try {
      const res = await fetch('/api/studio/state');
      if (res.ok) {
        const data = (await res.json()) as { settings?: Partial<StudioSettings> };
        if (data.settings) {
          settings = {
            ...settings,
            ...data.settings,
            apkDownloadUrl:
              sanitizeSafeUrl(data.settings.apkDownloadUrl) || settings.apkDownloadUrl,
            apkVersion: cleanText(data.settings.apkVersion || settings.apkVersion, 32),
            apkFileSize: cleanText(data.settings.apkFileSize || settings.apkFileSize, 32),
          };
        }
      }
    } catch {
      // Keep local settings
    }

    if (authReady && user?.authMode === 'google' && auth?.currentUser && db) {
      try {
        const pubSnap = await getDoc(doc(db, 'studioConfig', 'public'));
        if (pubSnap.exists()) {
          const d = pubSnap.data();
          settings.defaultPrice = Number(d.defaultPrice || settings.defaultPrice);
          settings.defaultDeliveryHours = Number(d.defaultDeliveryHours || settings.defaultDeliveryHours);
          if (typeof d.apkDownloadUrl === 'string' && d.apkDownloadUrl.trim()) {
            settings.apkDownloadUrl =
              sanitizeSafeUrl(d.apkDownloadUrl) || settings.apkDownloadUrl;
          }
          if (typeof d.apkVersion === 'string' && d.apkVersion.trim()) {
            settings.apkVersion = cleanText(d.apkVersion, 32);
          }
          if (typeof d.apkFileSize === 'string' && d.apkFileSize.trim()) {
            settings.apkFileSize = cleanText(d.apkFileSize, 32);
          }
        }
      } catch {
        // Config doc may not be seeded yet
      }

      try {
        const contactSnap = await getDoc(doc(db, 'studioContacts', 'support'));
        if (contactSnap.exists()) {
          const d = contactSnap.data();
          settings.ownerWhatsapp = cleanText(d.ownerWhatsapp || settings.ownerWhatsapp, 24);
          settings.ownerEmail = cleanText(d.ownerEmail || settings.ownerEmail, 120);
          settings.supportWhatsapp = cleanText(d.supportWhatsapp || settings.supportWhatsapp, 24);
          settings.supportEmail = cleanText(d.supportEmail || settings.supportEmail, 120);
        }
      } catch {
        // Contacts doc may not be seeded yet
      }
    }

    writeLocalSettings(settings);
    return settings;
  },

  async savePricingSettings(
    defaultPrice: number,
    defaultDeliveryHours: number,
    current: StudioSettings,
    user: UserProfile | null,
    ownerToken?: string | null
  ): Promise<StudioSettings> {
    const next: StudioSettings = {
      ...current,
      defaultPrice: Math.max(1, Math.min(100000, Math.round(defaultPrice))),
      defaultDeliveryHours: Math.max(1, Math.min(720, Math.round(defaultDeliveryHours))),
    };
    writeLocalSettings(next);
    void syncSettingsToServer(next, ownerToken);

    if (user?.isAdmin && auth?.currentUser && db) {
      const path = 'studioConfig/public';
      try {
        await setDoc(doc(db, 'studioConfig', 'public'), {
          defaultPrice: next.defaultPrice,
          defaultDeliveryHours: next.defaultDeliveryHours,
          apkDownloadUrl: next.apkDownloadUrl,
          apkVersion: next.apkVersion,
          apkFileSize: next.apkFileSize,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    return next;
  },

  async saveApkSettings(
    apk: {
      apkDownloadUrl: string;
      apkVersion: string;
      apkFileSize: string;
    },
    current: StudioSettings,
    user: UserProfile | null,
    ownerToken?: string | null
  ): Promise<StudioSettings> {
    const safeUrl = sanitizeSafeUrl(apk.apkDownloadUrl);
    if (!safeUrl) {
      throw new Error('Please enter a valid http(s) URL or /downloads/ path for the APK.');
    }
    const next: StudioSettings = {
      ...current,
      apkDownloadUrl: safeUrl.slice(0, 500),
      apkVersion: cleanText(apk.apkVersion, 32) || 'v1.0.0',
      apkFileSize: cleanText(apk.apkFileSize, 32) || '18.4 MB',
    };
    writeLocalSettings(next);
    void syncSettingsToServer(next, ownerToken);

    if (user?.isAdmin && auth?.currentUser && db) {
      const path = 'studioConfig/public';
      try {
        await setDoc(doc(db, 'studioConfig', 'public'), {
          defaultPrice: next.defaultPrice,
          defaultDeliveryHours: next.defaultDeliveryHours,
          apkDownloadUrl: next.apkDownloadUrl,
          apkVersion: next.apkVersion,
          apkFileSize: next.apkFileSize,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    return next;
  },

  async saveContactSettings(
    contacts: {
      ownerWhatsapp: string;
      ownerEmail: string;
      supportWhatsapp: string;
      supportEmail: string;
    },
    current: StudioSettings,
    user: UserProfile | null,
    ownerToken?: string | null
  ): Promise<StudioSettings> {
    const next: StudioSettings = {
      ...current,
      ownerWhatsapp: formatWhatsappDigits(contacts.ownerWhatsapp),
      ownerEmail: cleanText(contacts.ownerEmail, 120),
      supportWhatsapp: formatWhatsappDigits(contacts.supportWhatsapp),
      supportEmail: cleanText(contacts.supportEmail, 120),
    };
    writeLocalSettings(next);
    void syncSettingsToServer(next, ownerToken);

    if (user?.isAdmin && auth?.currentUser && db) {
      const path = 'studioContacts/support';
      try {
        await setDoc(doc(db, 'studioContacts', 'support'), {
          ownerWhatsapp: next.ownerWhatsapp,
          ownerEmail: next.ownerEmail,
          supportWhatsapp: next.supportWhatsapp,
          supportEmail: next.supportEmail,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    return next;
  },
};
