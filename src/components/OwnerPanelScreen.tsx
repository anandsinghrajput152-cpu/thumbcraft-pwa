import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  ImagePlus,
  IndianRupee,
  Lock,
  MessageCircle,
  Plus,
  Save,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type {
  OrderStatus,
  OwnerTabId,
  PaymentStatus,
  PortfolioSample,
  StudioSettings,
  ThumbnailOrder,
} from '../types/studio';
import {
  buildWhatsappUrl,
  compressImageFile,
  formatTimestamp,
  formatWhatsappDigits,
  sanitizeSafeUrl,
} from '../utils/sanitize';

interface OwnerPanelScreenProps {
  activeTab: OwnerTabId;
  orders: ThumbnailOrder[];
  portfolio: PortfolioSample[];
  settings: StudioSettings;
  onChangeTab: (tab: OwnerTabId) => void;
  onLockPanel: () => void;
  onSendQuote: (order: ThumbnailOrder, price: number, deliveryHours: number) => Promise<void>;
  onUpdateOrder: (
    order: ThumbnailOrder,
    updates: { status?: OrderStatus; payment?: PaymentStatus; ownerNote?: string }
  ) => Promise<void>;
  onAddSample: (title: string, imageUrl: string) => Promise<void>;
  onRemoveSample: (sampleId: string) => Promise<void>;
  onSavePricing: (price: number, hours: number) => Promise<void>;
  onSaveContacts: (contacts: {
    ownerWhatsapp: string;
    ownerEmail: string;
    supportWhatsapp: string;
    supportEmail: string;
  }) => Promise<void>;
  onSaveApk: (apk: {
    apkDownloadUrl: string;
    apkVersion: string;
    apkFileSize: string;
  }) => Promise<void>;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Awaiting owner quote',
  'Quote sent',
  'Price accepted • Work pending',
  'In Progress',
  'Completed',
  'Cancelled by client',
  'On Hold',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Not due',
  'Pending',
  'QR Sent',
  'Successful',
];

export const OwnerPanelScreen: React.FC<OwnerPanelScreenProps> = ({
  activeTab,
  orders,
  portfolio,
  settings,
  onChangeTab,
  onLockPanel,
  onSendQuote,
  onUpdateOrder,
  onAddSample,
  onRemoveSample,
  onSavePricing,
  onSaveContacts,
  onSaveApk,
}) => {
  // Per-order draft inputs for quoting
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<string, { price: string; hours: string; note: string }>
  >({});

  // Portfolio form state
  const [sampleTitle, setSampleTitle] = useState('');
  const [sampleImageUrl, setSampleImageUrl] = useState('');
  const [sampleBusy, setSampleBusy] = useState(false);

  // Pricing state
  const [defaultPrice, setDefaultPrice] = useState(String(settings.defaultPrice));
  const [defaultHours, setDefaultHours] = useState(String(settings.defaultDeliveryHours));

  // Contact settings state
  const [ownerWa, setOwnerWa] = useState(settings.ownerWhatsapp);
  const [ownerEmail, setOwnerEmail] = useState(settings.ownerEmail);
  const [supportWa, setSupportWa] = useState(settings.supportWhatsapp);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);

  // Android APK release state
  const [apkUrl, setApkUrl] = useState(settings.apkDownloadUrl);
  const [apkVersion, setApkVersion] = useState(settings.apkVersion);
  const [apkFileSize, setApkFileSize] = useState(settings.apkFileSize);

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDefaultPrice(String(settings.defaultPrice));
    setDefaultHours(String(settings.defaultDeliveryHours));
    setOwnerWa(settings.ownerWhatsapp);
    setOwnerEmail(settings.ownerEmail);
    setSupportWa(settings.supportWhatsapp);
    setSupportEmail(settings.supportEmail);
    setApkUrl(settings.apkDownloadUrl);
    setApkVersion(settings.apkVersion);
    setApkFileSize(settings.apkFileSize);
  }, [settings]);

  const showSuccess = (msg: string) => {
    setError('');
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const getDraft = (order: ThumbnailOrder) => {
    return (
      quoteDrafts[order.id] || {
        price: String(order.price || settings.defaultPrice),
        hours: String(order.deliveryHours || settings.defaultDeliveryHours),
        note: order.ownerNote || '',
      }
    );
  };

  const updateDraft = (
    orderId: string,
    patch: Partial<{ price: string; hours: string; note: string }>
  ) => {
    setQuoteDrafts((prev) => {
      const existing = prev[orderId] || {
        price: String(settings.defaultPrice),
        hours: String(settings.defaultDeliveryHours),
        note: '',
      };
      return {
        ...prev,
        [orderId]: { ...existing, ...patch },
      };
    });
  };

  const handleSampleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSampleBusy(true);
    try {
      const dataUrl = await compressImageFile(file, 960, 0.8);
      setSampleImageUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setSampleBusy(false);
    }
  };

  const handleCreateSample = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSampleBusy(true);
    try {
      await onAddSample(sampleTitle, sampleImageUrl);
      setSampleTitle('');
      setSampleImageUrl('');
      showSuccess('Thumbnail sample added to gallery.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add sample.');
    } finally {
      setSampleBusy(false);
    }
  };

  const awaitingQuoteCount = orders.filter(
    (o) => o.status === 'Awaiting owner quote'
  ).length;
  const inProgressCount = orders.filter(
    (o) => o.status === 'In Progress' || o.status === 'Price accepted • Work pending'
  ).length;
  const completedCount = orders.filter((o) => o.status === 'Completed').length;

  const autoWaUrl = buildWhatsappUrl(ownerWa);

  return (
    <div id="ownerScreen" className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            Owner Control Panel • ओनर पैनल
          </h1>
          <p className="text-xs text-slate-400">
            Manage client quotes, order workflow, featured samples, fallback pricing, and WhatsApp links.
          </p>
        </div>

        <button
          type="button"
          onClick={onLockPanel}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
        >
          <Lock className="w-4 h-4 text-[#fbbf24]" />
          <span>Lock Owner Panel</span>
        </button>
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2 bg-[#121a2d] border border-[#293651] p-1.5 rounded-2xl">
        {(
          [
            { id: 'orders', label: 'Orders & Quotes' },
            { id: 'portfolio', label: 'Thumbnail Samples' },
            { id: 'pricing', label: 'Price & Time' },
            { id: 'contact', label: 'WhatsApp & Email' },
            { id: 'apk', label: 'App APK' },
          ] as { id: OwnerTabId; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#8b5cf6] text-white'
                : 'text-slate-300 hover:text-white hover:bg-[#18233a]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#10b981]/15 border border-[#10b981]/40 px-4 py-3 text-xs text-[#10b981] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/40 px-4 py-3 text-xs text-[#fb7185]">
          {error}
        </div>
      )}

      {/* Module 1: Orders & Quote Management */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4">
              <div className="text-xs text-slate-400">All Orders</div>
              <div className="text-2xl font-extrabold text-white font-mono-tabular mt-1">
                {orders.length}
              </div>
            </div>
            <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4">
              <div className="text-xs text-slate-400">Awaiting Quote</div>
              <div className="text-2xl font-extrabold text-[#fbbf24] font-mono-tabular mt-1">
                {awaitingQuoteCount}
              </div>
            </div>
            <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4">
              <div className="text-xs text-slate-400">In Progress</div>
              <div className="text-2xl font-extrabold text-[#b9a1ff] font-mono-tabular mt-1">
                {inProgressCount}
              </div>
            </div>
            <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4">
              <div className="text-xs text-slate-400">Completed</div>
              <div className="text-2xl font-extrabold text-[#10b981] font-mono-tabular mt-1">
                {completedCount}
              </div>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="bg-[#121a2d] border border-[#293651] rounded-3xl p-8 text-center text-sm text-slate-400">
              No thumbnail orders received yet.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const draft = getDraft(order);
                const clientWa = buildWhatsappUrl(
                  order.whatsapp,
                  `Hi ${order.clientName}, update for your THUMBCRAFT order ${order.id} (${order.title}):`
                );

                return (
                  <div
                    key={order.id}
                    className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-white">{order.title}</h2>
                          <span className="text-xs font-mono-tabular text-[#b9a1ff]">
                            {order.id}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                          <span>Client: {order.clientName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">WA: {order.whatsapp}</span>
                          <span aria-hidden="true">·</span>
                          <span>{order.ratio}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTimestamp(order.createdAtIso)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#18233a] border border-[#293651] text-slate-200">
                          Decision: {order.decision}
                        </span>
                        <a
                          href={clientWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#10b981]/15 border border-[#10b981]/40 text-xs font-semibold text-[#10b981] inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Client</span>
                        </a>
                      </div>
                    </div>

                    {/* Quote Inputs */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end bg-[#18233a] border border-[#293651] rounded-2xl p-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Price ₹
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100000}
                          value={draft.price}
                          onChange={(e) =>
                            updateDraft(order.id, { price: e.target.value })
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#121a2d] border border-[#293651] text-sm text-white font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Delivery time (hours)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={720}
                          value={draft.hours}
                          onChange={(e) =>
                            updateDraft(order.id, { hours: e.target.value })
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#121a2d] border border-[#293651] text-sm text-white font-mono-tabular"
                        />
                      </div>
                      <div className="md:col-span-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void onSendQuote(
                              order,
                              Number(draft.price) || settings.defaultPrice,
                              Number(draft.hours) || settings.defaultDeliveryHours
                            ).then(() => showSuccess(`Quote sent for ${order.id}.`))
                          }
                          className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Quote</span>
                        </button>
                      </div>
                    </div>

                    {/* Status & Payment Management */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Order Status
                        </label>
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void onUpdateOrder(order, {
                              status: e.target.value as OrderStatus,
                            }).then(() => showSuccess(`Order ${order.id} updated.`))
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#18233a] border border-[#293651] text-xs text-white"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Payment Status
                        </label>
                        <select
                          value={order.payment}
                          onChange={(e) =>
                            void onUpdateOrder(order, {
                              payment: e.target.value as PaymentStatus,
                            }).then(() => showSuccess(`Payment updated for ${order.id}.`))
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#18233a] border border-[#293651] text-xs text-white"
                        >
                          {PAYMENT_STATUSES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Owner status note..."
                          value={draft.note}
                          onChange={(e) =>
                            updateDraft(order.id, { note: e.target.value })
                          }
                          className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#18233a] border border-[#293651] text-xs text-white placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateOrder(order, {
                              ownerNote: draft.note,
                            }).then(() => showSuccess(`Note saved for ${order.id}.`))
                          }
                          className="min-h-[44px] px-3.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Module 2: Portfolio Management */}
      {activeTab === 'portfolio' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateSample}
            className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-white">Add Thumbnail Sample</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Sample Overlay Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={sampleTitle}
                  onChange={(e) => setSampleTitle(e.target.value)}
                  placeholder="e.g. EXTREME TECH REVIEW"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Image URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sampleImageUrl}
                    onChange={(e) => setSampleImageUrl(e.target.value)}
                    placeholder="https://... or upload file"
                    className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white"
                  />
                  <label className="min-h-[46px] px-3.5 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4 text-[#b9a1ff]" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSampleFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={sampleBusy}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{sampleBusy ? 'Adding...' : 'Add to Featured Gallery'}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {portfolio.map((sample) => {
              const safeUrl = sanitizeSafeUrl(sample.imageUrl);
              return (
                <div
                  key={sample.id}
                  className="bg-[#121a2d] border border-[#293651] rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className={`relative aspect-video bg-gradient-to-br ${sample.gradient}`}>
                    {safeUrl && (
                      <img
                        src={safeUrl}
                        alt={sample.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-sm font-extrabold text-white">
                      {sample.title}
                    </div>
                  </div>
                  <div className="p-3 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Featured sample</span>
                    <button
                      type="button"
                      onClick={() =>
                        void onRemoveSample(sample.id).then(() =>
                          showSuccess('Sample removed.')
                        )
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#fb7185]/10 hover:bg-[#fb7185]/20 border border-[#fb7185]/30 text-xs font-semibold text-[#fb7185] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Module 3: Price & Time Management */}
      {activeTab === 'pricing' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void onSavePricing(Number(defaultPrice) || 19, Number(defaultHours) || 6).then(
              () => showSuccess('Fallback price & delivery time saved.')
            );
          }}
          className="max-w-xl bg-[#121a2d] border border-[#293651] rounded-3xl p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-white">
              Fallback Auto-Quote Settings (30s Timer)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Applied automatically if you do not send a custom quote within 30 seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Default Price (₹)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={defaultPrice}
                  onChange={(e) => setDefaultPrice(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Fallback Delivery Hours
              </label>
              <input
                type="number"
                min={1}
                max={720}
                required
                value={defaultHours}
                onChange={(e) => setDefaultHours(e.target.value)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Price &amp; Delivery Time</span>
          </button>
        </form>
      )}

      {/* Module 4: Owner Contact Settings */}
      {activeTab === 'contact' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void onSaveContacts({
              ownerWhatsapp: ownerWa,
              ownerEmail,
              supportWhatsapp: supportWa,
              supportEmail,
            }).then(() => showSuccess('Owner & Support contacts saved.'));
          }}
          className="max-w-2xl bg-[#121a2d] border border-[#293651] rounded-3xl p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-white">
              WhatsApp &amp; Email Settings
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Include country code without + (e.g. 919876543210).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Owner WhatsApp (with country code)
              </label>
              <input
                type="tel"
                value={ownerWa}
                onChange={(e) => setOwnerWa(formatWhatsappDigits(e.target.value))}
                placeholder="919876543210"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Owner Email
              </label>
              <input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="studio@thumbcraft.in"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Support WhatsApp
              </label>
              <input
                type="tel"
                value={supportWa}
                onChange={(e) => setSupportWa(formatWhatsappDigits(e.target.value))}
                placeholder="919876543210"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-200">
                Support Email
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="support@thumbcraft.in"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-300">
              Generated Owner WhatsApp Link:
            </div>
            <div className="text-xs font-mono-tabular text-[#b9a1ff] break-all">
              {autoWaUrl}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={autoWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#121a2d] hover:bg-[#1c2842] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open WhatsApp Link</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard && autoWaUrl !== '#') {
                    void navigator.clipboard.writeText(autoWaUrl);
                    showSuccess('WhatsApp link copied.');
                  }
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#121a2d] hover:bg-[#1c2842] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
              <a
                href={buildWhatsappUrl(
                  ownerWa,
                  'THUMBCRAFT Studio WhatsApp Test: Connection verified!'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#8b5cf6]/20 hover:bg-[#8b5cf6]/30 border border-[#8b5cf6]/40 text-xs font-semibold text-[#b9a1ff] inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Connect / Test WhatsApp</span>
              </a>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Contact Settings</span>
          </button>
        </form>
      )}

      {/* Module 5: Android APK Release Settings */}
      {activeTab === 'apk' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void onSaveApk({
              apkDownloadUrl: apkUrl,
              apkVersion,
              apkFileSize,
            })
              .then(() => showSuccess('Android APK download settings updated.'))
              .catch((err) =>
                setError(
                  err instanceof Error ? err.message : 'Failed to save APK settings.'
                )
              );
          }}
          className="max-w-2xl bg-[#121a2d] border border-[#293651] rounded-3xl p-6 space-y-5"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#8b5cf6]/20 border border-[#8b5cf6]/40 flex items-center justify-center text-[#b9a1ff] shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Android APK Release • ऐप APK सेटिंग्स
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure the APK download link, version, and file size shown on the client Settings screen.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ownerApkUrl" className="block text-xs font-semibold text-slate-200">
              APK Download URL (e.g. /downloads/thumbcraft.apk or https://...)
            </label>
            <input
              id="ownerApkUrl"
              type="text"
              required
              maxLength={500}
              value={apkUrl}
              onChange={(e) => setApkUrl(e.target.value)}
              placeholder="/downloads/thumbcraft.apk"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ownerApkVersion" className="block text-xs font-semibold text-slate-200">
                App Version
              </label>
              <input
                id="ownerApkVersion"
                type="text"
                required
                maxLength={32}
                value={apkVersion}
                onChange={(e) => setApkVersion(e.target.value)}
                placeholder="v1.0.0"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ownerApkSize" className="block text-xs font-semibold text-slate-200">
                File Size Display
              </label>
              <input
                id="ownerApkSize"
                type="text"
                required
                maxLength={32}
                value={apkFileSize}
                onChange={(e) => setApkFileSize(e.target.value)}
                placeholder="18.4 MB"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save APK Settings</span>
          </button>
        </form>
      )}
    </div>
  );
};
