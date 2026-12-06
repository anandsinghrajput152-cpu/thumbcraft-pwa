import React from 'react';
import { BookOpen, PackageCheck, Plus } from 'lucide-react';
import type { ScreenId } from '../types/studio';

interface BottomNavProps {
  activeScreen: ScreenId;
  ordersCount: number;
  onNavigate: (screen: ScreenId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  ordersCount,
  onNavigate,
}) => {
  const isNotes = activeScreen === 'notesScreen' || activeScreen === 'dashboard';
  const isCreate = activeScreen === 'createScreen';
  const isOrders = activeScreen === 'ordersScreen';

  return (
    <nav
      aria-label="Primary studio navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#121a2d]/95 backdrop-blur-md border-t border-[#293651] pb-safe"
    >
      <div className="max-w-3xl mx-auto h-16 px-3 grid grid-cols-3 items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate('notesScreen')}
          className={`min-h-[44px] rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            isNotes
              ? 'text-[#b9a1ff] bg-[#18233a]'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate whitespace-nowrap">Notes / जानकारी</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('createScreen')}
          className={`min-h-[46px] rounded-xl flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shadow-lg ${
            isCreate
              ? 'bg-[#059669] text-white ring-2 ring-[#10b981]/50'
              : 'bg-[#10b981] hover:bg-[#059669] text-[#052319]'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0 stroke-[2.75]" />
          <span className="truncate">Create Thumbnail</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ordersScreen')}
          className={`min-h-[44px] rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            isOrders
              ? 'text-[#b9a1ff] bg-[#18233a]'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <PackageCheck className="w-4 h-4 shrink-0" />
          <span className="truncate whitespace-nowrap">
            Your Orders{ordersCount > 0 ? ` (${ordersCount})` : ''}
          </span>
        </button>
      </div>
    </nav>
  );
};
