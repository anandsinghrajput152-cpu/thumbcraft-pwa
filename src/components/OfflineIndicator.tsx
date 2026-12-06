import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#18233a]/95 border border-[#fbbf24]/60 px-3.5 py-2 text-xs font-semibold text-[#fbbf24] shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Cached studio data active • ऑफ़लाइन मोड</span>
    </div>
  );
};
