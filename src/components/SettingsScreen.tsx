import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
} from 'lucide-react';
import type { ScreenId, StudioSettings, UserProfile } from '../types/studio';
import { buildWhatsappUrl, sanitizeSafeUrl } from '../utils/sanitize';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsScreenProps {
  user: UserProfile;
  settings: StudioSettings;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const INSTALL_STEPS = [
  {
    num: '01.',
    en: 'Tap "Download APK" above to download THUMBCRAFT.apk onto your Android phone.',
    hi: 'अपने Android फ़ोन में THUMBCRAFT.apk डाउनलोड करने के लिए ऊपर "Download APK" बटन दबाएं।',
  },
  {
    num: '02.',
    en: 'Open the downloaded file. If Android prompts you outside the Play Store, allow "Install unknown apps" for your browser in Settings.',
    hi: 'डाउनलोड की गई फ़ाइल खोलें। यदि Play Store के बाहर इंस्टॉल करने का संदेश आए, तो ब्राउज़र के लिए "Install unknown apps" की अनुमति दें।',
  },
  {
    num: '03.',
    en: 'Tap Install, then open THUMBCRAFT and sign in with your Mobile Number or Google account.',
    hi: 'Install पर टैप करें, फिर THUMBCRAFT ऐप खोलें और अपने मोबाइल नंबर या Google से लॉग इन करें।',
  },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  user,
  settings,
  onBack,
  onNavigate,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'warning';
    en: string;
    hi: string;
  } | null>(null);

  const safeApkUrl = sanitizeSafeUrl(settings.apkDownloadUrl);
  const isLocalPath = safeApkUrl.startsWith('/downloads/');

  const supportWaUrl = buildWhatsappUrl(
    settings.supportWhatsapp,
    `Hello THUMBCRAFT Support, I need help with the Android APK download. (Name: ${user.name})`
  );
  const supportMailUrl = `mailto:${encodeURIComponent(
    settings.supportEmail || 'support@thumbcraft.in'
  )}?subject=${encodeURIComponent('THUMBCRAFT Android App Inquiry')}`;

  const handleDownloadApk = async () => {
    setStatusMessage(null);

    if (!safeApkUrl) {
      setStatusMessage({
        type: 'warning',
        en: 'No valid APK download link is configured yet. Please contact studio support or ask the owner to set an APK URL in Owner Panel.',
        hi: 'अभी कोई मान्य APK डाउनलोड लिंक सेट नहीं है। कृपया सपोर्ट से संपर्क करें या ओनर पैनल में लिंक अपडेट करें।',
      });
      return;
    }

    setDownloading(true);
    try {
      if (isLocalPath) {
        const res = await fetch(safeApkUrl, { method: 'HEAD' });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || contentType.includes('text/html')) {
          setStatusMessage({
            type: 'warning',
            en: `The Android APK build (${safeApkUrl}) has not been uploaded to the server yet. The studio owner can upload the .apk file or set an external release link in Owner Panel → App APK.`,
            hi: `एंड्रॉइड APK फ़ाइल (${safeApkUrl}) अभी सर्वर पर अपलोड नहीं हुई है। स्टूडियो ओनर Owner Panel → App APK में जाकर नया रिलीज़ लिंक सेट कर सकते हैं।`,
          });
          return;
        }
      }

      const link = document.createElement('a');
      link.href = safeApkUrl;
      link.setAttribute('download', `THUMBCRAFT-${settings.apkVersion || 'v1.0.0'}.apk`);
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setStatusMessage({
        type: 'success',
        en: `Download started for THUMBCRAFT ${settings.apkVersion || 'v1.0.0'} (.apk). Follow the steps below to install.`,
        hi: `THUMBCRAFT ${settings.apkVersion || 'v1.0.0'} (.apk) का डाउनलोड शुरू हो गया है। इंस्टॉल करने के लिए नीचे दिए गए चरण देखें।`,
      });
    } catch {
      setStatusMessage({
        type: 'warning',
        en: 'Unable to verify the APK file right now. Please check your connection or contact support.',
        hi: 'अभी APK फ़ाइल सत्यापित नहीं हो सकी। कृपया अपना इंटरनेट जांचें या सपोर्ट से संपर्क करें।',
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div id="settingsScreen" className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header row */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Studio"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#121a2d] border border-[#293651] text-slate-200 hover:text-white cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            Settings • सेटिंग्स
          </h1>
          <p className="text-xs text-slate-400">
            Android APK download, studio account preferences, and customer support.
          </p>
        </div>
      </div>

      {/* App Download / Android APK Card */}
      <section className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#8b5cf6]/20 border border-[#8b5cf6]/40 flex items-center justify-center text-[#b9a1ff] shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                App Download • ऐप डाउनलोड करें (Android APK)
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Install the official THUMBCRAFT Android app to order thumbnails, receive quote alerts, and track orders directly on your phone.
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                अपने Android फ़ोन पर सीधे थंबनेल ऑर्डर करने और लाइव कोट अपडेट पाने के लिए THUMBCRAFT ऐप इंस्टॉल करें।
              </p>
            </div>
          </div>

          <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-[#8b5cf6]/15 border border-[#8b5cf6]/40 px-3 py-1 text-xs font-bold text-[#b9a1ff] whitespace-nowrap shrink-0">
            Android • APK
          </span>
        </div>

        {/* App Metadata Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-3.5">
            <div className="text-[11px] text-slate-400">App Name</div>
            <div className="text-sm font-bold text-white mt-0.5">THUMBCRAFT</div>
          </div>
          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-3.5">
            <div className="text-[11px] text-slate-400">Version • वर्ज़न</div>
            <div className="text-sm font-bold text-[#fbbf24] font-mono-tabular mt-0.5">
              {settings.apkVersion || 'v1.0.0'}
            </div>
          </div>
          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-3.5">
            <div className="text-[11px] text-slate-400">File Size • साइज़</div>
            <div className="text-sm font-bold text-white font-mono-tabular mt-0.5">
              {settings.apkFileSize || '18.4 MB'}
            </div>
          </div>
          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-3.5">
            <div className="text-[11px] text-slate-400">Status • स्थिति</div>
            <div className="text-sm font-bold text-[#10b981] mt-0.5">
              {safeApkUrl ? 'Ready to download' : 'Pending upload'}
            </div>
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`rounded-2xl border p-4 flex items-start gap-3 text-xs leading-relaxed ${
              statusMessage.type === 'success'
                ? 'bg-[#10b981]/10 border-[#10b981]/40 text-[#10b981]'
                : 'bg-[#fbbf24]/10 border-[#fbbf24]/40 text-[#fbbf24]'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">{statusMessage.en}</p>
              <p className="text-slate-300">{statusMessage.hi}</p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => void handleDownloadApk()}
            disabled={downloading}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052319] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>
              {downloading ? 'Checking APK...' : 'Download APK • APK डाउनलोड करें'}
            </span>
          </button>

          <span className="text-xs text-slate-400 font-mono-tabular break-all">
            Source: {safeApkUrl || 'Not configured'}
          </span>
        </div>

        {/* Installation Guide */}
        <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#b9a1ff]">
            <ShieldCheck className="w-4 h-4" />
            <span>Android Installation Guide • इंस्टॉल करने का तरीका</span>
          </div>
          <ol className="divide-y divide-[#293651]">
            {INSTALL_STEPS.map((step) => (
              <li key={step.num} className="py-2.5 first:pt-0 last:pb-0 flex gap-3">
                <span className="font-mono-tabular text-xs font-bold text-[#fbbf24] shrink-0 pt-0.5">
                  {step.num}
                </span>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-slate-100 leading-relaxed">
                    {step.en}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {step.hi}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Account & Support Quick Card */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">
            Studio Account • खाता जानकारी
          </h3>
          <div className="text-xs text-slate-300 space-y-1">
            <div>
              Name: <strong className="text-white">{user.name}</strong>
            </div>
            <div className="font-mono-tabular text-slate-400">
              {user.mobile ? `+91 ${user.mobile}` : user.email}
            </div>
            <div className="text-slate-400">Language: English + हिंदी (Bilingual)</div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profileScreen')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center gap-2 cursor-pointer"
          >
            <UserIcon className="w-4 h-4 text-[#b9a1ff]" />
            <span>Edit My Profile</span>
          </button>
        </div>

        <div className="bg-[#121a2d] border border-[#293651] rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">
            Need App Help? • सहायता चाहिए?
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Having trouble installing the APK or placing an order? Contact our studio support team directly.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={supportWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-[#10b981]" />
              <span>WhatsApp</span>
            </a>
            <a
              href={supportMailUrl}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-slate-100 inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4 text-[#b9a1ff]" />
              <span>Email</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
