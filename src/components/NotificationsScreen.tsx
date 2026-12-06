import React from 'react';
import { Bell, Trash2 } from 'lucide-react';
import type { StudioNotification } from '../types/studio';
import { formatTimestamp } from '../utils/sanitize';

interface NotificationsScreenProps {
  notifications: StudioNotification[];
  onClearAll: () => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  notifications,
  onClearAll,
}) => {
  return (
    <div id="notificationsScreen" className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            Notifications • सूचनाएं
          </h1>
          <p className="text-xs text-slate-400">
            Bilingual updates on quotes, approvals, and completed thumbnails.
          </p>
        </div>

        {notifications.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#18233a] hover:bg-[#22314f] border border-[#293651] text-xs font-semibold text-[#fb7185] inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear notifications</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-[#121a2d] border border-[#293651] rounded-3xl p-8 text-center space-y-2">
          <Bell className="w-7 h-7 text-slate-500 mx-auto" />
          <p className="text-sm text-slate-300">No notifications yet.</p>
          <p className="text-xs text-slate-400">अभी कोई सूचना नहीं है।</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              className="bg-[#121a2d] border border-[#293651] rounded-2xl p-4 sm:p-5 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">{item.titleEn}</h2>
                <span className="text-[11px] text-slate-400 font-mono-tabular">
                  {formatTimestamp(item.createdAtIso)}
                </span>
              </div>
              <p className="text-xs font-medium text-[#b9a1ff]">{item.titleHi}</p>
              {item.bodyEn && (
                <p className="text-xs text-slate-300 pt-1">{item.bodyEn}</p>
              )}
              {item.bodyHi && (
                <p className="text-xs text-slate-400">{item.bodyHi}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
