import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  AiChatMessage,
  PortfolioSample,
  ScreenId,
  StudioSettings,
  ThumbnailOrder,
  UserProfile,
} from '../types/studio';
import { AiService } from '../services/AiService';
import { buildWhatsappUrl, sanitizeSafeUrl } from '../utils/sanitize';

interface DashboardScreenProps {
  user: UserProfile;
  orders: ThumbnailOrder[];
  portfolio: PortfolioSample[];
  settings: StudioSettings;
  nowMs: number;
  onNavigate: (screen: ScreenId) => void;
  onUseSampleTitle: (sampleTitle: string) => void;
}

const PROCESS_STEPS = [
  {
    num: '01.',
    en: 'Order details received & reviewed by team.',
    hi: 'हमारी टीम आपका ऑर्डर विवरण प्राप्त कर उसकी जांच करती है।',
  },
  {
    num: '02.',
    en: 'Final price & estimated delivery time shared for client approval.',
    hi: 'आपकी मंजूरी के लिए अंतिम कीमत और डिलीवरी समय साझा किया जाता है।',
  },
  {
    num: '03.',
    en: 'Designing starts after client approval; track progress in Your Orders.',
    hi: 'आपकी मंजूरी के बाद डिज़ाइन शुरू होता है; Your Orders में प्रगति देखें।',
  },
  {
    num: '04.',
    en: 'Completion update + payment details or QR code sent on WhatsApp.',
    hi: 'डिज़ाइन पूरा होने पर व्हाट्सऐप पर अपडेट और पेमेंट / QR कोड भेजा जाता है।',
  },
  {
    num: '05.',
    en: 'Client sends payment screenshot to the same WhatsApp number for verification, then receives the final thumbnail.',
    hi: 'वेरिफिकेशन के लिए उसी व्हाट्सऐप नंबर पर पेमेंट स्क्रीनशॉट भेजें और अपना फाइनल थंबनेल पाएं।',
  },
];

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  user,
  orders,
  portfolio,
  settings,
  nowMs,
  onNavigate,
  onUseSampleTitle,
}) => {
  const [question, setQuestion] = useState('');
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome_ai',
      role: 'assistant',
      textEn:
        'Ask me about your latest order status, delivery hours, pricing, or WhatsApp support.',
      textHi:
        'अपने ऑर्डर की स्थिति, डिलीवरी समय, कीमत या व्हाट्सऐप सहायता के बारे में कुछ भी पूछें।',
      createdAtIso: new Date().toISOString(),
    },
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const totalOrders = orders.length;
  const completedOrders = orders.filter((o) => o.status === 'Completed').length;
  const latestOrder = orders[0] || null;

  const latestRemainingSec =
    latestOrder && latestOrder.status === 'Awaiting owner quote'
      ? Math.max(0, Math.ceil((latestOrder.quoteDeadlineMs - nowMs) / 1000))
      : 0;

  const supportWaUrl = buildWhatsappUrl(
    settings.supportWhatsapp,
    `Hello THUMBCRAFT Support, I need help with my thumbnail order. (Name: ${user.name})`
  );
  const supportMailUrl = `mailto:${encodeURIComponent(
    settings.supportEmail || 'support@thumbcraft.in'
  )}?subject=${encodeURIComponent('THUMBCRAFT Studio Support')}`;

  const submitAiQuestion = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || aiLoading) return;
    setAiError('');

    const userMsg: AiChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      textEn: trimmed,
      createdAtIso: new Date().toISOString(),
    };
    setAiMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setAiLoading(true);

    try {
      const answer = await AiService.askQuestion(
        trimmed,
        user.name,
        latestOrder,
        settings
      );
      setAiMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          textEn: answer.answerEn,
          textHi: answer.answerHi,
          createdAtIso: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to reach THUMBCRAFT AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div id="notesScreen" className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Welcome Hero Banner */}
      <section className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-2.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8b5cf6]/15 border border-[#8b5cf6]/40 px-3 py-1 text-[11px] font-bold tracking-wider text-[#b9a1ff]">
            PAID THUMBNAIL SERVICE
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
            High-CTR Thumbnails Built for YouTube &amp; Reels Creators
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Submit your video idea in 60 seconds, get a custom price &amp; delivery quote within 30 seconds (starting from{' '}
            <span className="font-mono-tabular font-semibold text-[#fbbf24]">
              ₹{settings.defaultPrice}
            </span>
            ), and approve before designing starts.
            <span className="block text-xs text-slate-400 mt-1">
              60 सेकंड में ऑर्डर भेजें • 30 सेकंड में कीमत जानें • मंजूरी के बाद ही डिज़ाइन शुरू होगा
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('createScreen')}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.75]" />
            <span>Create Thumbnail</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ordersScreen')}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-slate-100 font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Your Orders ({totalOrders})</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Responsive Layout (>= 900px: 2 cols, < 900px: 1 col) */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Left Main Content */}
        <div className="space-y-6 min-w-0">
          {/* Featured Thumbnail Designs Gallery */}
          <section className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Featured Thumbnail Designs
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  सैंपल डिज़ाइन देखें • किसी भी स्टाइल पर क्लिक करके नया ऑर्डर शुरू करें
                </p>
              </div>
              <span className="text-xs text-slate-400 font-mono-tabular">
                {portfolio.length} samples
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {portfolio.map((sample) => {
                const safeSrc = sanitizeSafeUrl(sample.imageUrl);
                const showImg = Boolean(safeSrc) && !brokenImages[sample.id];
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onUseSampleTitle(sample.title)}
                    className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-[#293651] bg-[#18233a] text-left transition-transform hover:scale-[1.01] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8b5cf6]"
                  >
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${sample.gradient}`}
                      aria-hidden="true"
                    />
                    {showImg && (
                      <img
                        src={safeSrc}
                        alt={sample.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [sample.id]: true }))
                        }
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

                    <div className="relative z-10 h-full p-3 flex flex-col justify-between">
                      <div className="flex justify-end">
                        <span className="rounded-full bg-black/60 backdrop-blur-sm border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-slate-100">
                          Sample
                        </span>
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold tracking-wide text-white drop-shadow line-clamp-2">
                          {sample.title}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5-Step Order Process Notes */}
          <section className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                How Ordering Works • ऑर्डर प्रक्रिया (5 Steps)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Transparent workflow from request to final high-res delivery.
              </p>
            </div>

            <ol className="divide-y divide-[#293651]">
              {PROCESS_STEPS.map((step) => (
                <li key={step.num} className="py-3.5 first:pt-1 last:pb-1 flex gap-3.5">
                  <span className="font-mono-tabular text-sm font-bold text-[#b9a1ff] shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-slate-100 leading-snug">
                      {step.en}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {step.hi}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Ask THUMBCRAFT AI */}
          <section className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#8b5cf6]/20 border border-[#8b5cf6]/40 flex items-center justify-center text-[#b9a1ff]">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Ask THUMBCRAFT AI • अपना सवाल पूछें
                  </h2>
                  <p className="text-xs text-slate-400">
                    Instant bilingual answers on order status, pricing &amp; delivery
                  </p>
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-[#fbbf24] shrink-0" />
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'What is my latest order status?',
                'Delivery time & pricing?',
                'How does payment work?',
                'Contact support?',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void submitAiQuestion(preset)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
              {aiMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl p-3.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#8b5cf6]/15 border border-[#8b5cf6]/35 text-white ml-8'
                      : 'bg-[#18233a] border border-[#293651] text-slate-100 mr-4'
                  }`}
                >
                  <p>{msg.textEn}</p>
                  {msg.textHi && (
                    <p className="text-xs text-slate-300 mt-1.5 pt-1.5 border-t border-[#293651]/70">
                      {msg.textHi}
                    </p>
                  )}
                </div>
              ))}
              {aiLoading && (
                <div className="rounded-2xl p-3.5 bg-[#18233a] border border-[#293651] text-xs text-slate-400 mr-4">
                  Thinking in English &amp; Hindi...
                </div>
              )}
            </div>

            {aiError && (
              <div className="rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/40 px-3.5 py-2.5 text-xs text-[#fb7185]">
                {aiError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAiQuestion(question);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                maxLength={500}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about your order, price, or delivery... / अपना सवाल लिखें"
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
              />
              <button
                type="submit"
                disabled={aiLoading || !question.trim()}
                aria-label="Send AI question"
                className="min-h-[46px] min-w-[46px] px-4 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Ask</span>
              </button>
            </form>
          </section>

          {/* Customer Support */}
          <section className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-white">
                Customer Support • सहायता
              </h2>
              <p className="text-xs text-slate-400">
                Direct WhatsApp or Email assistance for order edits &amp; payment verification.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={supportWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Support</span>
              </a>
              <a
                href={supportMailUrl}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-slate-100 font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4 text-[#b9a1ff]" />
                <span>Email Support</span>
              </a>
            </div>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 space-y-1">
              <div className="text-xs text-slate-400">Your orders</div>
              <div className="text-2xl font-extrabold text-white font-mono-tabular">
                {totalOrders}
              </div>
            </div>
            <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 space-y-1">
              <div className="text-xs text-slate-400">Completed</div>
              <div className="text-2xl font-extrabold text-[#10b981] font-mono-tabular">
                {completedOrders}
              </div>
            </div>
          </div>

          <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Order updates</h3>
              <button
                type="button"
                onClick={() => onNavigate('ordersScreen')}
                className="text-xs font-semibold text-[#b9a1ff] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {latestOrder ? (
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-white truncate">
                  {latestOrder.title}
                </div>
                <div className="text-xs text-slate-400 font-mono-tabular">
                  {latestOrder.id} · {latestOrder.ratio.split('—')[0].trim()}
                </div>
                <div className="rounded-xl bg-[#18233a] border border-[#293651] p-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#fbbf24]">
                    {latestOrder.status === 'Completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#fbbf24] shrink-0" />
                    )}
                    <span>{latestOrder.status}</span>
                  </div>
                  {latestOrder.status === 'Awaiting owner quote' && (
                    <div className="text-xs font-mono-tabular text-[#fbbf24]">
                      Auto-quote countdown: 00:{String(latestRemainingSec).padStart(2, '0')}
                    </div>
                  )}
                  {latestOrder.price > 0 && (
                    <div className="text-xs text-slate-200 font-mono-tabular">
                      Quote: ₹{latestOrder.price} · {latestOrder.deliveryHours}h delivery
                    </div>
                  )}
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {latestOrder.statusNote}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  No active orders yet. Place your first custom thumbnail request in under a minute.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('createScreen')}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-xs cursor-pointer"
                >
                  ＋ Create First Thumbnail
                </button>
              </div>
            )}
          </div>

          <div className="bg-[#121a2d] border border-[#293651] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Need help?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Chat directly with our design desk on WhatsApp for urgent deadlines or bulk creator packs.
            </p>
            <a
              href={supportWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#10b981]" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
};
