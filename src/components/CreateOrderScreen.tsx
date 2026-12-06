import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import type {
  ThumbnailOrder,
  ThumbnailRatio,
  UserProfile,
} from '../types/studio';
import { OrderService } from '../services/OrderService';

interface CreateOrderScreenProps {
  user: UserProfile;
  prefillTitle?: string;
  onBack: () => void;
  onOrderCreated: (order: ThumbnailOrder) => void;
}

const RATIOS: ThumbnailRatio[] = [
  '16:9 — YouTube',
  '9:16 — Shorts / Reels',
  '1:1 — Square',
];

export const CreateOrderScreen: React.FC<CreateOrderScreenProps> = ({
  user,
  prefillTitle = '',
  onBack,
  onOrderCreated,
}) => {
  const [clientName, setClientName] = useState(user.name || '');
  const [title, setTitle] = useState(prefillTitle);
  const [description, setDescription] = useState('');
  const [ratio, setRatio] = useState<ThumbnailRatio>('16:9 — YouTube');
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [whatsapp, setWhatsapp] = useState(user.mobile || '');
  const [contact, setContact] = useState(user.mobile || user.email || '');
  const [extraNotes, setExtraNotes] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [draftOrderId] = useState(() => OrderService.generateOrderId());

  useEffect(() => {
    if (prefillTitle) {
      setTitle(prefillTitle);
    }
  }, [prefillTitle]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingImg(true);
    try {
      const url = await OrderService.uploadReferenceImage(
        file,
        user.uid,
        draftOrderId
      );
      setReferenceImageUrl(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to process reference image.'
      );
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!clientName.trim()) {
      setError('Please enter your name. / कृपया अपना नाम दर्ज करें।');
      return;
    }
    if (!title.trim()) {
      setError('Please enter thumbnail title. / कृपया थंबनेल का शीर्षक दर्ज करें।');
      return;
    }
    if (whatsapp.replace(/\D/g, '').length < 6) {
      setError('Please enter a valid WhatsApp number. / कृपया मान्य व्हाट्सऐप नंबर दर्ज करें।');
      return;
    }
    if (!contact.trim()) {
      setError('Please enter mobile number or email. / कृपया मोबाइल नंबर या ईमेल दर्ज करें।');
      return;
    }

    setSubmitting(true);
    try {
      const created = await OrderService.createOrder(
        user,
        {
          clientName,
          title,
          description,
          ratio,
          referenceImageUrl,
          whatsapp,
          contact,
          extraNotes,
        },
        draftOrderId
      );
      onOrderCreated(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not submit your order.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="createScreen" className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#121a2d] border border-[#293651] text-slate-200 hover:text-white cursor-pointer"
          aria-label="Back to Studio"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            Create Thumbnail Order
          </h1>
          <p className="text-xs text-slate-400">
            अपना विवरण भरें • सबमिट करने के 30 सेकंड के भीतर कीमत और डिलीवरी समय पाएं
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-7 space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/40 px-4 py-3 text-xs text-[#fb7185]"
          >
            {error}
          </div>
        )}

        {/* 1. Your Name */}
        <div className="space-y-1.5">
          <label htmlFor="orderName" className="block text-xs font-semibold text-slate-200">
            1. Your Name • आपका नाम <span className="text-[#fb7185]">*</span>
          </label>
          <input
            id="orderName"
            type="text"
            required
            maxLength={80}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Your full name"
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
          />
        </div>

        {/* 2. Thumbnail Title */}
        <div className="space-y-1.5">
          <label htmlFor="orderTitle" className="block text-xs font-semibold text-slate-200">
            2. Thumbnail Title • थंबनेल का शीर्षक <span className="text-[#fb7185]">*</span>
          </label>
          <input
            id="orderTitle"
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. I SURVIVED 100 DAYS IN MINECRAFT"
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
          />
        </div>

        {/* 3. Thumbnail Description */}
        <div className="space-y-1.5">
          <label htmlFor="orderDesc" className="block text-xs font-semibold text-slate-200">
            3. Thumbnail Description • थंबनेल का विवरण
          </label>
          <textarea
            id="orderDesc"
            rows={3}
            maxLength={1200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe background, text overlay, colors, mood, or facial expressions..."
            className="w-full px-4 py-3 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
          />
        </div>

        {/* 4. Thumbnail Ratio */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-200">
            4. Thumbnail Ratio • थंबनेल का अनुपात
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {RATIOS.map((item) => {
              const active = ratio === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRatio(item)}
                  className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#8b5cf6]/20 border-[#8b5cf6] text-white'
                      : 'bg-[#18233a] border-[#293651] text-slate-300 hover:text-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Thumbnail Reference Photo */}
        <div className="space-y-2">
          <label htmlFor="orderPhoto" className="block text-xs font-semibold text-slate-200">
            5. Thumbnail Reference Photo • थंबनेल की फोटो
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="orderPhoto"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center gap-2 cursor-pointer"
            >
              {uploadingImg ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#b9a1ff]" />
              ) : (
                <ImagePlus className="w-4 h-4 text-[#b9a1ff]" />
              )}
              <span>
                {uploadingImg
                  ? 'Uploading image...'
                  : referenceImageUrl
                  ? 'Change Photo'
                  : 'Upload Reference Photo'}
              </span>
            </label>
            <input
              id="orderPhoto"
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
            {referenceImageUrl && (
              <button
                type="button"
                onClick={() => setReferenceImageUrl('')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/30 text-xs font-semibold text-[#fb7185] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          {referenceImageUrl && (
            <div className="mt-2 rounded-2xl overflow-hidden border border-[#293651] max-w-xs bg-[#18233a]">
              <img
                src={referenceImageUrl}
                alt="Reference preview"
                referrerPolicy="no-referrer"
                className="w-full h-36 object-cover"
              />
            </div>
          )}
        </div>

        {/* 6. WhatsApp Number & 7. Mobile/Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="orderWhatsapp" className="block text-xs font-semibold text-slate-200">
              6. WhatsApp Number • व्हाट्सऐप नंबर <span className="text-[#fb7185]">*</span>
            </label>
            <input
              id="orderWhatsapp"
              type="tel"
              required
              maxLength={24}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="e.g. 919876543210"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="orderContact" className="block text-xs font-semibold text-slate-200">
              7. Mobile Number or Email • मोबाइल नंबर या ईमेल <span className="text-[#fb7185]">*</span>
            </label>
            <input
              id="orderContact"
              type="text"
              required
              maxLength={120}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Phone or email"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
            />
          </div>
        </div>

        {/* 8. Anything Else */}
        <div className="space-y-1.5">
          <label htmlFor="orderExtra" className="block text-xs font-semibold text-slate-200">
            8. Anything Else? • कुछ और बताना चाहते हैं?
          </label>
          <textarea
            id="orderExtra"
            rows={2}
            maxLength={1000}
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
            placeholder="Channel link, competitor inspiration, or urgent deadline note..."
            className="w-full px-4 py-3 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingImg}
          className="w-full min-h-[50px] px-6 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052319] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>
            {submitting
              ? 'Submitting Order...'
              : 'Submit Order & Start 30s Quote Timer'}
          </span>
        </button>
      </form>
    </div>
  );
};
