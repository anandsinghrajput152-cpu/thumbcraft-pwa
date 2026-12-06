import React from 'react';
import { Check, Clock, Plus, XCircle } from 'lucide-react';
import type { ScreenId, ThumbnailOrder } from '../types/studio';
import { formatTimestamp, sanitizeSafeUrl } from '../utils/sanitize';

interface OrdersScreenProps {
  orders: ThumbnailOrder[];
  nowMs: number;
  onDecision: (order: ThumbnailOrder, decision: 'Yes' | 'No') => void;
  onNavigate: (screen: ScreenId) => void;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({
  orders,
  nowMs,
  onDecision,
  onNavigate,
}) => {
  const totalOrders = orders.length;
  const completedCount = orders.filter((o) => o.status === 'Completed').length;
  const inProgressCount = orders.filter(
    (o) =>
      o.status === 'In Progress' ||
      o.status === 'Price accepted • Work pending' ||
      o.status === 'Awaiting owner quote' ||
      o.status === 'Quote sent'
  ).length;
  const totalQuoted = orders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

  return (
    <div id="ordersScreen" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            Your Orders • आपके ऑर्डर
          </h1>
          <p className="text-xs text-slate-400">
            Track quotes, approve pricing, and follow design progress in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('createScreen')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Order</span>
        </button>
      </div>

      {/* 4-card stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-slate-400">Total Orders</div>
          <div className="text-2xl font-extrabold text-white font-mono-tabular">
            {totalOrders}
          </div>
        </div>
        <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-slate-400">Completed</div>
          <div className="text-2xl font-extrabold text-[#10b981] font-mono-tabular">
            {completedCount}
          </div>
        </div>
        <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-slate-400">In Progress</div>
          <div className="text-2xl font-extrabold text-[#fbbf24] font-mono-tabular">
            {inProgressCount}
          </div>
        </div>
        <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 space-y-1">
          <div className="text-xs text-slate-400">Total Quoted</div>
          <div className="text-2xl font-extrabold text-[#b9a1ff] font-mono-tabular">
            ₹{totalQuoted}
          </div>
        </div>
      </div>

      {/* Order Cards */}
      {orders.length === 0 ? (
        <div className="bg-[#121a2d] border border-[#293651] rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-slate-300">
            You haven&apos;t placed any thumbnail orders yet.
            <span className="block text-xs text-slate-400 mt-1">
              आपने अभी तक कोई थंबनेल ऑर्डर नहीं दिया है।
            </span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('createScreen')}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Thumbnail</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const awaitingQuote = order.status === 'Awaiting owner quote';
            const remainingSec = awaitingQuote
              ? Math.max(0, Math.ceil((order.quoteDeadlineMs - nowMs) / 1000))
              : 0;
            const awaitingDecision =
              order.status === 'Quote sent' && order.decision === 'Waiting';
            const refImg = sanitizeSafeUrl(order.referenceImageUrl);

            const statusColor =
              order.status === 'Completed'
                ? 'bg-[#10b981]/15 text-[#10b981] border-[#10b981]/40'
                : order.status === 'Cancelled by client'
                ? 'bg-[#fb7185]/15 text-[#fb7185] border-[#fb7185]/40'
                : order.status === 'Quote sent' || awaitingQuote
                ? 'bg-[#fbbf24]/15 text-[#fbbf24] border-[#fbbf24]/40'
                : 'bg-[#8b5cf6]/15 text-[#b9a1ff] border-[#8b5cf6]/40';

            return (
              <article
                key={order.id}
                className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-white">
                        {order.title}
                      </h2>
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${statusColor}`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono-tabular flex flex-wrap items-center gap-2">
                      <span>{order.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(order.createdAtIso)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{order.ratio}</span>
                    </div>
                  </div>

                  {awaitingQuote && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbbf24]/15 border border-[#fbbf24]/40 px-3 py-1.5 text-xs font-bold text-[#fbbf24] font-mono-tabular">
                      <Clock className="w-4 h-4" />
                      <span>00:{String(remainingSec).padStart(2, '0')}</span>
                    </div>
                  )}
                </div>

                {order.description && (
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {order.description}
                  </p>
                )}

                {refImg && (
                  <div className="rounded-2xl overflow-hidden border border-[#293651] max-w-[240px] bg-[#18233a]">
                    <img
                      src={refImg}
                      alt={`Reference for ${order.title}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-28 object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="rounded-xl bg-[#18233a] border border-[#293651] p-3">
                    <div className="text-[11px] text-slate-400">Price</div>
                    <div className="text-sm font-bold text-white font-mono-tabular mt-0.5">
                      {order.price > 0 ? `₹${order.price}` : 'Pending quote'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#18233a] border border-[#293651] p-3">
                    <div className="text-[11px] text-slate-400">Delivery Time</div>
                    <div className="text-sm font-bold text-white font-mono-tabular mt-0.5">
                      {order.deliveryHours > 0
                        ? `${order.deliveryHours} hours`
                        : 'Pending'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#18233a] border border-[#293651] p-3">
                    <div className="text-[11px] text-slate-400">Payment</div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {order.payment}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#18233a] border border-[#293651] p-3">
                    <div className="text-[11px] text-slate-400">Client Decision</div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {order.decision}
                    </div>
                  </div>
                </div>

                {awaitingDecision && (
                  <div className="rounded-2xl bg-[#18233a] border border-[#fbbf24]/40 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#fbbf24]">
                        Quote Ready: ₹{order.price} · {order.deliveryHours} hours
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Approve this price to start designing? • क्या आप इस कीमत पर थंबनेल बनवाना चाहते हैं?
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDecision(order, 'Yes')}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Yes, make my thumbnail</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDecision(order, 'No')}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#fb7185]/15 hover:bg-[#fb7185]/25 border border-[#fb7185]/40 text-[#fb7185] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>No, cancel</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="text-xs text-slate-300 bg-[#18233a]/70 border border-[#293651] rounded-xl px-3.5 py-2.5">
                  <span className="text-slate-400 font-semibold">Latest note: </span>
                  {order.ownerNote || order.statusNote}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
