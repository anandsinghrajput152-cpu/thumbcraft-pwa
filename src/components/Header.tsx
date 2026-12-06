import React, { useEffect, useRef, useState } from 'react';
import { Bell, LogOut, Menu, Settings, User as UserIcon } from 'lucide-react';
import type { ScreenId, UserProfile } from '../types/studio';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  user: UserProfile;
  activeScreen: ScreenId;
  unreadCount: number;
  onOpenDrawer: () => void;
  onNavigate: (screen: ScreenId) => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  activeScreen,
  unreadCount,
  onOpenDrawer,
  onNavigate,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const firstLetter = (user.name || 'C').trim().charAt(0).toUpperCase();
  const shortName = (user.name || 'Creator').split(' ')[0];
  const isNotificationsActive = activeScreen === 'notificationsScreen';
  const isSettingsActive = activeScreen === 'settingsScreen';

  return (
    <header className="top sticky top-0 z-40 h-[68px] bg-[#121a2d]/95 backdrop-blur-md border-b border-[#293651] px-3 sm:px-6">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open Studio Owner Menu"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#18233a] border border-[#293651] text-slate-200 hover:text-white hover:border-[#8b5cf6] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-left min-w-0 cursor-pointer focus:outline-none"
          >
            <div className="text-base sm:text-lg font-extrabold tracking-tight text-white leading-none whitespace-nowrap">
              THUMB <span className="text-[#b9a1ff]">CRAFT</span>
            </div>
            <div className="text-[10px] sm:text-[11px] font-medium tracking-wider text-slate-400 mt-1 whitespace-nowrap truncate">
              CREATOR THUMBNAIL STUDIO
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <PWAInstallButton compact className="hidden sm:inline-flex" />

          <span className="hidden md:inline-block text-sm text-slate-300 max-w-[160px] truncate">
            Welcome, <strong className="font-semibold text-white">{shortName}</strong>
          </span>

          <button
            type="button"
            onClick={() => onNavigate('notificationsScreen')}
            aria-label="Open Notifications"
            className={`relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              isNotificationsActive
                ? 'bg-[#8b5cf6] border-[#8b5cf6] text-white'
                : 'bg-[#18233a] border-[#293651] text-slate-200 hover:text-white hover:border-[#8b5cf6]'
            }`}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread notifications`}
                className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#fb7185] ring-2 ring-[#18233a]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settingsScreen')}
            aria-label="Settings"
            title="Settings • सेटिंग्स"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              isSettingsActive
                ? 'bg-[#8b5cf6] border-[#8b5cf6] text-white'
                : 'bg-[#18233a] border-[#293651] text-slate-200 hover:text-white hover:border-[#8b5cf6]'
            }`}
          >
            <Settings className="w-5 h-5" />
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="User Profile Menu"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              {firstLetter}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-[#121a2d] border border-[#293651] rounded-2xl shadow-2xl py-2 z-50">
                <div className="px-4 py-2 border-b border-[#293651]">
                  <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                  <p className="text-xs text-slate-400 truncate font-mono-tabular">
                    {user.mobile ? `+91 ${user.mobile}` : user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('profileScreen');
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 text-left text-sm text-slate-200 hover:bg-[#18233a] flex items-center gap-2.5 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-[#b9a1ff]" />
                  <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 text-left text-sm text-[#fb7185] hover:bg-[#18233a] flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
