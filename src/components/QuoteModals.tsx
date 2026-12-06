import React from 'react';
import { Check, CheckCircle2, Clock, Mail, MessageCircle, XCircle } from 'lucide-react';
import type { StudioSettings, ThumbnailOrder } from '../types/studio';
import { buildWhatsappUrl } from '../utils/sanitize';

interface OrderSubmittedModalProps {
  order: ThumbnailOrder | null;
  settings: StudioSettings;
  nowMs: number;
  onClose: () => void;
}

export const OrderSubmittedModal: React.FC<OrderSubmittedModalProps> = ({
  order,
  settings,
  nowMs,
  onClose,
}) => {
  if (!order) return null;

  const remainingSec = Math.max(
    0,
    Math.ceil((order.quoteDeadlineMs - nowMs) / 1000)
  );
  const ownerWaUrl = buildWhatsappUrl(
    settings.ownerWhatsapp,
    `New THUMBCRAFT Order ${order.id}!\nClient: ${order.clientName}\nTitle: ${order.title}\nRatio: ${order.ratio}\nWhatsApp: ${order.whatsapp}`
  );
  const ownerMailUrl = `mailto:${encodeURIComponent(
    settings.ownerEmail || 'studio@thumbcraft.in'
  )}?subject=${encodeURIComponent(
    `New Thumbnail Order ${order.id}: ${order.title}`
  )}&body=${encodeURIComponent(
    `Client: ${order.clientName}\nOrder ID: ${order.id}\nRatio: ${order.ratio}\nWhatsApp: ${order.whatsapp}\nNotes: ${order.description}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#121a2d] border border-[#293651] rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#10b981]/15 border border-[#10b981]/40 flex items-center justify-center text-[#10b981]">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Order Submitted! • ऑर्डर प्राप्त हुआ
            </h2>
            <p className="text-xs text-slate-400 font-mono-tabular">
              Order ID: {order.id}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#18233a] border border-[#fbbf24]/40 p-4 text-center space-y-1.5">
          <div className="text-xs font-semibold text-[#fbbf24] flex items-center justify-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>30-Second Quote Timer • 30 सेकंड कोट टाइमर</span>
          </div>
          <div className="text-3xl font-extrabold text-[#fbbf24] font-mono-tabular">
            00:{String(remainingSec).padStart(2, '0')}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Our studio owner is reviewing your request. If no custom quote arrives before 00:00, our standard ₹{settings.defaultPrice} ({settings.defaultDeliveryHours}h) quote applies automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={ownerWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 text-[#10b981]" />
            <span>Notify Owner WhatsApp</span>
          </a>
          <a
            href={ownerMailUrl}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center justify-center gap-1.5"
          >
            <Mail className="w-4 h-4 text-[#b9a1ff]" />
            <span>Email</span>
          </a>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm cursor-pointer"
        >
          View Live in Your Orders
        </button>
      </div>
    </div>
  );
};

interface QuoteApprovalModalProps {
  order: ThumbnailOrder | null;
  onDecision: (order: ThumbnailOrder, decision: 'Yes' | 'No') => void;
  onDismiss: () => void;
}

export const QuoteApprovalModal: React.FC<QuoteApprovalModalProps> = ({
  order,
  onDecision,
  onDismiss,
}) => {
  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#121a2d] border border-[#fbbf24]/50 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="space-y-1">
          <span className="text-xs font-bold text-[#fbbf24] uppercase tracking-wider">
            Order Price &amp; Delivery Time
          </span>
          <h2 className="text-xl font-extrabold text-white">{order.title}</h2>
          <p className="text-xs text-slate-400 font-mono-tabular">
            Order ID: {order.id}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-4">
            <div className="text-xs text-slate-400">Final Price • कीमत</div>
            <div className="text-2xl font-extrabold text-[#10b981] font-mono-tabular mt-1">
              ₹{order.price}
            </div>
          </div>
          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-4">
            <div className="text-xs text-slate-400">Delivery • डिलीवरी</div>
            <div className="text-2xl font-extrabold text-[#fbbf24] font-mono-tabular mt-1">
              {order.deliveryHours} hrs
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Do you want our team to start designing your thumbnail at this price and delivery time?
          <span className="block text-slate-400 mt-1">
            क्या आप इस कीमत और डिलीवरी समय पर अपना थंबनेल बनवाना चाहते हैं?
          </span>
        </p>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onDecision(order, 'Yes')}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-extrabold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Yes • हाँ</span>
          </button>
          <button
            type="button"
            onClick={() => onDecision(order, 'No')}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#fb7185]/15 hover:bg-[#fb7185]/25 border border-[#fb7185]/40 text-[#fb7185] font-extrabold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            <span>No • नहीं</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="w-full text-center text-xs text-slate-400 hover:text-slate-200 py-1 cursor-pointer"
        >
          Decide later in Your Orders
        </button>
      </div>
    </div>
  );
};
