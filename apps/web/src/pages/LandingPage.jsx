import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, ArrowUpRight, BarChart3, BookOpen, Bot, CalendarDays, Check,
  GraduationCap, KeyRound, Menu, Plug, Radar,
  ShieldCheck, Target, Trophy, Wallet, X,
} from 'lucide-react';
import { PLANS, translatePlan } from '@/lib/mockData';
import Footer from '@/components/Footer';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { BrandName, TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { homeRouteForUser } from '@/lib/homeRoute';
import { useI18n } from '@/lib/i18n';
import { signupsAllowed, usePlatformSettings } from '@/lib/platformSettings';
import { Card, GhostButton, GoldButton, Kicker } from '@/components/ui-kit';
import { IosIcon } from '@/components/IosIcon';
import {
  CountUp, LaunchCountdown, LaunchPill, Marquee, Parallax, Reveal, ScrollProgress,
  SectionRail, SignalField, Stagger, StaggerItem, TiltCard,
} from '@/components/PublicMotion';
import '@/styles/landing-page.css';

const LOGO = TRADINGBIBLE_LOGO;

const STATS = [
  { value: '3', count: 3, label: 'Read-only broker adapters', note: 'Binance · Bybit · OKX' },
  { value: '347', count: 347, label: 'Academy lessons', note: 'Four schools · 17 programmes' },
  { value: '24/7', label: 'SI coaching', note: 'Grounded in your history' },
  { value: '0 TBC', label: 'Tokens issued', note: '100M max proposed' },
];

const LOOP = [
  { icon: Plug, title: 'Connect', body: 'Broker accounts and self-custody wallets. Live accounts only — never demos.' },
  { icon: BookOpen, title: 'Record', body: 'Every fill, balance, note and decision lands in one journal.' },
  { icon: Bot, title: 'Review', body: 'SI grades the decision, not just the result, against your own record.' },
  { icon: Target, title: 'Repeat', body: 'Leave with one focus for the next session — not another signal.' },
];

const REASONS = [
  ['01', 'The record is the edge', 'Most platforms show you the market. TradingBible reconstructs the trade: the setup, the risk, the note and the outcome. Your record becomes the thing you can actually improve.'],
  ['02', 'The review is the product', 'Analytics tell you what happened. A review tells you why. SI turns synced trades into a repeatable feedback loop instead of a wall of charts.'],
  ['03', 'The coach has context', 'SI answers from your real journal, your real positions and your real mistakes. It is not a generic signal bot with a chat box.'],
  ['04', 'The company is private by design', 'TradingBible is a private, pre-IPO company. TB is a proposed ticker. There is no listed share price, market capitalisation or trading volume to present.'],
];

const MODULES = [
  {
    icon: BarChart3, tag: 'TERMINAL', title: 'A workstation, not a watchlist',
    body: 'Pro-grade charts, order flow and five traded markets in one desk — with digital-asset balances, TradingBible TV and 240+ symbols for context.',
    to: '/app/terminal', link: 'Open the public terminal',
  },
  {
    icon: Plug, tag: 'CONNECT', title: 'A journal that syncs itself',
    body: 'Connect Binance, Bybit or OKX over a read-only API key. Trades and balances sync from verified adapters; additional brokers and MT5 bridge routes appear only when their integration is live.',
    to: '/app/journal', link: 'See the journal',
  },
  {
    icon: Radar, tag: 'MEASURE', title: 'Analytics that explain the result',
    body: 'Equity curve, profit factor, drawdown, expectancy and a Trader Score — computed from your synced history, not a highlight reel.',
    to: '/app/analytics', link: 'Explore analytics',
  },
  {
    icon: Bot, tag: 'COACH', title: 'SI on your shoulder',
    body: 'Ask what went wrong, where risk widened and what to fix next. SI reviews every trade and keeps the answer tied to your account.',
    to: '/app/coach', link: 'Meet SI',
  },
  {
    icon: Trophy, tag: 'FUND', title: 'Funded evaluations with rules',
    body: 'Two-step, one-step and dollar-ruled futures programs with a $200K maximum account and scaling shown in the live catalogue. One live seat per size, with terms shown before you start.',
    to: '/app/challenges', link: 'View programs',
  },
  {
    icon: GraduationCap, tag: 'LEARN', title: 'A school run by SI',
    body: 'Academy 2.0: four schools, 17 programmes and 347 lessons, with male and female read-aloud voices in eight languages. Weekly SI-hosted webinar rooms with the schedule and replays in the member area, one final certificate exam per programme and one-to-one tutoring. $150 individual, $199 Pro, $299 family of four or $499 team of ten — one lifetime payment.',
    to: '/academy', link: 'Enter the Academy',
  },
  {
    icon: Wallet, tag: 'CREDITS', title: 'TBC platform credits',
    body: 'Existing off-chain credits can settle entries, signals, Academy access and platform tools from your balance. The proposed TBC token is separate and not issued.',
    to: '/tbc', link: 'Read the TBC record',
  },
  {
    icon: KeyRound, tag: 'BUILD', title: 'API, desks and white-label',
    body: 'Enterprise REST keys, webhooks and white-label licensing for funds and prop desks that need their own front door. Quoted separately from Premium.',
    to: '/contact', link: 'Talk to enterprise sales',
  },
];

const REVIEW_ROWS = [
  ['Context', 'Your synced trades, sessions, notes and risk settings — the record SI actually reads.'],
  ['Decision', 'Timing, position size and execution reviewed against your own baseline, not a generic model portfolio.'],
  ['Next action', 'One concrete adjustment for the next session, with the evidence behind it kept in the record.'],
];

const ACADEMY = [
  ['347', 'lessons across four schools'],
  ['17', 'learning paths, beginner to professional'],
  ['Weekly', 'SI-hosted webinar rooms'],
  ['4', 'schools, one standard'],
  ['$150', 'individual · lifetime access'],
  ['$199', 'Pro · lifetime access'],
  ['$299', 'family of 4 · lifetime access'],
  ['$499', 'team of 10 · lifetime access'],
];

const FUNDED = [
  ['$200K', 'max account · scales to $400K'],
  ['3', 'formats: two-step, one-step, dollar-ruled'],
  ['1', 'live seat per size'],
  ['TBC', 'payouts land in your credit wallet'],
];

const COMPANY_LINKS = [
  ['About TradingBible', '/about'],
  ['Team & priority seats', '/team'],
  ['Funded programs', '/programs'],
  ['Affiliates', '/affiliates'],
  ['Public launch · 25 Dec 2026', '/launch'],
  ['Careers', '/careers'],
  ['Investor relations', '/investors'],
  ['TB issuer record', '/stock/TB'],
  ['TBC documents', '/tbc/documents'],
  ['Contact', '/contact'],
];

const FAQS = [
  ['Is there a free account?', 'Yes. You can create a free TradingBible account to explore the Academy catalogue, community, paper trading and profile. TradingBible Premium is $19.99/month (or $199/year) and unlocks the terminal, journal, analytics, SI coach, reports, signals, alerts, heatmaps, broker sync and risk tools. Every first Premium payment carries a 14-day money-back guarantee.'],
  ['Which brokers and platforms are supported?', 'Live read-only API sync is currently available for Binance, Bybit and OKX. The permission reads balances, positions and fills; TradingBible cannot place orders, move funds or change the account. Additional broker, OAuth and MT5 bridge integrations appear in the product only when their adapter is live and tested. TradingBible Funded evaluations and self-custody wallet tracking for BTC, ETH, USDC and Solana are separate features. Live accounts only; we do not ask for broker passwords.'],
  ['What does the SI Coach actually do?', 'SI reviews every synced trade for quality, risk and discipline, detects recurring mistakes such as widened stops, revenge trading and overtrading, and answers questions grounded in your real history. Ask “What is my biggest mistake?” and it shows the evidence.'],
  ['How does the Academy work?', 'Academy is separate from TradingBible Premium. One $150 lifetime payment unlocks Academy 2.0. Pro ($199) adds the Pro badge and a commercial internal-training licence, a $299 family pass covers up to four learners, and a $499 team pass covers up to ten. Four schools and seventeen programmes — Forex Mastery A–Z, Crypto Mastery A–Z, Order Flow Mastery, Multi-Asset, Derivatives & Futures, Global Macro, Quant & Systematic Trading, Platform Mastery, Funded/Prop Desk, TBC & Digital Assets, Investor & Ownership, Fund & Hedge Fund Management, AI & Trading Technology and the Company/Creator Business — with 347 SI-written lessons. Every lesson can be read aloud by a male or female voice in eight languages, a tutor sits inside each programme, weekly SI-hosted webinar rooms run on a member schedule, and one final certificate exam per programme is the only test.'],
  ['Is enterprise API access included?', 'No. TradingBible Premium includes all core platform features for one trader. REST API licensing, webhooks, white-label technology and desk-level deployment are quoted separately for funds, brokers and enterprises through sales. Every API quote is subject to usage, market-data and licensing review.'],
  ['Is there a community and one-to-one help?', 'Yes. The forum ranks members by real contribution, the public leaderboard shows verified activity without fake P&L, and the SI coach answers questions grounded in your own journal and lessons. Human coaching is not sold as a separate marketplace.'],
  ['How is TBC different from TB?', 'TBC platform credits are an existing off-chain utility credit used inside TradingBible. The proposed TBC token is a separate, unissued network asset. TB is a proposed equity ticker for the securities issuer. Holding TBC credits does not make you a shareholder, and holding TB equity would not make you a TBC holder.'],
  ['Is TradingBible listed on Nasdaq?', 'No. TradingBible is a private, pre-IPO company. TB is a proposed ticker; no listing application, exchange approval, share price, market capitalisation, trading volume or investment offer is represented anywhere on this site.'],
];

function Head({ eyebrow, title, sub, center = false, id }) {
  return (
    <div id={id} className={`scroll-mt-28 ${center ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}`}>
      <Kicker>{eyebrow}</Kicker>
      <h2 className="tb-h2 mt-3 text-balance text-[2rem] leading-[1.02] tracking-[-0.035em] sm:text-[2.8rem]">{title}</h2>
      {sub && <p className={`tb-sub ${center ? 'mx-auto' : ''}`}>{sub}</p>}
    </div>
  );
}

function Nav({ homeTo, isAuthed, platformName }) {
  const { t } = useI18n();
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const brand = String(platformName || 'TradingBible').trim();
  const close = () => setMenuOpen(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLink = 'landing-nav-link rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors';
  const mobileLink = 'landing-menu-link block rounded-xl px-4 py-3 text-sm font-medium transition-colors';

  return (
    <header className={`landing-header fixed inset-x-0 top-[var(--header-h)] z-40 ${scrolled ? 'shadow-xl' : ''}`}>
      <div className="mx-auto flex w-full max-w-[110rem] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6">
        <Link to={homeTo} onClick={close} className="flex min-w-0 shrink-0 items-center gap-2.5">
          <img src={LOGO} alt={`${brand} logo`} className="tb-header-logo h-10 w-10 shrink-0 rounded-xl object-contain sm:h-11 sm:w-11" />
          <BrandName name={brand} className="landing-word truncate text-lg font-extrabold tracking-tight sm:text-2xl" />
        </Link>

        <nav className="landing-nav-pill hidden items-center gap-0.5 rounded-full p-1 xl:flex" aria-label="Main navigation">
          <a href="#platform" className={navLink}>{t('land.features')}</a>
          <Link to="/programs" className={navLink}>Programs</Link>
          <Link to="/affiliates" className={navLink}>Affiliates</Link>
          <Link to="/launch" className={navLink}>Launch</Link>
          <a href="#academy" className={navLink}>Academy</a>
          <a href="#company" className={navLink}>Company</a>
          <Link to="/team" className={navLink}>Team</Link>
          <Link to="/investors" className={navLink}>Investors</Link>
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
          <ThemeSwitcher inline className="landing-control" />
          <LanguageSwitcher className="landing-control" />
          {isAuthed ? (
            <GoldButton to={homeTo} className="hidden px-4 py-2.5 text-sm sm:inline-flex">{t('land.openDash')}</GoldButton>
          ) : (
            <>
              <Link to="/login" className="landing-login hidden rounded-full px-3 py-2 text-sm font-medium transition-colors xl:block">{t('land.login')}</Link>
              <GoldButton to="/pricing" className="hidden px-4 py-2.5 text-sm sm:inline-flex">{t('land.viewPricing')}</GoldButton>
            </>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={t('nav.menu')}
            aria-expanded={menuOpen}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] transition hover:bg-white/5 active:scale-95 xl:hidden"
          >
            <IosIcon icon={menuOpen ? X : Menu} size="sm" tone="theme" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="landing-menu max-h-[calc(100dvh-var(--header-h)-4rem)] overflow-y-auto px-4 pb-5 pt-2 xl:hidden">
          <nav className="flex flex-col gap-0.5" aria-label="Mobile navigation">
            <a href="#platform" onClick={close} className={mobileLink}>{t('land.features')}</a>
            <Link to="/programs" onClick={close} className={mobileLink}>Funded programs</Link>
            <Link to="/affiliates" onClick={close} className={mobileLink}>Affiliates</Link>
            <Link to="/launch" onClick={close} className={`${mobileLink} landing-menu-link--gold`}>Launch · 25 Dec 2026</Link>
            <a href="#si" onClick={close} className={mobileLink}>SI Coach</a>
            <a href="#academy" onClick={close} className={mobileLink}>Academy</a>
            <a href="#funded" onClick={close} className={mobileLink}>Funded evaluations</a>
            <a href="#company" onClick={close} className={mobileLink}>Company</a>
            <Link to="/team" onClick={close} className={mobileLink}>Team & priority seats</Link>
            <Link to="/investors" onClick={close} className={`${mobileLink} landing-menu-link--gold`}>Investor relations <span className="ml-1 font-mono text-[9px] uppercase tracking-wider opacity-60">Pre-IPO</span></Link>
            <Link to="/tbc" onClick={close} className={`${mobileLink} landing-menu-link--gold`}>TBC record</Link>
          </nav>
          <div className="landing-menu__prefs mt-3 grid grid-cols-2 gap-2 border-t border-white/5 pt-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-1.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Theme</span>
              <ThemeSwitcher inline />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-1.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Language</span>
              <LanguageSwitcher />
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/5 pt-3">
            {isAuthed ? (
              <Link to={homeTo} onClick={close} className="col-span-2 rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-4 py-3 text-center text-sm font-bold text-[#0a0a0f]">{t('land.openDash')}</Link>
            ) : (
              <>
                <Link to="/login" onClick={close} className="landing-menu-link rounded-xl border border-[#d4af37]/20 px-4 py-3 text-center text-sm font-semibold">{t('land.login')}</Link>
                <Link to="/pricing" onClick={close} className="rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-4 py-3 text-center text-sm font-bold text-[#0a0a0f]">{t('land.viewPricing')}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function LoopCard() {
  return (
    <Card className="relative overflow-hidden rounded-[1.5rem] p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-6">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#d4af37]">The trading loop</div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#f5f5f7]">One record. One coach. One next step.</h2>
        </div>
        <span className="grid h-8 w-8 place-items-center rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]"><ShieldCheck className="h-4 w-4" /></span>
      </div>
      <div className="mt-5 space-y-2">
        {LOOP.map((step, i) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="group flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition hover:border-[#d4af37]/25">
              <IosIcon icon={Icon} size="sm" seed={step.title} className="mt-0.5" />
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[9px] text-[#d4af37]">0{i + 1}</span>
                  <h3 className="text-sm font-semibold tracking-tight text-[#f5f5f7]">{step.title}</h3>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#8e8e93]">{step.body}</p>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 border-t border-white/[0.06] pt-3 text-[10px] leading-relaxed text-[#8e8e93]">
        Built from real accounts. No demo P&amp;L, no fabricated prices and no synthetic performance.
      </p>
    </Card>
  );
}

export default function LandingPage() {
  const { user, isAuthed } = useAuth();
  const homeTo = homeRouteForUser(isAuthed ? user : null);
  const { theme } = useTheme();
  const { t } = useI18n();
  const isLight = theme === 'light';
  const { settings } = usePlatformSettings();
  const signupsOpen = signupsAllowed(settings);
  const [openFaq, setOpenFaq] = React.useState(0);

  return (
    <div className="landing-page relative min-h-screen overflow-hidden bg-transparent text-[#f5f5f7]">
      <ScrollProgress />
      <Nav homeTo={homeTo} isAuthed={isAuthed} platformName={settings.platformName} />

      <section className="relative overflow-hidden pb-10 pt-[calc(8.5rem+var(--safe-top))] sm:pb-14 sm:pt-[calc(10rem+var(--safe-top))]">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70">
          <SignalField variant="home" />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 grain opacity-30" />
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${isLight ? 'from-white/55 via-white/25 to-white/55' : 'from-[#07070a]/50 via-[#07070a]/20 to-[#07070a]/55'}`} />
        <div aria-hidden className="pointer-events-none absolute -left-40 top-10 h-[32rem] w-[32rem] rounded-full bg-[#d4af37]/10 blur-[130px]" />
        <div aria-hidden className="pointer-events-none absolute -right-40 bottom-0 h-[30rem] w-[30rem] rounded-full bg-[#d4af37]/[0.06] blur-[120px]" />

        <div className="relative mx-auto grid w-full max-w-[110rem] gap-9 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-12">
          <div className="pm-hero__copy">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-wrap items-center gap-2">
              <LaunchPill />
              <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#d4af37] ${isLight ? 'border-[#d4af37]/45 bg-[#d4af37]/10' : 'border-[#d4af37]/30 bg-[#0a0a0f]/70'}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
                Terminal · Journal · Academy · TBC
              </span>
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.06 }} className="mt-6 max-w-3xl text-balance text-[2.55rem] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[3.8rem] lg:text-[4.45rem]">
              Trade with a record.<br /><span className="tb-gold-text">Review with evidence.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.14 }} className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-[#aeaeb2] sm:text-lg">
              TradingBible turns live trades into a record you can defend. Connect your accounts, journal every decision, and let SI show you the pattern behind the result.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22 }} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              {signupsOpen ? (
                <GoldButton to="/pricing" className="justify-center px-7 py-4 text-base shadow-[0_16px_48px_-14px_rgba(212,175,55,0.65)]">{t('land.choosePlan', null, 'Choose your plan')} <ArrowRight className="h-4 w-4" /></GoldButton>
              ) : (
                <span className="inline-flex items-center justify-center rounded-xl border border-[#d4af37]/35 bg-white/[0.03] px-7 py-4 text-base font-semibold text-[#8e8e93]">{t('land.signupsPaused')}</span>
              )}
              <GhostButton to="#platform" className="justify-center border px-7 py-4 text-base text-[#f5f5f7]">See the workstation <ArrowUpRight className="h-4 w-4" /></GhostButton>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.32 }} className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-[#8e8e93]">
              {['Live accounts only', 'No demo P&L', 'Your data stays yours', 'Private company · pre-IPO'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#d4af37]" />{item}</span>
              ))}
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.18 }}>
            <Parallax distance={14}><LoopCard /></Parallax>
          </motion.div>
        </div>

        <div className="relative mx-auto mt-10 grid w-full max-w-[110rem] grid-cols-2 gap-2.5 px-5 sm:mt-12 sm:grid-cols-4 sm:px-8">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 0.05}>
              <div className="pm-stat h-full rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 backdrop-blur-sm sm:p-4">
                <div className="pm-stat__value">
                  {stat.count ? <CountUp value={stat.count} suffix={stat.suffix || ''} /> : stat.value}
                </div>
                <div className="pm-stat__label">{stat.label}</div>
                <div className="pm-stat__note">{stat.note}</div>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="relative mx-auto mt-10 w-full max-w-[110rem] px-0 sm:mt-12">
          <Marquee
            items={['Live accounts only', 'No demo P&L', 'Journal', 'SI Coach', 'Analytics', 'Funded evaluations', 'Academy 2.0', 'TBC credits', 'Public launch · 25 Dec 2026']}
            speed={36}
          />
        </div>
      </section>

      <section className="border-y border-[#d4af37]/10">
        <div className="mx-auto grid w-full max-w-[110rem] gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <Reveal>
            <Head eyebrow="Why TradingBible" title={<>Most platforms show you the market. <span className="tb-gold-text">Few help you review the trader.</span></>} sub="Signals are easy to sell. A record is harder to build — and far more useful. TradingBible is designed around the work that happens after the entry." />
            <Link to="/about" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#d4af37] hover:underline">Read our story <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Reveal>
          <Stagger className="grid gap-2.5 sm:grid-cols-2">
            {REASONS.map(([n, title, body]) => (
              <StaggerItem key={n}>
                <TiltCard className="h-full">
                  <Card className="h-full rounded-xl p-4 sm:p-5">
                    <div className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#d4af37]">{n}</div>
                    <h3 className="mt-2 text-[15px] font-semibold tracking-tight text-[#f5f5f7]">{title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{body}</p>
                  </Card>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[110rem] px-5 py-14 sm:px-8 sm:py-20">
        <Reveal><Head id="platform" eyebrow="The workstation" title={<>Everything you need to run the trade — <span className="tb-gold-text">and the review.</span></>} sub="Eight connected modules. One account. No stitching together a terminal, a spreadsheet, a course and a coach." /></Reveal>
        <Stagger className="mt-8 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {MODULES.map((module) => {
            const Icon = module.icon;
            return (
              <StaggerItem key={module.title}>
                <TiltCard className="h-full">
                  <Card hover className="group flex h-full flex-col rounded-xl p-4 transition duration-200 hover:border-[#d4af37]/30 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <IosIcon icon={Icon} size="md" seed={module.title} />
                      <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#636366]">{module.tag}</span>
                    </div>
                    <h3 className="mt-3 text-[15px] font-semibold tracking-tight text-[#f5f5f7]">{module.title}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#8e8e93]">{module.body}</p>
                    <Link to={module.to} className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d4af37] hover:underline">{module.link} <ArrowUpRight className="h-3 w-3" /></Link>
                  </Card>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      <section id="si" className={`scroll-mt-28 border-y border-[#d4af37]/10 ${isLight ? 'bg-[#e5e5ea]/55' : 'bg-[#0a0a0f]/55'} backdrop-blur-sm`}>
        <div className="mx-auto grid w-full max-w-[110rem] gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <Reveal><Head eyebrow="SI Coach" title={<>A coach that remembers <span className="tb-gold-text">the trade you want to forget.</span></>} sub="SI reads your actual journal. It can see the stop you moved, the size you doubled and the session where discipline slipped. Then it gives you one thing to fix." /></Reveal>
            <div className="mt-6 grid gap-2">
              {['What is my biggest recurring mistake?', 'Which setup actually works for me?', 'Where did I widen risk this week?', 'What should I focus on tomorrow?'].map((q) => (
                <div key={q} className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-[13px] text-[#c7c7cc]">
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />{q}
                </div>
              ))}
            </div>
            <GoldButton to="/pricing" className="mt-6 px-6 py-3.5">Meet your SI coach <ArrowRight className="h-4 w-4" /></GoldButton>
          </div>
          <Reveal delay={0.08}>
          <Card className="relative overflow-hidden rounded-2xl p-5 sm:p-7">
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent" />
            <div className="flex items-center gap-2.5">
              <IosIcon icon={Bot} size="md" tone="purple" />
              <div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#d4af37]">Inside a review</div>
                <h3 className="text-base font-semibold tracking-tight text-[#f5f5f7]">Evidence first. Advice second.</h3>
              </div>
            </div>
            <div className="mt-5 divide-y divide-white/[0.06]">
              {REVIEW_ROWS.map(([label, body], i) => (
                <div key={label} className="grid gap-1 py-3.5 sm:grid-cols-[82px_1fr] sm:gap-3">
                  <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#d4af37]">0{i + 1} · {label}</div>
                  <p className="text-[12px] leading-relaxed text-[#a9a494]">{body}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 rounded-lg border border-[#d4af37]/15 bg-[#d4af37]/[0.06] p-3 text-[11px] leading-relaxed text-[#c7c7cc]">
              SI does not invent a score, a price or a trade. It reasons from the history your account has actually synced.
            </p>
          </Card>
          </Reveal>
        </div>
      </section>

      <section id="academy" className="mx-auto w-full max-w-[110rem] scroll-mt-28 px-5 py-14 sm:px-8 sm:py-20">
        <Head eyebrow="Learn and get funded" title={<>A school and a capital program, <span className="tb-gold-text">both built around execution.</span></>} sub="Education should change what you do on the desk. Funded evaluations should test the same discipline — with the rules visible before you pay." />
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Card className="rounded-2xl p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <IosIcon icon={GraduationCap} size="lg" tone="green" />
              <div><div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8e8e93]"><BrandName name="TradingBible" /> Academy</div><h3 className="text-lg font-semibold tracking-tight text-[#f5f5f7]">From first candle to professional desk.</h3></div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#8e8e93]">Academy 2.0: four schools, 17 programmes and 347 lessons, plus weekly SI-hosted webinar rooms. Learn first — every lesson is written by SI, read it or hear it in a male or female voice, there are no pop quizzes, and each programme ends with one final certificate exam. $150 individual, $199 Pro, $299 for a family of four or $499 for a team of ten — one lifetime payment.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {ACADEMY.map(([value, label]) => (
                <div key={label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3"><div className="font-mono text-xl font-bold text-[#e8c95a]">{value}</div><div className="mt-0.5 text-[10px] leading-snug text-[#8e8e93]">{label}</div></div>
              ))}
            </div>
            <Link to="/academy" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#d4af37] hover:underline">Explore the Academy <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Card>

          <Card id="funded" className="scroll-mt-28 rounded-2xl p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <IosIcon icon={Trophy} size="lg" tone="orange" />
              <div><div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8e8e93]"><BrandName name="TradingBible" /> Funded</div><h3 className="text-lg font-semibold tracking-tight text-[#f5f5f7]">Capital with the rules in writing.</h3></div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#8e8e93]">Two-step, one-step and dollar-ruled futures programs with a $200K maximum account and scaling shown in the live catalogue. One live seat per size, payouts to your TBC credit wallet, and the entry fee refunded when you qualify. Program terms and availability apply.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {FUNDED.map(([value, label]) => (
                <div key={label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3"><div className="font-mono text-xl font-bold text-[#e8c95a]">{value}</div><div className="mt-0.5 text-[10px] leading-snug text-[#8e8e93]">{label}</div></div>
              ))}
            </div>
            <Link to="/app/challenges" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#d4af37] hover:underline">View funded programs <ArrowRight className="h-3.5 w-3.5" /></Link>
          </Card>
        </div>
      </section>

      <section id="company" className={`scroll-mt-28 border-y border-[#d4af37]/10 ${isLight ? 'bg-[#e5e5ea]/55' : 'bg-[#0a0a0f]/55'} backdrop-blur-sm`}>
        <div className="mx-auto w-full max-w-[110rem] px-5 py-14 sm:px-8 sm:py-20">
          <Head eyebrow="The company" title={<>Private by design. <span className="tb-gold-text">Clear about what comes next.</span></>} sub="TradingBible is a private company, not a listed stock. The product, the issuer record and the proposed network asset are separate things — and this page treats them that way." />
          <div className="mt-8 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {COMPANY_LINKS.map(([label, to]) => (
                  <Link key={label} to={to} className="group flex min-h-[44px] items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[12px] font-semibold text-[#c7c7cc] transition hover:border-[#d4af37]/30 hover:text-[#f5f5f7]">
                    {label}<ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
                  </Link>
                ))}
              </div>
              <p className="mt-4 text-[10px] leading-relaxed text-[#8e8e93]">
                TradingBible is owned and operated by TradingBible Holdings. Inc., the Delaware filed name (intended commercial form: TradingBible Holdings, Inc.; a certificate of correction is pending). The company was formed 28 October 2026 (file no. 10821679) and was in good standing on 3 November 2026. The EIN is not yet issued. TB is a proposed ticker, not a reserved or approved listing.
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Card className="rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2"><span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#d4af37]">TB · PROPOSED TICKER</span><span className="rounded-full border border-[#d4af37]/25 px-2 py-0.5 font-mono text-[9px] font-bold text-[#d4af37]">NOT LISTED</span></div>
                <h3 className="mt-3 text-[15px] font-semibold tracking-tight text-[#f5f5f7]">No price. No market cap. No approval.</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">TradingBible is pre-IPO. TB is a proposed Nasdaq ticker. No listing application, exchange approval, share price, trading volume or investment offer is represented.</p>
                <Link to="/stock/TB" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d4af37] hover:underline">Open issuer record <ArrowRight className="h-3 w-3" /></Link>
              </Card>
              <Card className="rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2"><span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#d4af37]">TBC · PROPOSED ASSET</span><span className="rounded-full border border-amber-400/25 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-300">NOT ISSUED</span></div>
                <h3 className="mt-3 text-[15px] font-semibold tracking-tight text-[#f5f5f7]">Separate from TB equity.</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">TBC platform credits are existing off-chain credits. The proposed TBC token is not issued, and token sale, transfer, staking, governance and migration operations remain disabled. Holding TBC does not make you a shareholder.</p>
                <Link to="/tbc/separation" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d4af37] hover:underline">Read separation notice <ArrowRight className="h-3 w-3" /></Link>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#d4af37]/10 bg-[#07070c]/45">
        <div className="mx-auto grid w-full max-w-[110rem] gap-7 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_.9fr] lg:items-center">
          <Reveal>
            <SectionRail index="05" label="Official launch" />
            <h2 className="mt-3 max-w-2xl text-balance text-[2rem] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[3rem]">
              Christmas Day, <span className="tb-gold-text">2026.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8e8e93]">
              The public launch is set for 25 December 2026. The platform, Academy, funded catalog and company record open together. Regulated surfaces stay behind their own approvals — a launch date is not a licence.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <GoldButton to="/launch" className="px-5 py-3">Read the launch record <ArrowRight className="h-4 w-4" /></GoldButton>
              <span className="pm-countdown-compact"><span className="pm-live-dot" /> No fake countdown</span>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <Card className="relative overflow-hidden rounded-2xl border-[#7d9cff]/20 p-5 sm:p-7">
              <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at top right, rgba(125,156,255,0.14), transparent 60%)' }} />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#a8b8ff]">Public launch countdown</div>
                    <h3 className="mt-1 text-lg font-bold text-[#f5f5f7]">25 December 2026 · Christmas Day</h3>
                  </div>
                  <CalendarDays className="h-5 w-5 text-[#a8b8ff]" />
                </div>
                <div className="mt-5"><LaunchCountdown /></div>
                <p className="mt-4 text-[9px] leading-relaxed text-[#6f6a5d]">A company launch target, not a regulatory approval, listing, funding or token issuance.</p>
              </div>
            </Card>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[110rem] px-5 py-14 sm:px-8 sm:py-20">
        <Head center eyebrow="Product principles" title="Built for the record, not the highlight reel." sub="Three working principles. No user result, rating or performance is implied." />
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {[
            { n: '01', title: 'One record', body: 'Chart, journal and review stay connected, so the decision and its outcome live together.' },
            { n: '02', title: 'Honest states', body: 'Simulated and closed-market data are labelled. Empty and error states say what happened instead of hiding it.' },
            { n: '03', title: 'Practice first', body: 'Paper and challenge work stays separate from live records. Funding and profit are never promised.' },
          ].map((item) => (
            <Card key={item.n} hover className="rounded-xl p-5">
              <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#d4af37]">{item.n}</span>
              <h3 className="mt-2 text-base font-bold text-[#f5f5f7]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#c7c7cc]">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="pricing" className={`scroll-mt-28 border-t border-[#d4af37]/10 ${isLight ? 'bg-[#e5e5ea]/55' : 'bg-[#0a0a0f]/55'} backdrop-blur-sm`}>
        <div className="mx-auto w-full max-w-[110rem] px-5 py-14 sm:px-8 sm:py-20">
          <Head center eyebrow="Pricing" title="Start free. Upgrade when the desk is ready." sub="A free account opens the Academy catalogue, community, paper trading and profile. One Premium plan at $19.99/month or $199/year unlocks every core trading feature." />
          <div className="mx-auto mt-8 grid max-w-4xl items-stretch gap-4 md:grid-cols-2">
            {PLANS.map((raw) => {
              const p = translatePlan(t, raw);
              return (
                <Card key={p.id} hover className={`relative flex flex-col rounded-2xl p-5 sm:p-6 ${p.highlight ? 'border-[#d4af37]/50 bg-gradient-to-b from-[#d4af37]/[0.12] via-[#121209] to-[#0f0f14] md:scale-[1.02]' : ''}`}>
                  {p.highlight && <div className="absolute right-4 top-4 rounded-full bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#0a0a0f]">{t('misc.popular')}</div>}
                  <div className="flex items-center gap-2.5">
                    <img src={p.logo} alt="" className="h-10 w-10 rounded-xl object-contain ring-1 ring-[#d4af37]/25" />
                    <div><h3 className="text-base font-bold tracking-tight text-[#f5f5f7]">{p.name}</h3><p className="text-[10px] text-[#8e8e93]">{p.tagline}</p></div>
                  </div>
                  <div className="mt-4 flex items-end gap-1"><span className="font-mono text-3xl font-bold text-[#e8c95a]">{p.price === 0 ? "Free" : `$${p.price}`}</span><span className="mb-1 text-xs text-[#8e8e93]">/{p.period}</span></div>
                  <div className="my-4 h-px bg-gradient-to-r from-[#d4af37]/30 to-transparent" />
                  {p.id === "premium" && <p className="mb-2 text-[10px] font-semibold text-[#34d399]">Annual option · $199/year</p>}
                  <ul className="flex-1 space-y-2 text-xs text-[#aeaeb2]">
                    {p.features.slice(0, 5).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" /><span className="leading-snug">{f}</span></li>)}
                  </ul>
                  <Link to="/pricing" className={`mt-5 flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition active:scale-[0.98] ${p.highlight ? 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f]' : 'border border-[#d4af37]/25 text-[#f5f5f7] hover:border-[#d4af37]/60'}`}>{p.cta} <ArrowRight className="h-3.5 w-3.5" /></Link>
                </Card>
              );
            })}
          </div>
          <p className="mx-auto mt-5 max-w-2xl text-center text-[10px] leading-relaxed text-[#8e8e93]">Every first Premium payment carries a 14-day money-back guarantee. Free accounts do not require a card. TBC platform credits never pay for a plan. Enterprise API, market-data licensing and white-label deployment are quoted separately.</p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[76rem] px-5 py-14 sm:px-8 sm:py-20">
        <Head center eyebrow="Questions" title="The questions worth asking." />
        <div className="mx-auto mt-8 max-w-3xl overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.02]">
          {FAQS.map(([q, a], i) => {
            const isOpen = openFaq === i;
            return (
              <div key={q} className={`${i > 0 ? 'border-t border-white/[0.06]' : ''} ${isOpen ? 'bg-[#d4af37]/[0.04]' : ''}`}>
                <button type="button" onClick={() => setOpenFaq(isOpen ? -1 : i)} aria-expanded={isOpen} className="group flex min-h-[54px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-5">
                  <span className={`text-sm font-medium tracking-tight ${isOpen ? 'text-[#f5f5f7]' : 'text-[#c7c7cc]'}`}>{q}</span>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs transition-transform ${isOpen ? 'rotate-45 border-[#d4af37]/50 text-[#e8c95a]' : 'border-white/10 text-[#8e8e93]'}`}>＋</span>
                </button>
                {isOpen && <p className="px-4 pb-4 text-xs leading-relaxed text-[#aeaeb2] sm:px-5">{a}</p>}
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-center text-xs text-[#8e8e93]"><Link to="/faq" className="font-semibold text-[#d4af37] hover:underline">See all FAQs</Link> · <Link to="/contact" className="font-semibold text-[#d4af37] hover:underline">Talk to support</Link></p>
      </section>

      <section className="mx-auto w-full max-w-[110rem] px-5 pb-16 sm:px-8 sm:pb-24">
        <Card className="relative overflow-hidden rounded-2xl border-[#d4af37]/25 p-6 sm:p-10">
          <div aria-hidden className="pointer-events-none absolute inset-0 tb-art-halo" style={{ background: 'radial-gradient(ellipse at top right, color-mix(in srgb, var(--tb-gold, #d4af37) 16%, transparent), transparent 55%)' }} />
          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#d4af37]">Your next session</div>
              <h2 className="mt-2 max-w-2xl text-balance text-[1.9rem] font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-4xl">The next trade is already teaching you something. <span className="tb-gold-text">Put it on the record.</span></h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8e8e93]">Start with a plan, connect a read-only live account and let the first review show you what to work on next. The connection reads balances, positions and fills; it cannot place orders or move funds.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
              <GoldButton to="/pricing" className="justify-center px-6 py-3.5">Choose your plan <ArrowRight className="h-4 w-4" /></GoldButton>
              <GhostButton to="/contact" className="justify-center border px-6 py-3.5 text-[#f5f5f7]">Talk to support</GhostButton>
            </div>
          </div>
          <p className="relative mt-6 border-t border-white/[0.07] pt-3 text-[9px] leading-relaxed text-[#636366]">
            TradingBible is a private, pre-IPO company. TB is a proposed ticker; no listing, price, market capitalisation, volume or investment offer is represented. TBC platform credits and the proposed TBC token are separate from TB equity. Nothing here is financial advice.
          </p>
        </Card>
      </section>

      <Footer />
    </div>
  );
}
