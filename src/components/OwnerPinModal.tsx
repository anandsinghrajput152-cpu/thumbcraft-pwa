import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, X } from 'lucide-react';

interface OwnerPinModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: (token: string) => void;
}

export const OwnerPinModal: React.FC<OwnerPinModalProps> = ({
  open,
  onClose,
  onUnlocked,
}) => {
  const [pinConfigured, setPinConfigured] = useState<boolean | null>(null);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setPin('');
    setConfirmPin('');
    setError('');
    setPinConfigured(null);

    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/owner/status');
        if (!res.ok) throw new Error('Status check failed');
        const data = (await res.json()) as { pinConfigured: boolean };
        if (!cancelled) {
          setPinConfigured(Boolean(data.pinConfigured));
        }
      } catch {
        if (!cancelled) setPinConfigured(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!/^\d{4,12}$/.test(pin)) {
      setError('PIN must be 4 to 12 digits. / पिन 4 से 12 अंकों का होना चाहिए।');
      return;
    }

    if (pinConfigured === false && pin !== confirmPin) {
      setError('PINs do not match. / दोनों पिन मेल नहीं खाते।');
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        pinConfigured === false ? '/api/owner/setup-pin' : '/api/owner/verify-pin';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Owner PIN verification failed.');
      }
      onUnlocked(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#121a2d] border border-[#293651] rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fbbf24]/15 border border-[#fbbf24]/40 flex items-center justify-center text-[#fbbf24]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {pinConfigured === false
                  ? 'Set Studio Owner PIN'
                  : 'Owner Panel Security'}
              </h2>
              <p className="text-xs text-slate-400">
                {pinConfigured === false
                  ? 'First-run setup • Create a 4+ digit Owner PIN'
                  : 'ओनर पिन दर्ज करें • Enter your 4+ digit PIN'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN prompt"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#18233a] border border-[#293651] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-[#fb7185]/10 border border-[#fb7185]/40 px-4 py-2.5 text-xs text-[#fb7185]">
            {error}
          </div>
        )}

        {pinConfigured === null ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Checking studio security status...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ownerPinInput" className="block text-xs font-semibold text-slate-200">
                {pinConfigured ? 'Owner PIN' : 'New Owner PIN (4–12 digits)'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="ownerPinInput"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  required
                  maxLength={12}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="••••"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-base tracking-[0.25em] text-white font-mono-tabular focus:outline-none focus:border-[#8b5cf6]"
                />
              </div>
            </div>

            {pinConfigured === false && (
              <div className="space-y-1.5">
                <label htmlFor="ownerPinConfirm" className="block text-xs font-semibold text-slate-200">
                  Confirm Owner PIN
                </label>
                <input
                  id="ownerPinConfirm"
                  type="password"
                  inputMode="numeric"
                  required
                  maxLength={12}
                  value={confirmPin}
                  onChange={(e) =>
                    setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 12))
                  }
                  placeholder="••••"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#18233a] border border-[#293651] text-base tracking-[0.25em] text-white font-mono-tabular focus:outline-none focus:border-[#8b5cf6]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052319] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {loading
                  ? 'Verifying...'
                  : pinConfigured
                  ? 'Unlock Owner Panel'
                  : 'Save PIN & Unlock'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
