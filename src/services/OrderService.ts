import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import type {
  OrderDecision,
  OrderStatus,
  PaymentStatus,
  StudioSettings,
  ThumbnailOrder,
  ThumbnailRatio,
  UserProfile,
} from '../types/studio';
import { cleanText, compressImageFile, sanitizeSafeUrl } from '../utils/sanitize';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebaseClient';

const ORDERS_STORAGE_KEY = 'thumbcraft_orders_v1';

function readLocalOrders(): ThumbnailOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ThumbnailOrder[]) : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: ThumbnailOrder[]): void {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders.slice(0, 100)));
  } catch {
    // Ignore quota limits
  }
}

function upsertLocalOrder(order: ThumbnailOrder): ThumbnailOrder[] {
  const current = readLocalOrders();
  const idx = current.findIndex((o) => o.id === order.id);
  const next =
    idx >= 0
      ? current.map((o) => (o.id === order.id ? order : o))
      : [order, ...current];
  writeLocalOrders(next);
  return next;
}

async function syncOrderToServer(order: ThumbnailOrder): Promise<void> {
  try {
    await fetch('/api/studio/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order }),
    });
  } catch {
    // Offline/preview resilience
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
  if (typeof value === 'string' && value) return value;
  return new Date().toISOString();
}

function mapDocToOrder(data: Record<string, unknown>): ThumbnailOrder {
  return {
    id: String(data.id || ''),
    clientUid: String(data.clientUid || ''),
    clientName: cleanText(data.clientName, 80),
    title: cleanText(data.title, 120),
    description: cleanText(data.description, 1200),
    ratio: (data.ratio as ThumbnailRatio) || '16:9 — YouTube',
    referenceImageUrl: sanitizeSafeUrl(data.referenceImageUrl),
    whatsapp: cleanText(data.whatsapp, 24),
    contact: cleanText(data.contact, 120),
    extraNotes: cleanText(data.extraNotes, 1000),
    status: (data.status as OrderStatus) || 'Awaiting owner quote',
    decision: (data.decision as OrderDecision) || 'Waiting',
    payment: (data.payment as PaymentStatus) || 'Not due',
    price: Number(data.price || 0),
    deliveryHours: Number(data.deliveryHours || 0),
    quoteDeadlineMs: Number(data.quoteDeadlineMs || 0),
    statusNote: cleanText(data.statusNote, 300),
    ownerNote: cleanText(data.ownerNote, 400),
    createdAtIso: timestampToIso(data.createdAt),
    updatedAtIso: timestampToIso(data.updatedAt),
  };
}

export interface CreateOrderInput {
  clientName: string;
  title: string;
  description: string;
  ratio: ThumbnailRatio;
  referenceImageUrl: string;
  whatsapp: string;
  contact: string;
  extraNotes: string;
}

export const OrderService = {
  generateOrderId(): string {
    const sevenDigits = Math.floor(1000000 + Math.random() * 9000000);
    return `TC${sevenDigits}`;
  },

  async uploadReferenceImage(file: File, uid: string, orderId: string): Promise<string> {
    const compressedDataUrl = await compressImageFile(file, 960, 0.78);
    if (storage && auth?.currentUser) {
      try {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
        const fileRef = ref(storage, `orders/${uid}/${orderId}_${safeName}`);
        await uploadString(fileRef, compressedDataUrl, 'data_url');
        const url = await getDownloadURL(fileRef);
        return url;
      } catch {
        // Fallback smoothly to compressed data URL when Cloud Storage bucket isn't enabled
        return compressedDataUrl;
      }
    }
    return compressedDataUrl;
  },

  subscribeOrders(
    authReady: boolean,
    user: UserProfile | null,
    isOwnerUnlocked: boolean,
    onData: (orders: ThumbnailOrder[]) => void,
    onError?: (err: Error) => void
  ): () => void {
    const localOrders = readLocalOrders();
    if (!authReady || !user) {
      onData([]);
      return () => {};
    }

    const filterForView = (list: ThumbnailOrder[]) => {
      const sorted = [...list].sort(
        (a, b) =>
          new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
      );
      if (isOwnerUnlocked || user.isAdmin) return sorted;
      return sorted.filter((o) => o.clientUid === user.uid);
    };

    // Always surface local orders immediately
    onData(filterForView(localOrders));

    // Also pull shared fallback orders from Express memory store for mobile/owner cross-tab sync
    void (async () => {
      try {
        const res = await fetch('/api/studio/state');
        if (res.ok) {
          const payload = (await res.json()) as { orders?: ThumbnailOrder[] };
          if (Array.isArray(payload.orders) && payload.orders.length > 0) {
            const mergedMap = new Map<string, ThumbnailOrder>();
            for (const o of readLocalOrders()) mergedMap.set(o.id, o);
            for (const o of payload.orders) mergedMap.set(o.id, o);
            const merged = Array.from(mergedMap.values());
            writeLocalOrders(merged);
            onData(filterForView(merged));
          }
        }
      } catch {
        // Ignore network fetch error in offline mode
      }
    })();

    // Attach Firestore real-time listener only when Google-authenticated
    if (user.authMode === 'google' && auth?.currentUser && db) {
      const ordersCol = collection(db, 'orders');
      const q = user.isAdmin
        ? query(ordersCol, limit(50))
        : query(ordersCol, where('clientUid', '==', user.uid), limit(50));

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const cloudOrders = snapshot.docs.map((d) =>
            mapDocToOrder(d.data() as Record<string, unknown>)
          );
          const mergedMap = new Map<string, ThumbnailOrder>();
          for (const o of readLocalOrders()) mergedMap.set(o.id, o);
          for (const o of cloudOrders) mergedMap.set(o.id, o);
          const merged = Array.from(mergedMap.values());
          writeLocalOrders(merged);
          onData(filterForView(merged));
        },
        (error) => {
          if (onError) onError(error);
          try {
            handleFirestoreError(error, OperationType.LIST, 'orders');
          } catch {
            // Keep local fallback active
          }
        }
      );
      return unsubscribe;
    }

    return () => {};
  },

  async createOrder(
    user: UserProfile,
    input: CreateOrderInput,
    orderIdOverride?: string
  ): Promise<ThumbnailOrder> {
    const id = orderIdOverride || OrderService.generateOrderId();
    const nowIso = new Date().toISOString();
    const order: ThumbnailOrder = {
      id,
      clientUid: user.uid,
      clientName: cleanText(input.clientName, 80),
      title: cleanText(input.title, 120),
      description: cleanText(input.description, 1200),
      ratio: input.ratio,
      referenceImageUrl: sanitizeSafeUrl(input.referenceImageUrl),
      whatsapp: cleanText(input.whatsapp, 24),
      contact: cleanText(input.contact, 120),
      extraNotes: cleanText(input.extraNotes, 1000),
      status: 'Awaiting owner quote',
      decision: 'Waiting',
      payment: 'Not due',
      price: 0,
      deliveryHours: 0,
      quoteDeadlineMs: Date.now() + 30_000,
      statusNote: 'Order received. Waiting up to 30s for studio owner quote.',
      ownerNote: '',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    upsertLocalOrder(order);
    void syncOrderToServer(order);

    if (user.authMode === 'google' && auth?.currentUser && db) {
      const orderPath = `orders/${id}`;
      try {
        await setDoc(doc(db, 'orders', id), {
          id: order.id,
          clientUid: order.clientUid,
          clientName: order.clientName,
          title: order.title,
          description: order.description,
          ratio: order.ratio,
          referenceImageUrl: order.referenceImageUrl.slice(0, 195000),
          whatsapp: order.whatsapp,
          contact: order.contact,
          extraNotes: order.extraNotes,
          status: order.status,
          decision: order.decision,
          payment: order.payment,
          price: 0,
          deliveryHours: 0,
          quoteDeadlineMs: order.quoteDeadlineMs,
          statusNote: order.statusNote,
          ownerNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, orderPath);
      }
    }

    return order;
  },

  async applyAutoQuote(
    order: ThumbnailOrder,
    settings: StudioSettings,
    user: UserProfile | null
  ): Promise<ThumbnailOrder> {
    if (order.status !== 'Awaiting owner quote') return order;

    const updated: ThumbnailOrder = {
      ...order,
      price: settings.defaultPrice,
      deliveryHours: settings.defaultDeliveryHours,
      status: 'Quote sent',
      statusNote: `Auto-quote applied: ₹${settings.defaultPrice} • ${settings.defaultDeliveryHours} hours`,
      updatedAtIso: new Date().toISOString(),
    };

    upsertLocalOrder(updated);
    void syncOrderToServer(updated);

    if (user?.authMode === 'google' && auth?.currentUser && db) {
      const orderPath = `orders/${order.id}`;
      try {
        await updateDoc(doc(db, 'orders', order.id), {
          price: updated.price,
          deliveryHours: updated.deliveryHours,
          status: updated.status,
          statusNote: updated.statusNote,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, orderPath);
      }
    }

    return updated;
  },

  async submitClientDecision(
    order: ThumbnailOrder,
    decision: 'Yes' | 'No',
    user: UserProfile | null
  ): Promise<ThumbnailOrder> {
    const nextStatus: OrderStatus =
      decision === 'Yes' ? 'Price accepted • Work pending' : 'Cancelled by client';
    const nextNote =
      decision === 'Yes'
        ? 'Client approved quote. Designing begins shortly.'
        : 'Client declined the quote and cancelled the order.';

    const updated: ThumbnailOrder = {
      ...order,
      decision,
      status: nextStatus,
      statusNote: nextNote,
      updatedAtIso: new Date().toISOString(),
    };

    upsertLocalOrder(updated);
    void syncOrderToServer(updated);

    if (user?.authMode === 'google' && auth?.currentUser && db) {
      const orderPath = `orders/${order.id}`;
      try {
        await updateDoc(doc(db, 'orders', order.id), {
          decision: updated.decision,
          status: updated.status,
          statusNote: updated.statusNote,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, orderPath);
      }
    }

    return updated;
  },

  async sendOwnerQuote(
    order: ThumbnailOrder,
    price: number,
    deliveryHours: number,
    user: UserProfile | null
  ): Promise<ThumbnailOrder> {
    const cleanPrice = Math.max(1, Math.min(100000, Math.round(price)));
    const cleanHours = Math.max(1, Math.min(720, Math.round(deliveryHours)));
    const updated: ThumbnailOrder = {
      ...order,
      price: cleanPrice,
      deliveryHours: cleanHours,
      status: 'Quote sent',
      statusNote: `Owner quote sent: ₹${cleanPrice} • Delivery in ${cleanHours} hours`,
      updatedAtIso: new Date().toISOString(),
    };

    upsertLocalOrder(updated);
    void syncOrderToServer(updated);

    if (user?.isAdmin && auth?.currentUser && db) {
      const orderPath = `orders/${order.id}`;
      try {
        await updateDoc(doc(db, 'orders', order.id), {
          price: updated.price,
          deliveryHours: updated.deliveryHours,
          status: updated.status,
          statusNote: updated.statusNote,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, orderPath);
      }
    }

    return updated;
  },

  async updateOwnerOrder(
    order: ThumbnailOrder,
    updates: {
      status?: OrderStatus;
      payment?: PaymentStatus;
      ownerNote?: string;
      statusNote?: string;
    },
    user: UserProfile | null
  ): Promise<ThumbnailOrder> {
    const nextStatus = updates.status ?? order.status;
    const nextPayment = updates.payment ?? order.payment;
    const nextOwnerNote =
      updates.ownerNote !== undefined
        ? cleanText(updates.ownerNote, 400)
        : order.ownerNote;
    const nextStatusNote =
      updates.statusNote !== undefined
        ? cleanText(updates.statusNote, 300)
        : `Status: ${nextStatus} • Payment: ${nextPayment}`;

    const updated: ThumbnailOrder = {
      ...order,
      status: nextStatus,
      payment: nextPayment,
      ownerNote: nextOwnerNote,
      statusNote: nextStatusNote,
      updatedAtIso: new Date().toISOString(),
    };

    upsertLocalOrder(updated);
    void syncOrderToServer(updated);

    if (user?.isAdmin && auth?.currentUser && db) {
      const orderPath = `orders/${order.id}`;
      try {
        await updateDoc(doc(db, 'orders', order.id), {
          status: updated.status,
          payment: updated.payment,
          ownerNote: updated.ownerNote,
          statusNote: updated.statusNote,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, orderPath);
      }
    }

    return updated;
  },
};
