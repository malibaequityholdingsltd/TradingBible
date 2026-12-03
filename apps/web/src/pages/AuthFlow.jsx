import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, ArrowRight, User, KeyRound, BookOpen, ShieldCheck, LineChart, Bot, Sparkles, Loader2, Link2, Phone, CalendarDays } from 'lucide-react';
import { MARKETS, EXPERIENCE, GOALS } from '@/lib/mockData';
import { useAuth } from '@/hooks/useAuth';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/hooks/use-toast';
import PhoneField from '@/components/PhoneField';
import PublicDisclosure from '@/components/PublicDisclosure';
import { TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { Kicker, Card, GoldButton, GhostButton, Note } from '@/components/ui-kit';
import { signupsAllowed, usePlatformSettings } from '@/lib/platformSettings';
import { homeRouteForUser } from '@/lib/homeRoute';
import { readRefFromUrl, trackAffiliateSignup } from '@/lib/affiliate';
import { verifyTotpLogin, passkeyLogin, notifyLogin, accountReactivate } from '@/lib/security';

const LOGO = TRADINGBIBLE_LOGO;
const OTP_COOLDOWN_SECONDS = 60;
const OTP_GLOBAL_COOLDOWN_KEY = 'tb:otp:global-cooldown';
const OTP_RATE_LIMIT_FALLBACK_SECONDS = 15 * 60;
const tokenHashExchanges = new Map();

function exchangeTokenHash(loginWithTokenHash, tokenHash, type) {
  const key = `${type}:${tokenHash}`;
  if (!tokenHashExchanges.has(key)) {
    tokenHashExchanges.set(key, loginWithTokenHash(tokenHash, type));
  }
  return tokenHashExchanges.get(key);
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function otpCooldownKey(email) {
  return `tb:otp:cooldown:${normalizeEmail(email)}`;
}

function readOtpCooldownUntil(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || typeof window === 'undefined') return 0;
  const key = otpCooldownKey(normalizedEmail);
  const raw = window.localStorage.getItem(key);
  const parsed = Number(raw || 0);
  if (!Number.isFinite(parsed) || parsed <= Date.now()) {
    window.localStorage.removeItem(key);
    return 0;
  }
  return parsed;
}

function readGlobalOtpCooldownUntil() {
  if (typeof window === 'undefined') return 0;
  const raw = window.localStorage.getItem(OTP_GLOBAL_COOLDOWN_KEY);
  const parsed = Number(raw || 0);
  if (!Number.isFinite(parsed) || parsed <= Date.now()) {
    window.localStorage.removeItem(OTP_GLOBAL_COOLDOWN_KEY);
    return 0;
  }
  return parsed;
}

function writeOtpCooldownUntil(email, untilTs) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || typeof window === 'undefined') return;
  window.localStorage.setItem(otpCooldownKey(normalizedEmail), String(untilTs));
}

function writeGlobalOtpCooldownUntil(untilTs) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(OTP_GLOBAL_COOLDOWN_KEY, String(untilTs));
}

function parseRetryAfterSeconds(err) {
  // Every resend wait is fixed at 60s flat — longer server lockouts still
  // surface in the error toast itself, but the app never stacks extra waiting.
  const cap = (v) => Math.min(Math.max(0, Number(v) || 0), OTP_COOLDOWN_SECONDS);
  const message = String(err?.message || '');
  const secondsMatch = message.match(/after\s+(\d+)\s+seconds?/i);
  if (secondsMatch) return cap(secondsMatch[1]);
  const minutesMatch = message.match(/after\s+(\d+)\s+minutes?/i);
  if (minutesMatch) return cap(Number(minutesMatch[1]) * 60);
  const hoursMatch = message.match(/after\s+(\d+)\s+hours?/i);
  if (hoursMatch) return cap(Number(hoursMatch[1]) * 60 * 60);
  if (/email rate limit exceeded/i.test(message)) return cap(OTP_RATE_LIMIT_FALLBACK_SECONDS);
  return OTP_COOLDOWN_SECONDS;
}

function formatCooldownDuration(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(Number(totalSeconds) || 0));
  if (seconds < 60) return `${seconds}s`;

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes < 60) {
    return `${minutes}m${remainingSeconds ? ` ${remainingSeconds}s` : ''}`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h${remainingMinutes ? ` ${remainingMinutes}m` : ''}${remainingSeconds ? ` ${remainingSeconds}s` : ''}`;
}

function normalizeOtpCode(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 6);
}

function isOtpRateLimited(err) {
  const message = String(err?.message || '');
  const code = String(err?.code || '');
  return code === 'over_email_send_rate_limit' || /request this after/i.test(message) || err?.status === 429;
}

function describeAuthError(err, t, fallback) {
  const message = String(err?.message || '');
  const code = String(err?.code || '');
  const fb = fallback || (t ? t('c.retry') : 'Please try again.');

  if (code === 'over_email_send_rate_limit' || /request this after/i.test(message)) {
    return message || (t ? t('auth.errRateLimited') : 'Please wait before requesting another code.');
  }
  if (/email rate limit exceeded/i.test(message)) {
    const dur = formatCooldownDuration(3600);
    return t ? t('auth.errTooMany', { dur }) : `Too many code requests were sent recently. Please wait ${dur}, then try again.`;
  }
  if (code === 'otp_disabled' || /email provider is disabled/i.test(message)) {
    return t ? t('auth.errDisabled') : 'Email code login is currently unavailable. Please contact support.';
  }
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return t ? t('auth.errInvalid') : 'Invalid or expired code. Request a new code and try again.';
  }
  if (code === 'user_not_found' || /user not found/i.test(message)) {
    return t ? t('auth.errNoAccount') : 'No account found for that email. Please create an account first.';
  }

  return message || fb;
}

// ─── Layout ──────────────────────────────────────────────────────────

const HERO_LINES = [
  'Your edge is built one reviewed trade at a time.',
  'The coach that never sleeps — compounding your discipline.',
  'From first trade to funded: every step measured.',
];

const HERO_FEATURES = [
  { icon: LineChart, title: 'SI trade reviews', text: 'Every trade analyzed after the close.' },
  { icon: Bot, title: '24/7 SI coach', text: 'Ask anything, in your own words.' },
  { icon: ShieldCheck, title: 'Security by design', text: 'Encrypted transport and server-side access controls.' },
  { icon: Sparkles, title: 'Live Academy', text: 'SI-taught paths and weekly webinars.' },
];

function Shell({ children }) {
  const { settings } = usePlatformSettings();
  const brand = String(settings.platformName || 'TradingBible').trim();
  const words = brand.split(/\s+/);
  const first = words.slice(0, -1).join(' ');
  const last = words[words.length - 1] || '';
  return (
    <div className="auth-shell relative min-h-screen overflow-hidden px-3 pb-8 pt-[calc(4.75rem+var(--safe-top))] sm:px-6 sm:pb-12 sm:pt-[calc(6.5rem+var(--safe-top))]">
      <div className="absolute inset-0 grain opacity-30" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[18rem] w-[18rem] -translate-x-1/2 rounded-full bg-[#d4af37]/10 blur-[140px] sm:h-[36rem] sm:w-[36rem]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-[22rem] w-[22rem] rounded-full bg-[#d4af37]/[0.06] blur-[150px] sm:h-[34rem] sm:w-[34rem]" />
      <div className="relative mx-auto w-full max-w-6xl">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={LOGO} alt={`${brand} logo`} className="h-10 w-10 rounded-lg object-contain gold-glow sm:h-11 sm:w-11" />
            <span className="text-base font-semibold sm:text-lg">{first ? `${first} ` : ''}<span className="gold-text">{last}</span></span>
          </Link>
          <div className="hidden sm:block"><GuideButton /></div>
        </div>
        <div className="mt-8 grid items-center gap-10 lg:mt-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="hidden lg:block"><HeroPanel /></div>
          <div className="relative z-10 mx-auto w-full max-w-xl lg:max-w-none">{children}</div>
        </div>
        <div className="mt-10 sm:mt-12">
          <PublicDisclosure />
        </div>
      </div>
    </div>
  );
}

function HeroPanel() {
  return (
    <div>
      <div className="mb-4"><Kicker>
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d4af37]" />
        SI-POWERED TRADING TERMINAL
      </Kicker></div>
      <h1 className="text-5xl font-extrabold leading-[0.98] tracking-tight">
        Your Trading <span className="gold-text">Terminal.</span><br />
        Track. Analyze. <span className="gold-text">Win.</span>
      </h1>
      <div className="relative mt-6 h-10 max-w-md" aria-hidden="true">
        {HERO_LINES.map((line) => (
          <p key={line} className="auth-rotate-line text-base leading-5 text-[#aeaeb2]">{line}</p>
        ))}
      </div>
      <div className="mt-10 grid max-w-md grid-cols-2 gap-3">
        {HERO_FEATURES.map(({ icon: Icon, title, text }) => (
          <Card key={title} className="p-4">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#d4af37]/12 text-[#d4af37]"><Icon className="h-4 w-4" /></div>
            <div className="mt-2.5 text-sm font-semibold text-[#f5f5f7]">{title}</div>
            <div className="mt-1 text-xs leading-4 text-[#8e8e93]">{text}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function GuideButton() {
  return (
    <GhostButton to="/guides">
      <BookOpen className="h-4 w-4" />
      Guide
    </GhostButton>
  );
}

// ─── Form primitives ─────────────────────────────────────────────────

const Field = ({ icon: Icon, ...p }) => (
  <div className="auth-field flex min-h-[44px] items-center gap-2.5 rounded-xl border border-[#d4af37]/15 bg-[#0f0f14] px-3.5 py-2.5 focus-within:border-[#d4af37]/50 sm:min-h-[48px] sm:gap-3 sm:px-4 sm:py-3">
    <Icon className="auth-field-icon h-4 w-4 shrink-0 text-[#8e8e93]" />
    <input {...p} className="auth-input w-full bg-transparent text-sm text-[#f5f5f7] placeholder-[#6e6e73] outline-none sm:text-sm" />
  </div>
);

function OtpInput({ value, onChange, disabled, onComplete }) {
  const digits = normalizeOtpCode(value);
  const refs = useRef([]);
  const focusBox = (i) => refs.current[Math.max(0, Math.min(5, i))]?.focus();

  const setAt = (i, d) => {
    const next = `${digits.slice(0, i)}${d}${digits.slice(i + 1)}`.slice(0, 6);
    onChange(next);
    if (d) focusBox(i + 1);
  };

  useEffect(() => {
    if (digits.length === 6 && onComplete && !disabled) onComplete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits]);

  const handlePaste = (e) => {
    e.preventDefault();
    const text = String(e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (text) {
      onChange(text);
      focusBox(text.length - 1);
    }
  };

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={digits[i] || ''}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          disabled={disabled}
          aria-label={`Digit ${i + 1} of 6`}
          onPaste={handlePaste}
          onChange={(e) => setAt(i, e.target.value.replace(/\D/g, '').slice(-1))}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digits[i]) { e.preventDefault(); focusBox(i - 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); focusBox(i - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); focusBox(i + 1); }
          }}
          className="auth-otp-box"
        />
      ))}
    </div>
  );
}

function AuthTabs({ mode, t }) {
  const base = 'auth-tabs__link grid h-10 min-h-[40px] place-items-center rounded-full text-sm font-semibold transition';
  const active = 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f] shadow-[0_8px_24px_-8px_rgba(212,175,55,0.6)]';
  const idle = 'text-[#8e8e93] hover:text-[#f5f5f7]';
  return (
    <div className="grid grid-cols-2 gap-1 rounded-full border border-[#d4af37]/15 bg-white/[0.03] p-1">
      <Link to="/login" className={`${base} ${mode === 'login' ? active : idle}`}>{t('auth.login')}</Link>
      <Link to="/signup" className={`${base} ${mode === 'signup' ? active : idle}`}>{t('auth.signup')}</Link>
    </div>
  );
}

function StepsBar({ step, total }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25]' : 'bg-white/10'}`} />
      ))}
    </div>
  );
}

function TrustStrip({ t }) {
  return (
    <div className="mt-4"><Note>
      {t('bill.noPlanYet', null, 'Subscribe to unlock the full terminal.')}
    </Note></div>
  );
}

function AuthFormFrame({ mode, title, subtitle, step, totalSteps, children, footer, t }) {
  const tt = t || ((k) => k);
  return (
    <Card className="relative overflow-hidden p-4 sm:p-6 lg:p-8">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#d4af37]/70 to-transparent" />
      <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-[#d4af37]/10 blur-3xl sm:h-56 sm:w-56" />
      <div className="relative space-y-5 sm:space-y-6">
        <AuthTabs mode={mode} t={tt} />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[2rem]">{title}</h1>
          <p className="max-w-xl text-xs leading-5 text-[#aeaeb2] sm:text-sm">{subtitle}</p>
        </div>
        {step ? <StepsBar step={step} total={totalSteps || 2} /> : null}
        <div>{children}</div>
        {footer ? <div>{footer}</div> : null}
      </div>
    </Card>
  );
}

const ProviderButtons = ({ busy, onGoogle, onDiscord, t }) => {
  const tt = t || ((k) => k);
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
      <button
        type="button"
        onClick={onGoogle}
        disabled={busy}
        aria-label={tt('auth.continueGoogle')}
        className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.96] px-3 text-sm font-semibold text-[#121212] shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:border-[#d4af37]/40 hover:shadow-[0_14px_36px_rgba(212,175,55,0.15)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <GoogleLogo />
        <span className="hidden xs:inline sm:inline">Google</span>
      </button>
      <button
        type="button"
        onClick={onDiscord}
        disabled={busy}
        aria-label={tt('auth.continueDiscord', null, 'Continue with Discord')}
        className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#5865F2]/40 bg-[#5865F2] px-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(88,101,242,0.35)] transition hover:-translate-y-0.5 hover:border-[#d4af37]/40 hover:shadow-[0_14px_36px_rgba(88,101,242,0.45)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <DiscordLogo />
        <span className="hidden xs:inline sm:inline">Discord</span>
      </button>
    </div>
  );
};

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5">
      <path fill="#EA4335" d="M24 19.6v8h11.3c-.5 2.7-2 5-4.2 6.6l6.8 5.3c4-3.7 6.3-9.1 6.3-15.5 0-1.5-.1-2.6-.4-4.4H24z" />
      <path fill="#34A853" d="M11.5 28.5 10.8 29l-7.1 5.5C7.5 42.8 15 48 24 48c6.1 0 11.3-2 15-5.4l-6.8-5.3c-1.9 1.3-4.4 2.1-7.2 2.1-5.6 0-10.3-3.8-12-8.9l-.1.1z" />
      <path fill="#FBBC05" d="M3.7 15.8 10.8 21l.3-.1c1.8-5.2 6.5-8.9 12.1-8.9 3 0 5.8 1 7.9 2.9l6-6C33.3 4.5 28.9 2.7 24 2.7 15.7 2.7 8.5 7.5 3.7 15.8z" />
      <path fill="#4285F4" d="M24 9.5c3.3 0 6.2 1.1 8.6 3.2l6.4-6.4C35.3 2.6 30.2 0 24 0 15.7 0 8.5 4.8 3.7 13.1l7.1 5.5C12.8 13.5 17.8 9.5 24 9.5z" opacity=".001" />
      <path fill="#4285F4" d="M24 19.6v8H35.3c-.5 2.7-2 5-4.2 6.6l6.8 5.3c4-3.7 6.3-9.1 6.3-15.5 0-1.5-.1-2.6-.4-4.4H24z" opacity=".001" />
      <path fill="#4285F4" d="M24 19.6v8h11.3c-.5 2.7-2 5-4.2 6.6l6.8 5.3c4-3.7 6.3-9.1 6.3-15.5 0-1.5-.1-2.6-.4-4.4H24z" opacity=".001" />
      <path fill="#4285F4" d="M24 19.6v8h11.3c-.5 2.7-2 5-4.2 6.6l6.8 5.3c4-3.7 6.3-9.1 6.3-15.5 0-1.5-.1-2.6-.4-4.4H24z" opacity=".001" />
      <path fill="#4285F4" d="M24 48c6.1 0 11.3-2 15-5.4l-6.8-5.3c-1.9 1.3-4.4 2.1-7.2 2.1-5.6 0-10.3-3.8-12-8.9l-.1.1L3.7 41.3C8.5 44.8 15.7 48 24 48z" opacity=".001" />
    </svg>
  );
}

function DiscordLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

// ─── Pages ───────────────────────────────────────────────────────────

export function LoginPage() {
  const nav = useNavigate();
  const location = useLocation();
  const requestedNext = new URLSearchParams(location.search).get('next') || '';
  const nextPath = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '';
  const { requestOTP, loginWithCode, loginWithProvider, loginWithTokenHash, user, isAuthed, isAuthReady, logout } = useAuth();
  const { settings } = usePlatformSettings();
  const { t } = useI18n();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState('');
  const [sent, setSent] = useState(false);
  const [needTotp, setNeedTotp] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [pendingAuth, setPendingAuth] = useState(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  // Email-link return: a branded link may carry ?token_hash= (our Send Email
  // hook) or ?code= (PKCE). Exchange it here so every auth step stays on the
  // TradingBible domain instead of showing a provider project hostname.
  const [linkState, setLinkState] = useState(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(String(window.location.hash || '').replace(/^#/, ''));
      const err = sp.get('error') || sp.get('error_code') || hash.get('error') || hash.get('error_code');
      if (err) {
        const raw = hash.get('error_description') || sp.get('error_description') || err;
        return { status: 'error', message: String(raw).replace(/\+/g, ' ') };
      }
      if (sp.get('token_hash') || sp.get('code') || hash.get('access_token')) return { status: 'pending' };
      return null;
    } catch { return null; }
  });
  const tokenHash = new URLSearchParams(location.search).get('token_hash') || '';
  const tokenHashType = new URLSearchParams(location.search).get('type') || 'magiclink';

  const finishLogin = (auth) => {
    notifyLogin();
    nav(nextPath || homeRouteForUser(auth?.record), { replace: true });
  };

  useEffect(() => {
    if (isAuthReady && isAuthed) {
      nav(nextPath || homeRouteForUser(user), { replace: true });
    }
  }, [isAuthReady, isAuthed, nav, nextPath, user]);

  useEffect(() => {
    const existing = Math.max(readOtpCooldownUntil(email), readGlobalOtpCooldownUntil());
    setCooldownUntil(existing);
  }, [email]);

  useEffect(() => {
    if (!cooldownUntil) {
      setCooldownSeconds(0);
      return undefined;
    }
    const update = () => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownSeconds(remaining);
      if (remaining === 0) setCooldownUntil(0);
    };
    update();
    const timer = window.setInterval(() => {
      update();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const sendCode = async (e) => {
    e?.preventDefault?.();
    if (!email.trim()) {
      toast({ variant: 'destructive', title: t('auth.e.enterEmail'), description: t('auth.e.needEmail') });
      return;
    }
    if (cooldownSeconds > 0) {
      toast({ title: t('auth.e.waitTitle'), description: t('auth.e.waitMore', { dur: formatCooldownDuration(cooldownSeconds) }) });
      return;
    }
    setBusy(true);
    try {
      await requestOTP({ email: email.trim(), shouldCreateUser: true });
      const until = Date.now() + OTP_COOLDOWN_SECONDS * 1000;
      writeOtpCooldownUntil(email, until);
      setCooldownUntil(until);
      setSent(true);
      toast({ title: t('auth.e.sentTitle'), description: t('auth.e.sentDesc') });
    } catch (err) {
      if (isOtpRateLimited(err)) {
        const waitFor = parseRetryAfterSeconds(err);
        const until = Date.now() + waitFor * 1000;
        writeOtpCooldownUntil(email, until);
        writeGlobalOtpCooldownUntil(until);
        setCooldownUntil(until);
        setSent(true);
      }
      toast({ variant: 'destructive', title: t('auth.e.sendFail'), description: describeAuthError(err, t) });
    } finally { setBusy(false); }
  };

  const [linkMode, setLinkMode] = useState(false);
  const [magicLink, setMagicLink] = useState('');

  const completeEmailLogin = async (auth) => {
    const account = auth?.record?.user_settings?.account;
    if (account?.status === 'closed') {
      await logout?.();
      toast({ variant: 'destructive', title: t('auth.e.closed'), description: t('auth.e.closedDesc') });
      return;
    }
    if (account?.status === 'deactivated') {
      await accountReactivate();
    }
    const totp = auth?.record?.user_settings?.totp;
    if (totp?.enabled) {
      setPendingAuth(auth);
      setSent(false);
      setNeedTotp(true);
      toast({ title: t('auth.e.totpNeed'), description: t('auth.e.totpDesc') });
      return;
    }
    finishLogin(auth);
  };

  const completeEmailLoginRef = useRef(completeEmailLogin);
  useEffect(() => {
    completeEmailLoginRef.current = completeEmailLogin;
  }, [completeEmailLogin]);

  useEffect(() => {
    if (!tokenHash) return undefined;
    let cancelled = false;
    const key = `${tokenHashType}:${tokenHash}`;
    (async () => {
      setBusy(true);
      setLinkState({ status: 'pending' });
      try {
        const auth = await exchangeTokenHash(loginWithTokenHash, tokenHash, tokenHashType);
        if (cancelled) return;
        const url = new URL(window.location.href);
        url.searchParams.delete('token_hash');
        url.searchParams.delete('type');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        setLinkState(null);
        await completeEmailLoginRef.current(auth);
      } catch (err) {
        tokenHashExchanges.delete(key);
        if (!cancelled) {
          const message = describeAuthError(err, t);
          setLinkState({ status: 'error', message });
          toast({ variant: 'destructive', title: t('auth.linkFailed', null, 'That sign-in link didn’t work.'), description: message });
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [tokenHash, tokenHashType, loginWithTokenHash, t, toast]);

  const verifyCode = async (e) => {
    e?.preventDefault?.();
    if (busy) return;
    const token = normalizeOtpCode(code);
    if (!email.trim() || token.length !== 6) {
      toast({ variant: 'destructive', title: t('auth.e.enter6'), description: t('auth.e.checkCode') });
      return;
    }
    setBusy(true);
    try {
      const auth = await loginWithCode(email.trim(), token);
      await completeEmailLogin(auth);
    } catch (err) {
      toast({ variant: 'destructive', title: t('auth.e.invalidCode'), description: describeAuthError(err, t) });
    } finally { setBusy(false); }
  };

  const verifyLink = async (e) => {
    e?.preventDefault?.();
    if (busy) return;
    if (!email.trim() || !magicLink.trim()) {
      toast({ variant: 'destructive', title: t('auth.e.enterLink', null, 'Paste your sign-in link'), description: t('auth.e.enterLinkDesc', null, 'Copy the button link from your email and paste it here.') });
      return;
    }
    setBusy(true);
    try {
      const auth = await loginWithCode(email.trim(), magicLink.trim());
      await completeEmailLogin(auth);
    } catch (err) {
      toast({ variant: 'destructive', title: t('auth.e.invalidCode'), description: describeAuthError(err, t) });
    } finally { setBusy(false); }
  };

  const verifyTotpStep = async (e) => {
    e?.preventDefault?.();
    if (busy) return;
    const token = normalizeOtpCode(totpCode);
    if (token.length !== 6) {
      toast({ variant: 'destructive', title: t('auth.e.enter6'), description: t('auth.e.totpDesc') });
      return;
    }
    setBusy(true);
    try {
      await verifyTotpLogin(token);
      finishLogin(pendingAuth);
    } catch (err) {
      toast({ variant: 'destructive', title: t('auth.e.totpBad'), description: String(err?.message || t('c.retry')) });
    } finally { setBusy(false); }
  };

  const signInWithPasskey = async () => {
    const normalized = normalizeEmail(email);
    if (!normalized) {
      toast({ variant: 'destructive', title: t('auth.e.enterEmail'), description: t('auth.e.pkNeedDesc') });
      return;
    }
    setPasskeyBusy(true);
    try {
      const result = await passkeyLogin(normalized);
      if (!result?.otp) throw new Error(t('auth.e.pkSession'));
      const auth = await loginWithCode(result.email, result.otp);
      const account = auth?.record?.user_settings?.account;
      if (account?.status === 'closed') {
        await logout?.();
        toast({ variant: 'destructive', title: t('auth.e.closed'), description: t('auth.e.closedDesc') });
        return;
      }
      if (account?.status === 'deactivated') {
        await accountReactivate();
      }
      finishLogin(auth);
    } catch (err) {
      toast({ variant: 'destructive', title: t('auth.e.pkFail'), description: String(err?.message || t('c.retry')) });
    } finally { setPasskeyBusy(false); }
  };

  const startOAuth = async (provider) => {
    setOauthBusy(provider);
    try {
      await loginWithProvider(provider);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: t('auth.e.oauth', { p: provider === 'google' ? 'Google' : 'Discord' }),
        description: describeAuthError(err, t),
      });
      setOauthBusy('');
    }
  };

  return (
    <Shell>
      <AuthFormFrame
        mode="login"
        t={t}
        title={needTotp ? t('auth.totpTitle') : (sent ? t('auth.checkInbox') : t('auth.welcomeBack'))}
        subtitle={needTotp
          ? t('auth.totpSub')
          : (sent
            ? t('auth.sentSub', { email: email || 'your inbox' })
            : t('auth.loginSub'))}
        step={needTotp ? 2 : (sent ? 2 : 1)}
        totalSteps={2}
        footer={
          <div className="mt-5 space-y-2 text-center text-sm text-[#8e8e93]">
            <p>{t('auth.newTo')} <Link to="/signup" className="font-medium text-[#d4af37] hover:underline">{t('auth.signup')}</Link></p>
            <p className="text-xs"><Link to="/reset" className="text-[#8e8e93] hover:text-[#d4af37] hover:underline">Trouble signing in?</Link></p>
          </div>
        }
      >
        {linkState?.status === 'pending' && (
          <Note icon={Loader2}>
            {t('auth.linkSigningIn', null, 'Signing you in from your email link…')}
          </Note>
        )}
        {linkState?.status === 'error' && (
          <div className="mb-3 rounded-xl border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-sm">
            <p className="font-semibold text-red-400">{t('auth.linkFailed', null, 'That sign-in link didn’t work.')}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#c7c7cc]">{linkState.message}</p>
          </div>
        )}
        <form className="space-y-3 sm:space-y-3.5" onSubmit={needTotp ? verifyTotpStep : (sent ? (linkMode ? verifyLink : verifyCode) : sendCode)}>
          {!needTotp && <Field icon={Mail} type="email" placeholder={t('auth.emailPh')} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />}
          {!needTotp && sent && !linkMode && (
            <div className="space-y-2.5">
              <OtpInput
                value={code}
                disabled={busy}
                onChange={setCode}
                onComplete={() => verifyCode()}
              />
              <p className="text-center text-[11px] text-[#8e8e93]">{t('auth.e.noMail')}</p>
              <p className="text-center text-[11px]"><button type="button" onClick={() => setLinkMode(true)} className="font-medium text-[#d4af37] hover:underline">{t('auth.e.haveLink', null, 'No code? Paste the sign-in link instead')}</button></p>
            </div>
          )}
          {!needTotp && sent && linkMode && (
            <div className="space-y-2.5">
              <Field icon={Link2} type="text" placeholder={t('auth.e.linkPh', null, 'Paste the sign-in link from your email')} value={magicLink} onChange={(e) => setMagicLink(e.target.value)} autoComplete="off" />
              <p className="text-center text-[11px]"><button type="button" onClick={() => { setLinkMode(false); setMagicLink(''); }} className="font-medium text-[#d4af37] hover:underline">{t('auth.e.haveCode', null, 'Have a 6-digit code instead?')}</button></p>
            </div>
          )}
          {needTotp && (
            <OtpInput
              value={totpCode}
              disabled={busy}
              onChange={setTotpCode}
              onComplete={() => verifyTotpStep()}
            />
          )}
          <GoldButton type="submit" disabled={busy || (!needTotp && !sent && cooldownSeconds > 0)} className="w-full btn-spotlight">{busy ? t('auth.e.plsWait') : (needTotp ? t('auth.verifyTotp') : (sent ? t('auth.verifySignin') : t('auth.sendCode')))} <ArrowRight className="h-4 w-4" /></GoldButton>
        </form>
        {needTotp && <div className="mt-3 text-center text-xs sm:mt-4"><button type="button" disabled={busy} onClick={() => { setNeedTotp(false); setTotpCode(''); setPendingAuth(null); }} className="text-[#8e8e93] hover:text-[#d4af37]">{t('auth.backToEmail')}</button></div>}
        {!needTotp && sent && <div className="mt-3 text-center text-xs sm:mt-4"><button type="button" disabled={busy || cooldownSeconds > 0} onClick={sendCode} className="text-[#8e8e93] hover:text-[#d4af37] disabled:cursor-not-allowed disabled:opacity-60">{cooldownSeconds > 0 ? t('auth.e.resendIn', { n: cooldownSeconds }) : t('auth.e.resend')}</button></div>}
        {!needTotp && cooldownSeconds > 0 && <p className="mt-2 text-center text-xs text-[#8e8e93]">{t('auth.e.coolNote', { dur: formatCooldownDuration(cooldownSeconds) })}</p>}
        {!needTotp && !sent && (
          <>
            <Card className="mt-4 p-3 sm:p-4">
              <ProviderButtons busy={oauthBusy} t={t} onGoogle={() => startOAuth('google')} onDiscord={() => startOAuth('discord')} />
            </Card>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] uppercase tracking-widest text-[#8e8e93]">{t('auth.or')}</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <GhostButton
              disabled={passkeyBusy}
              onClick={signInWithPasskey}
              className="mt-1.5 w-full"
            >
              {passkeyBusy ? t('auth.e.passkeyVerifying') : <><ShieldCheck className="h-4 w-4" /> {t('auth.passkey')}</>}
            </GhostButton>
          </>
        )}
      </AuthFormFrame>
      <TrustStrip t={t} />
    </Shell>
  );
}

export function SignupPage() {
  const nav = useNavigate();
  const { requestOTP, loginWithCode, loginWithProvider, user, isAuthed, isAuthReady } = useAuth();
  const { settings } = usePlatformSettings();
  const { t } = useI18n();
  const { toast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState('');
  const [sent, setSent] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (isAuthReady && isAuthed) {
      nav(homeRouteForUser(user), { replace: true });
    }
  }, [isAuthReady, isAuthed, nav, user]);

  useEffect(() => {
    const existing = Math.max(readOtpCooldownUntil(email), readGlobalOtpCooldownUntil());
    setCooldownUntil(existing);
  }, [email]);

  useEffect(() => {
    if (!cooldownUntil) {
      setCooldownSeconds(0);
      return undefined;
    }
    const update = () => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownSeconds(remaining);
      if (remaining === 0) setCooldownUntil(0);
    };
    update();
    const timer = window.setInterval(() => {
      update();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  useEffect(() => {
    readRefFromUrl();
  }, []);

  const submit = async (e) => {
    e?.preventDefault?.();
    if (busy) return;
    if (!sent && cooldownSeconds > 0) {
      toast({ title: t('auth.e.waitTitle'), description: t('auth.e.waitMore', { dur: formatCooldownDuration(cooldownSeconds) }) });
      return;
    }
    setBusy(true);
    try {
      if (!sent) {
        const first = firstName.trim();
        const last = lastName.trim();
        const mail = email.trim();
        const tel = phone.trim();
        if (!first || !last) {
          toast({ variant: 'destructive', title: t('auth.firstName', null, 'First name'), description: t('auth.nameRequired', null, 'Please enter your first and last name.') });
          return;
        }
        if (!accepted) {
          toast({ variant: 'destructive', title: 'Accept the terms', description: 'You must accept the Terms of Service and Privacy Policy to create an account.' });
          return;
        }
        if (!mail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
          toast({ variant: 'destructive', title: t('auth.emailAddress', null, 'Email'), description: t('auth.emailRequired', null, 'A valid email address is required.') });
          return;
        }
        if (!tel || tel.replace(/\D/g, '').length < 7) {
          toast({ variant: 'destructive', title: t('auth.phone', null, 'Phone'), description: t('auth.phoneRequired', null, 'A valid phone number is required.') });
          return;
        }
        if (!dob) {
          toast({ variant: 'destructive', title: t('auth.dob', null, 'Date of birth'), description: t('auth.dobRequired', null, 'Your date of birth is required.') });
          return;
        }
        const birth = new Date(`${dob}T00:00:00`);
        const adult = new Date(birth);
        adult.setFullYear(adult.getFullYear() + 18);
        if (Number.isNaN(birth.getTime()) || adult > new Date()) {
          toast({ variant: 'destructive', title: t('auth.dob', null, 'Date of birth'), description: t('auth.mustBe18', null, 'You must be at least 18 years old to open an account.') });
          return;
        }
        await requestOTP({
          email: mail,
          shouldCreateUser: true,
          first_name: first,
          last_name: last,
          dob,
          phone: tel,
          role: 'user',
          accountType: 'trader',
        });
        const until = Date.now() + OTP_COOLDOWN_SECONDS * 1000;
        writeOtpCooldownUntil(email, until);
        setCooldownUntil(until);
        setSent(true);
        toast({ title: t('auth.e.sentTitle'), description: t('auth.e.createdDesc') });
        trackAffiliateSignup(readRefFromUrl(), email.trim());
        return;
      }
      const token = normalizeOtpCode(code);
      if (token.length !== 6) {
        toast({ variant: 'destructive', title: t('auth.e.enter6'), description: t('auth.e.checkCode') });
        return;
      }
      await loginWithCode(email.trim(), token);
      // New accounts start free and can explore before choosing Premium.
      nav('/app/welcome', { replace: true });
    } catch (err) {
      if (!sent && isOtpRateLimited(err)) {
        const waitFor = parseRetryAfterSeconds(err);
        const until = Date.now() + waitFor * 1000;
        writeOtpCooldownUntil(email, until);
        writeGlobalOtpCooldownUntil(until);
        setCooldownUntil(until);
        setSent(true);
      }
      toast({ variant: 'destructive', title: sent ? t('auth.e.invalidCode') : t('auth.e.sendFail'), description: describeAuthError(err, t) });
    } finally { setBusy(false); }
  };

  const startOAuth = async (provider) => {
    setOauthBusy(provider);
    try {
      await loginWithProvider(provider);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: t('auth.e.oauth', { p: provider === 'google' ? 'Google' : 'Discord' }),
        description: describeAuthError(err, t),
      });
      setOauthBusy('');
    }
  };

  const resend = async () => {
    if (cooldownSeconds > 0) {
      toast({ title: t('auth.e.waitTitle'), description: t('auth.e.waitMore', { dur: formatCooldownDuration(cooldownSeconds) }) });
      return;
    }
    setBusy(true);
    try {
      await requestOTP({
        email: email.trim(),
        shouldCreateUser: true,
        first_name: firstName.trim() || undefined,
        last_name: lastName.trim() || undefined,
        dob: dob || undefined,
        phone: phone.trim() || undefined,
        accountType: 'trader',
      });
      const until = Date.now() + OTP_COOLDOWN_SECONDS * 1000;
      writeOtpCooldownUntil(email, until);
      setCooldownUntil(until);
      toast({ title: t('auth.e.codeResent') });
    } catch (err) {
      if (isOtpRateLimited(err)) {
        const waitFor = parseRetryAfterSeconds(err);
        const until = Date.now() + waitFor * 1000;
        writeOtpCooldownUntil(email, until);
        writeGlobalOtpCooldownUntil(until);
        setCooldownUntil(until);
      }
      toast({ variant: 'destructive', title: t('auth.e.resendFail'), description: describeAuthError(err, t) });
    } finally { setBusy(false); }
  };

  if (!signupsAllowed(settings)) {
    const brand = String(settings.platformName || 'TradingBible').trim();
    return (
      <Shell>
        <div className="mx-auto w-full max-w-md">
          <Card className="p-6 text-center sm:p-7">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/25 text-[#d4af37]"><KeyRound className="h-5 w-5" /></div>
            <h1 className="text-xl font-bold">{t('auth.signupsPaused')}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#8e8e93]">
              {t('auth.pausedBody', { brand })}
            </p>
            <GoldButton to="/login" className="mt-6 w-full">{t('auth.loginAccount')} <ArrowRight className="h-4 w-4" /></GoldButton>
          </Card>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <AuthFormFrame
        mode="signup"
        t={t}
        title={sent ? t('auth.almostThere') : t('auth.createTitle')}
        subtitle={sent
          ? t('auth.signupSentSub', { email: email || 'your inbox' })
          : t('auth.signupSub')}
        step={sent ? 2 : 1}
        totalSteps={2}
        footer={
          <p className="mt-5 text-center text-sm text-[#8e8e93]">
            {t('auth.haveAccount')} <Link to="/login" className="font-medium text-[#d4af37] hover:underline">{t('auth.login')}</Link>
          </p>
        }
      >
        <form className="space-y-2.5 sm:space-y-3" onSubmit={submit}>
          {!sent && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <Field icon={User} type="text" placeholder={t('auth.firstName', null, 'First name')} value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
                <Field icon={User} type="text" placeholder={t('auth.lastName', null, 'Last name')} value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
              </div>
              <Field icon={Mail} type="email" placeholder={t('auth.emailPh')} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              <div className="grid grid-cols-1 gap-2.5">
                <PhoneField value={phone} onChange={setPhone} />
                <Field icon={CalendarDays} type="date" placeholder={t('auth.dob', null, 'Date of birth')} value={dob} onChange={(e) => setDob(e.target.value)} required max={new Date().toISOString().slice(0, 10)} />
              </div>
              <p className="rounded-xl border border-red-400/25 bg-red-400/[0.05] p-2.5 text-center text-[11px] leading-relaxed text-[#c7c7cc]">
                <span className="font-bold text-red-400">Use your real government identity.</span> Name and date of birth are used for KYC verification and cannot be changed later — any mistake means opening a new account.
              </p>
              <label className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-[11px] leading-relaxed text-[#a9a494]">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#d4af37]"
                  required
                />
                <span>
                  I agree to the <Link to="/terms" target="_blank" rel="noreferrer" className="font-medium text-[#d4af37] hover:underline">Terms of Service</Link> and <Link to="/privacy" target="_blank" rel="noreferrer" className="font-medium text-[#d4af37] hover:underline">Privacy Policy</Link>, and confirm the identity details above are mine.
                </span>
              </label>
              <p className="text-center text-xs text-[#8e8e93]">{t('auth.codeHint')}</p>
            </>
          )}
          {sent && (
            <OtpInput
              value={code}
              disabled={busy}
              onChange={setCode}
              onComplete={() => submit()}
            />
          )}
          <GoldButton type="submit" disabled={busy || (!sent && (!accepted || cooldownSeconds > 0))} className="w-full btn-spotlight">{busy ? t('auth.e.plsWait') : (sent ? t('auth.verifyContinue') : t('auth.sendCode'))} <ArrowRight className="h-4 w-4" /></GoldButton>
        </form>
        {sent && <div className="mt-3 text-center text-xs sm:mt-4"><button type="button" disabled={busy || cooldownSeconds > 0} onClick={resend} className="text-[#8e8e93] hover:text-[#d4af37] disabled:cursor-not-allowed disabled:opacity-60">{cooldownSeconds > 0 ? t('auth.e.resendIn', { n: cooldownSeconds }) : t('auth.e.resend')}</button></div>}
        {!sent && cooldownSeconds <= 0 && (
          <>
            <Card className="mt-4 p-3 sm:p-4">
              <ProviderButtons busy={oauthBusy} t={t} onGoogle={() => startOAuth('google')} onDiscord={() => startOAuth('discord')} />
            </Card>
            <p className="mt-2 text-center text-[10px] leading-relaxed text-[#6f6b60]">
              Continuing with a provider means you agree to the <a href="/terms" target="_blank" rel="noreferrer" className="text-[#9c8b55] hover:underline">Terms</a> and <a href="/privacy" target="_blank" rel="noreferrer" className="text-[#9c8b55] hover:underline">Privacy Policy</a>.
            </p>
          </>
        )}
        {cooldownSeconds > 0 && <p className="mt-2 text-center text-xs text-[#8e8e93]">{t('auth.e.coolNote', { dur: formatCooldownDuration(cooldownSeconds) })}</p>}
      </AuthFormFrame>
      <TrustStrip t={t} />
    </Shell>
  );
}

export function ResetPage() {
  const { settings } = usePlatformSettings();
  const { t } = useI18n();
  const support = String(settings.supportEmail || 'support@tradingbible.app');
  return (
    <Shell>
      <div className="mx-auto w-full max-w-md">
        <Card className="p-6 sm:p-7">
          <Kicker>Account recovery</Kicker>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">There is no password to reset.</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#a9a494]">
            TradingBible signs you in with a one-time email code, Google, Discord or a passkey. Use the option you already control — there is no password stored for us to reset.
          </p>
          <div className="mt-5 space-y-2.5 text-xs leading-relaxed text-[#8e8e93]">
            <p><strong className="text-[#d4cebd]">Still have your email?</strong> Return to sign in and request a fresh six-digit code.</p>
            <p><strong className="text-[#d4cebd]">Lost a passkey?</strong> Sign in with the email code instead, then add a new passkey in Security.</p>
            <p><strong className="text-[#d4cebd]">Lost access to the email?</strong> Email support from a contact address you still control. We verify identity before changing account access.</p>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <GoldButton to="/login" className="w-full">{t('auth.login')} <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton href={`mailto:${support}?subject=Account%20recovery`} className="w-full">Email {support}</GhostButton>
          </div>
        </Card>
      </div>
    </Shell>
  );
}

const Group = ({ title, options, value, onChange }) => (
  <div>
    <p className="mb-2 text-sm font-medium text-[#c7c7cc]">{title}</p>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)} className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-sm transition ${value === o ? 'border-[#d4af37] bg-[#d4af37]/12 text-[#f5f5f7]' : 'border-[#d4af37]/15 text-[#8e8e93] hover:border-[#d4af37]/40'}`}>{o}</button>
      ))}
    </div>
  </div>
);

export function OnboardingPage() {
  const nav = useNavigate();
  const { updateProfile } = useAuth();
  const { t } = useI18n();
  const [market, setMarket] = useState('Forex');
  const [exp, setExp] = useState('Intermediate');
  const [goal, setGoal] = useState('Discipline');
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    setBusy(true);
    try {
      await updateProfile({ primaryMarket: market, experience: exp, goal });
      nav('/app/billing');
    } catch (err) {
      nav('/app/billing');
      console.error('Onboarding save failed:', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <div className="mx-auto w-full max-w-md">
      <Card className="p-6 sm:p-7">
        <h1 className="text-2xl font-bold">{t('auth.tailor')}</h1>
        <p className="auth-muted mt-1 text-sm text-[#8e8e93]">{t('auth.tailorSub')}</p>
        <div className="mt-6 space-y-6">
          <Group title={t('auth.primaryMarket')} options={MARKETS} value={market} onChange={setMarket} />
          <Group title={t('auth.experience')} options={EXPERIENCE} value={exp} onChange={setExp} />
          <Group title={t('auth.mainGoal')} options={GOALS} value={goal} onChange={setGoal} />
        </div>
        <GoldButton onClick={finish} disabled={busy} className="mt-8 w-full">{t('auth.connectBrokers')} <ArrowRight className="h-4 w-4" /></GoldButton>
      </Card>
      </div>
    </Shell>
  );
}
