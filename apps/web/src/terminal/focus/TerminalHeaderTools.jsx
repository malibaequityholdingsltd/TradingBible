import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, LogOut, ShieldCheck, User } from 'lucide-react';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useAuth } from '@/hooks/useAuth';
import { avatarUrl } from '@/lib/avatar';
import { displayInitial, displayName } from '@/lib/displayName';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * The dashboard utilities, restated in Terminal language.
 *
 * Fullscreen used to hide every account affordance with the app chrome. The
 * terminal still needs appearance, language and profile controls, so they
 * live in the command deck itself — same actions, desk-sized controls.
 */
export default function TerminalHeaderTools({ className = '', newTabLinks = false }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const openAccountPage = (to) => {
    if (newTabLinks) window.open(to, '_blank', 'noopener,noreferrer');
    else nav(to);
  };
  const avatar = avatarUrl(user);
  const initial = displayInitial(user) || 'T';

  return (
    <div className={`tb-term-tools ${className}`} aria-label="Terminal account and preferences">
      <ThemeSwitcher inline className="tb-term-tool tb-term-tool--theme" />
      <LanguageSwitcher className="tb-term-tool tb-term-tool--lang" />
      {user ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="tb-term-avatar" aria-label="Account menu" title={displayName(user) || user.email || 'Account'}>
              {avatar ? <img src={avatar} alt="" /> : initial}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="tb-term-account-menu w-64 rounded-[12px] border border-[var(--ex-line)] bg-[var(--ex-panel)] p-1 text-[var(--ex-text)] shadow-[var(--ex-shadow)]"
          >
            <DropdownMenuLabel className="px-2.5 py-2">
              <span className="block truncate text-[12px] font-semibold text-[var(--ex-text)]">{displayName(user) || user.email || 'Account'}</span>
              <span className="mt-0.5 block truncate text-[10px] text-[var(--ex-muted)]">{user.email || ''}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="my-1 bg-[var(--ex-line)]" />
            <DropdownMenuItem onClick={() => openAccountPage('/app/profile')} className="tb-term-account-menu__item">
              <User aria-hidden /> <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openAccountPage('/app/billing')} className="tb-term-account-menu__item">
              <CreditCard aria-hidden /> <span>Billing</span>
              <span className="ml-auto text-[9px] uppercase text-[var(--ex-faint)]">{user.plan || 'free'}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openAccountPage('/app/security')} className="tb-term-account-menu__item">
              <ShieldCheck aria-hidden /> <span>Security</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1 bg-[var(--ex-line)]" />
            <DropdownMenuItem
              onClick={() => { logout(); nav('/'); }}
              className="tb-term-account-menu__item is-danger"
            >
              <LogOut aria-hidden /> <span>Sign out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Link to="/login" className="tb-term-tool tb-term-tool--signin" aria-label="Sign in" title="Sign in">
          <User aria-hidden />
        </Link>
      )}
    </div>
  );
}
