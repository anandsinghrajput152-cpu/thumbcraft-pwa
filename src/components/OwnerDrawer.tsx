import React from 'react';
import { Image, IndianRupee, Lock, Mail, Smartphone, X } from 'lucide-react';
import type { OwnerTabId } from '../types/studio';

interface OwnerDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectOwnerTab: (tab: OwnerTabId) => void;
}

export const OwnerDrawer: React.FC<OwnerDrawerProps> = ({
  open,
  onClose,
  onSelectOwnerTab,
}) => {
  if (!open) return null;

  const items: { tab: OwnerTabId; label: string; icon: React.ReactNode }[] = [
    {
      tab: 'orders',
      label: 'Owner Panel',
      icon: <Lock className="w-4 h-4 text-[#fbbf24]" />,
    },
    {
      tab: 'portfolio',
      label: 'Thumbnail Samples',
      icon: <Image className="w-4 h-4 text-[#b9a1ff]" />,
    },
    {
      tab: 'pricing',
      label: 'Price & Delivery Time',
      icon: <IndianRupee className="w-4 h-4 text-[#10b981]" />,
    },
    {
      tab: 'contact',
      label: 'WhatsApp & Email Settings',
      icon: <Mail className="w-4 h-4 text-sky-400" />,
    },
    {
      tab: 'apk',
      label: 'App APK Release',
      icon: <Smartphone className="w-4 h-4 text-[#b9a1ff]" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        aria-hidden="true"
      />
      <aside
        aria-label="Owner Studio Menu"
        className="relative z-10 w-80 max-w-[85vw] h-full bg-[#121a2d] border-r border-[#293651] flex flex-col justify-between p-5 overflow-y-auto"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#293651] pb-4">
            <div>
              <div className="text-base font-extrabold text-white tracking-tight">
                THUMB <span className="text-[#b9a1ff]">CRAFT</span>
              </div>
              <div className="text-[11px] text-slate-400">Studio Owner Controls</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Menu"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#18233a] border border-[#293651] text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            {items.map((item) => (
              <button
                key={item.tab}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectOwnerTab(item.tab);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#18233a] hover:bg-[#1e2c48] border border-[#293651] text-left text-sm font-semibold text-slate-100 flex items-center gap-3 transition-colors cursor-pointer"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-[#18233a] border border-[#293651] p-4 space-y-2">
            <div className="text-xs font-bold text-[#b9a1ff]">
              Owner Menu • ओनर मेनू
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Manage incoming thumbnail orders, send custom quotes, update portfolio samples, and configure WhatsApp support. Protected by your Owner PIN.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              नए थंबनेल ऑर्डर देखें, कस्टम कीमत भेजें, सैंपल अपडेट करें और व्हाट्सऐप सपोर्ट सेट करें। यह ओनर पिन से सुरक्षित है।
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] mt-6 px-4 py-2.5 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-sm font-semibold text-slate-200 cursor-pointer"
        >
          Close Menu
        </button>
      </aside>
    </div>
  );
};
