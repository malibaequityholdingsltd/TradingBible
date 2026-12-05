import React, { useEffect } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { AtBadge, AtButton, AtPanel } from '@/components/AtelierUI';
import { useAuth } from '@/hooks/useAuth';

// The fund workspace is a restricted operating surface. Keep the gate
// explicit rather than silently redirecting away: a signed-in account that
// has not been approved should know why it cannot continue.
export default function FundAccessGate() {
  const { user } = useAuth();

  useEffect(() => {
    const existing = document.querySelector('meta[name="robots"]');
    const previous = existing?.getAttribute('content') ?? null;
    const meta = existing || document.createElement('meta');
    if (!existing) {
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex,nofollow';
    return () => {
      if (!existing) meta.remove();
      else if (previous != null) meta.content = previous;
    };
  }, []);

  const email = String(user?.email || '').trim();

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-3xl items-center px-5 py-14 sm:px-8">
      <AtPanel
        className="w-full overflow-hidden"
        eyebrow="Restricted workspace"
        title="Fund workspace access required"
        sub="This is the pre-launch fund-construction workspace, not a public fund portal. Access is limited to admins, hired staff and accounts explicitly approved for fund access."
      >
        <div className="flex flex-wrap items-center gap-2">
          <AtBadge tone="gold"><LockKeyhole className="h-3 w-3" /> Sign-in verified</AtBadge>
          {email && <AtBadge tone="muted">{email}</AtBadge>}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--at-line-soft)] bg-[var(--at-panel-2)] p-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--at-mut)]">Who can open it</div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--at-ink-2)]">
              <li>Platform admins</li>
              <li>Hired TradingBible staff</li>
              <li>Accounts explicitly approved for fund access</li>
            </ul>
          </div>
          <div className="rounded-xl border border-[var(--at-line-soft)] bg-[var(--at-panel-2)] p-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--at-mut)]">What it is not</div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--at-ink-2)]">
              It is not a live fund, an LP portal or an investor offering. There is no fund vehicle, AUM, track record or subscription flow.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <AtButton
            href={`mailto:support@tradingbible.app?subject=${encodeURIComponent('Fund workspace access request')}`}
            variant="gold"
            icon={Mail}
          >
            Request access
          </AtButton>
          <AtButton to="/hedge-funds" variant="outline" icon={ArrowLeft}>Back to hedge funds</AtButton>
          <AtButton to="/contact" variant="quiet" icon={ArrowRight}>Contact support</AtButton>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-[var(--at-mut)]">
          If access was just approved, sign out and sign back in so the new permission is included in your session.
        </p>
      </AtPanel>
    </main>
  );
}
