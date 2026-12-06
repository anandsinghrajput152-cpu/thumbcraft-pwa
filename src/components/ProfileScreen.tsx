import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Save, User as UserIcon } from 'lucide-react';
import type { UserProfile } from '../types/studio';

interface ProfileScreenProps {
  user: UserProfile;
  onBack: () => void;
  onSaveName: (newName: string) => Promise<void>;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  onBack,
  onSaveName,
}) => {
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      await onSaveName(name);
      setSavedMsg('Profile saved! / प्रोफ़ाइल सहेजी गई!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="profileScreen" className="max-w-xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#121a2d] border border-[#293651] text-slate-200 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-white">My Profile • मेरी प्रोफ़ाइल</h1>
          <p className="text-xs text-slate-400">Update your display name</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#121a2d] border border-[#293651] rounded-3xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3.5 pb-4 border-b border-[#293651]">
          <div className="w-12 h-12 rounded-full bg-[#8b5cf6] flex items-center justify-center text-white font-bold text-lg">
            {(user.name || 'C').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-sm font-bold text-white">{user.name}</div>
            <div className="text-xs text-slate-400">
              Signed in via {user.authMode === 'google' ? 'Google Account' : 'Mobile OTP'}
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/40 px-4 py-2.5 text-xs text-[#fb7185]">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="rounded-xl bg-[#10b981]/10 border border-[#10b981]/40 px-4 py-2.5 text-xs text-[#10b981] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedMsg}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="profileName" className="block text-xs font-semibold text-slate-200">
            Display Name • नाम
          </label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="profileName"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white focus:outline-none focus:border-[#8b5cf6]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profileMobile" className="block text-xs font-semibold text-slate-200">
            {user.mobile ? 'Registered Mobile Number (Read-Only)' : 'Registered Email (Read-Only)'}
          </label>
          <input
            id="profileMobile"
            type="text"
            readOnly
            disabled
            value={user.mobile ? `+91 ${user.mobile}` : user.email || 'Not linked'}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0b1020] border border-[#293651] text-sm text-slate-400 font-mono-tabular cursor-not-allowed"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052319] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Profile'}</span>
        </button>
      </form>
    </div>
  );
};
