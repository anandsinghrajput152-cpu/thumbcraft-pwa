import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install THUMBCRAFT App"
        className={
          compact
            ? `min-h-[44px] px-3 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${className}`
            : `min-h-[48px] px-5 py-3 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${className}`
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>
          {compact ? 'Install App' : 'Install App • ऐप इंस्टॉल करें'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install THUMBCRAFT on iOS"
          className={
            compact
              ? `min-h-[44px] px-3 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#8b5cf6]/50 text-[#b9a1ff] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${className}`
              : `min-h-[48px] px-5 py-3 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#8b5cf6]/50 text-[#b9a1ff] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${className}`
          }
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>
            {compact ? 'Install iOS' : 'Install on iPhone / iPad • iOS इंस्टॉल'}
          </span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-3xl bg-[#121a2d] border border-[#293651] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="ios-install-title" className="text-lg font-extrabold text-white">
                    Install THUMBCRAFT on iOS
                  </h3>
                  <p className="text-xs text-[#b9a1ff] mt-0.5">
                    iPhone / iPad पर ऐप इंस्टॉल करें
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close guide"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-[#18233a] border border-[#293651] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-3 text-xs text-slate-200 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-tabular font-bold text-[#fbbf24]">01.</span>
                  <span>
                    Tap the <Share className="inline w-3.5 h-3.5 text-[#b9a1ff] mx-0.5" />{' '}
                    <strong>Share</strong> button in Safari&apos;s toolbar.
                    <br />
                    <span className="text-slate-400">
                      Safari टूलबार में Share बटन दबाएं।
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-tabular font-bold text-[#fbbf24]">02.</span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                    <br />
                    <span className="text-slate-400">
                      नीचे स्क्रॉल करें और &quot;Add to Home Screen&quot; चुनें।
                    </span>
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Got it • समझ गया
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
