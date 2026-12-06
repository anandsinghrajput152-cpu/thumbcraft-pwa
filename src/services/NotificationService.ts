import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import type { StudioNotification, UserProfile } from '../types/studio';
import { cleanText } from '../utils/sanitize';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';

const NOTIFICATIONS_STORAGE_KEY = 'thumbcraft_notifications_v1';

function readLocalNotifications(uid: string): StudioNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudioNotification[];
    return Array.isArray(parsed) ? parsed.filter((n) => n.userId === uid) : [];
  } catch {
    return [];
  }
}

function writeLocalNotifications(uid: string, list: StudioNotification[]): void {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    const others = raw
      ? (JSON.parse(raw) as StudioNotification[]).filter((n) => n.userId !== uid)
      : [];
    const combined = [...list.slice(0, 40), ...others].slice(0, 120);
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(combined));
  } catch {
    // Ignore quota limits
  }
}

function timestampToIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

export const NotificationService = {
  subscribeNotifications(
    authReady: boolean,
    user: UserProfile | null,
    onData: (items: StudioNotification[]) => void
  ): () => void {
    if (!authReady || !user) {
      onData([]);
      return () => {};
    }

    const sortDesc = (items: StudioNotification[]) =>
      [...items].sort(
        (a, b) =>
          new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
      );

    onData(sortDesc(readLocalNotifications(user.uid)));

    if (user.authMode === 'google' && auth?.currentUser && db) {
      const notifPath = `users/${user.uid}/notifications`;
      const q = query(collection(db, 'users', user.uid, 'notifications'), limit(40));

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const cloudItems = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              userId: String(data.userId || user.uid),
              orderId: cleanText(data.orderId, 32),
              titleEn: cleanText(data.titleEn, 140),
              titleHi: cleanText(data.titleHi, 180),
              bodyEn: cleanText(data.bodyEn, 400),
              bodyHi: cleanText(data.bodyHi, 500),
              read: Boolean(data.read),
              createdAtIso: timestampToIso(data.createdAt),
            } satisfies StudioNotification;
          });
          writeLocalNotifications(user.uid, cloudItems);
          onData(sortDesc(cloudItems));
        },
        () => {
          // Keep local notifications if listener cannot attach yet
          onData(sortDesc(readLocalNotifications(user.uid)));
        }
      );

      return unsubscribe;
    }

    return () => {};
  },

  async addNotification(
    targetUid: string,
    activeUser: UserProfile | null,
    payload: {
      orderId: string;
      titleEn: string;
      titleHi: string;
      bodyEn: string;
      bodyHi: string;
    }
  ): Promise<StudioNotification> {
    const id = `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const notif: StudioNotification = {
      id,
      userId: targetUid,
      orderId: cleanText(payload.orderId, 32),
      titleEn: cleanText(payload.titleEn, 140),
      titleHi: cleanText(payload.titleHi, 180),
      bodyEn: cleanText(payload.bodyEn, 400),
      bodyHi: cleanText(payload.bodyHi, 500),
      read: false,
      createdAtIso: new Date().toISOString(),
    };

    const updated = [notif, ...readLocalNotifications(targetUid)];
    writeLocalNotifications(targetUid, updated);

    const canWriteFirestore =
      activeUser?.authMode === 'google' &&
      auth?.currentUser &&
      db &&
      (activeUser.uid === targetUid || activeUser.isAdmin);

    if (canWriteFirestore && db) {
      const path = `users/${targetUid}/notifications/${id}`;
      try {
        await setDoc(doc(db, 'users', targetUid, 'notifications', id), {
          id: notif.id,
          userId: notif.userId,
          orderId: notif.orderId,
          titleEn: notif.titleEn,
          titleHi: notif.titleHi,
          bodyEn: notif.bodyEn,
          bodyHi: notif.bodyHi,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, path);
        } catch {
          // Local notification still preserved
        }
      }
    }

    return notif;
  },

  async markAllRead(user: UserProfile, items: StudioNotification[]): Promise<void> {
    const unread = items.filter((n) => !n.read);
    if (unread.length === 0) return;

    const updated = items.map((n) => ({ ...n, read: true }));
    writeLocalNotifications(user.uid, updated);

    if (user.authMode === 'google' && auth?.currentUser && db) {
      for (const item of unread) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'notifications', item.id), {
            read: true,
          });
        } catch {
          // Continue marking remaining notifications
        }
      }
    }
  },

  async clearAll(user: UserProfile, items: StudioNotification[]): Promise<void> {
    writeLocalNotifications(user.uid, []);

    if (user.authMode === 'google' && auth?.currentUser && db) {
      for (const item of items) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'notifications', item.id));
        } catch {
          // Continue deleting remaining notifications
        }
      }
    }
  },
};
