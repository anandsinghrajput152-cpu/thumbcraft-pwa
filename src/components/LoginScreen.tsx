import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Phone, ShieldCheck, User } from 'lucide-react';
import type { UserProfile } from '../types/studio';
import { AuthService } from '../services/AuthService';

interface LoginScreenProps {
  onSuccess: (user: UserProfile) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [previewOtp, setPreviewOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await AuthService.requestMobileOtp(name, mobile);
      setPreviewOtp(res.previewOtp);
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await AuthService.verifyMobileOtp(name, mobile, otpCode);
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const user = await AuthService.signInWithGoogle();
      onSuccess(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setError(
        msg.includes('popup')
          ? 'Google popup was blocked or closed. Please allow popups or sign in with your 10-digit Mobile Number below.'
          : msg
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div id="loginScreen" className="min-h-screen bg-[#0b1020] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-[#121a2d] border border-[#293651] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-2 text-center">
          <div className="inline-block text-xs font-semibold tracking-wider text-[#b9a1ff] uppercase">
            CREATOR THUMBNAIL STUDIO
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            THUMB <span className="text-[#b9a1ff]">CRAFT</span>
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Custom YouTube &amp; Reels thumbnails with 30-second pricing quotes.
            <span className="block text-xs text-slate-400 mt-1">
              कस्टम यूट्यूब और रील्स थंबनेल • 30 सेकंड में कीमत और समय पाएं
            </span>
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/40 px-4 py-3 text-xs text-[#fb7185] leading-relaxed"
          >
            {error}
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="loginName" className="block text-xs font-medium text-slate-300">
                Your Name • आपका नाम
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="loginName"
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Verma"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6] transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="loginMobile" className="block text-xs font-medium text-slate-300">
                10-Digit Mobile Number • मोबाइल नंबर
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="loginMobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-sm text-white font-mono-tabular placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6] transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052319] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{loading ? 'Sending OTP...' : 'Continue with Mobile'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl bg-[#8b5cf6]/10 border border-[#8b5cf6]/35 px-4 py-3 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#b9a1ff]">
                <ShieldCheck className="w-4 h-4" />
                <span>OTP Verification • ओटीपी सत्यापन</span>
              </div>
              <p className="text-xs text-slate-300">
                Enter the 6-digit code for <span className="font-mono-tabular text-white">+91 {mobile}</span>.
              </p>
              {previewOtp && (
                <p className="text-xs text-[#fbbf24] font-mono-tabular">
                  Preview OTP: <span className="font-bold">{previewOtp}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="loginOtp" className="block text-xs font-medium text-slate-300">
                6-Digit OTP • 6 अंकों का ओटीपी
              </label>
              <input
                id="loginOtp"
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-base tracking-[0.25em] text-center text-white font-mono-tabular placeholder:tracking-normal placeholder:text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#8b5cf6]"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode('');
                  setError('');
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052319] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{loading ? 'Verifying...' : 'Verify & Enter Studio'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#293651]" />
          <span className="px-3 text-xs text-slate-400">or • या</span>
          <div className="flex-grow border-t border-[#293651]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#18233a] hover:bg-[#1f2c48] border border-[#293651] text-white font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{googleLoading ? 'Connecting Google...' : 'Continue with Google'}</span>
        </button>
      </div>
    </div>
  );
};
