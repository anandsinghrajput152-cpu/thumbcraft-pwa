export type ScreenId =
  | 'dashboard'
  | 'notesScreen'
  | 'createScreen'
  | 'ordersScreen'
  | 'notificationsScreen'
  | 'profileScreen'
  | 'settingsScreen'
  | 'ownerScreen';

export type OwnerTabId = 'orders' | 'portfolio' | 'pricing' | 'contact' | 'apk';

export type ThumbnailRatio =
  | '16:9 — YouTube'
  | '9:16 — Shorts / Reels'
  | '1:1 — Square';

export type OrderStatus =
  | 'Awaiting owner quote'
  | 'Quote sent'
  | 'Price accepted • Work pending'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled by client'
  | 'On Hold';

export type OrderDecision = 'Waiting' | 'Yes' | 'No';

export type PaymentStatus = 'Not due' | 'Pending' | 'QR Sent' | 'Successful';

export interface UserProfile {
  uid: string;
  name: string;
  mobile: string;
  email: string;
  authMode: 'google' | 'mobile';
  isAdmin?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ThumbnailOrder {
  id: string;
  clientUid: string;
  clientName: string;
  title: string;
  description: string;
  ratio: ThumbnailRatio;
  referenceImageUrl: string;
  whatsapp: string;
  contact: string;
  extraNotes: string;
  status: OrderStatus;
  decision: OrderDecision;
  payment: PaymentStatus;
  price: number;
  deliveryHours: number;
  quoteDeadlineMs: number;
  statusNote: string;
  ownerNote: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface PortfolioSample {
  id: string;
  title: string;
  imageUrl: string;
  gradient: string;
  category: string;
  isPublic: boolean;
  createdAtIso: string;
}

export interface StudioSettings {
  defaultPrice: number;
  defaultDeliveryHours: number;
  ownerWhatsapp: string;
  ownerEmail: string;
  supportWhatsapp: string;
  supportEmail: string;
  apkDownloadUrl: string;
  apkVersion: string;
  apkFileSize: string;
}

export interface StudioNotification {
  id: string;
  userId: string;
  orderId: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  read: boolean;
  createdAtIso: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  textEn: string;
  textHi?: string;
  createdAtIso: string;
}
