import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, ChevronRight, Menu, ShieldCheck, X } from 'lucide-react';
import Footer from '@/components/Footer';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { BrandName, TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { useI18n } from '@/lib/i18n';
import { usePlatformSettings } from '@/lib/platformSettings';
import { homeRouteForUser } from '@/lib/homeRoute';
import { Card, GhostButton, GoldButton, Kicker } from '@/components/ui-kit';
import { getBreadcrumbs, getPublicRoute } from '@/lib/publicRoutes';
import '@/styles/landing-page.css';

// Public navigation is a set of hover/focus menus, not a row of one-way
// links. Every group keeps a visible overview link, and every destination
// below is a real public route already published in publicRoutes.js.
const NAV_GROUPS = [
  {
    label: 'Features',
    to: '/features',
    eyebrow: 'Platform',
    blurb: 'The terminal, journal, risk book and broker sync — one connected loop.',
    links: [
      ['Platform overview', '/features', 'What TradingBible is and what is live today.'],
      ['Trading terminal', '/features/trading-overview', 'Charts, order flow, heatmaps and TV in one desk.'],
      ['Trading journal', '/features/trading-journal', 'A record that keeps the thesis beside the fill.'],
      ['Market data', '/features/market-data', 'Five traded markets, feed state and coverage limits.'],
      ['Performance analytics', '/features/performance-analytics', 'Equity, drawdown, expectancy and discipline.'],
      ['Risk management', '/features/risk-management', 'Size, stops, exposure and plan checks.'],
      ['Broker sync', '/features/broker-integrations', 'Read-only balances, positions and fills.'],
      ['Plans & pricing', '/pricing', 'Compare access before checkout.'],
    ],
  },
  {
    label: 'Markets',
    to: '/markets',
    eyebrow: 'Reference',
    blurb: 'Published market context, sources and corrections.',
    links: [
      ['Markets atlas', '/markets', 'Five traded market groups and example instruments.'],
      ['Research notes', '/research', 'Market structure, risk and data standards.'],
      ['Data sources', '/data-sources', 'Delay, status and fallback labels for every feed.'],
      ['Methodology', '/methodology', 'How verified, sourced, estimated and unavailable data is labelled.'],
      ['Changelog', '/changelog', 'Material public corrections, dated and explained.'],
    ],
  },
  {
    label: 'Hedge Funds',
    to: '/hedge-funds',
    eyebrow: 'Institutions',
    blurb: 'A fund-focused desk. The platform is live; the fund is proposed.',
    links: [
      ['Hedge fund desk', '/hedge-funds', 'Terminal, journal, risk book and research for funds.'],
      ['TradingBible Capital', '/fund', 'Proposed fund. No vehicle, AUM or track record.'],
      ['Financial services status', '/financial', 'Licensing readiness and the gates still closed.'],
      ['Fund portal', '/hedge-funds/portal/overview', 'The pre-launch operating workspace.'],
      ['Investor relations', '/investors', 'The public company record and disclosures.'],
    ],
  },
  {
    label: 'Terminal',
    to: '/app/terminal',
    eyebrow: 'Workspace',
    blurb: 'Open the same chart-first terminal members use, read-only for visitors.',
    links: [
      ['Public terminal', '/app/terminal', 'Charts, order flow, footprint, heatmaps, DOM, TV and news.'],
      ['Trading overview', '/features/trading-overview', 'What the desk connects to across the platform.'],
      ['Market data', '/features/market-data', 'Data coverage, feed labels and limits.'],
      ['Launch status', '/launch', 'What is live today and what remains gated.'],
    ],
  },
  {
    label: 'Programs',
    to: '/programs',
    eyebrow: 'Structured paths',
    blurb: 'Programs with written rails — no signal room and no profit claims.',
    links: [
      ['Program overview', '/programs', 'Trading, school, team and fund programmes.'],
      ['Academy', '/academy', '17 paths, 76 courses and 347 lessons.'],
      ['Webinars', '/webinars', 'Working sessions on process and risk.'],
      ['Community', '/community', 'Moderation standards and the public community.'],
      ['Launch plan', '/launch', 'The current launch sequence and gates.'],
    ],
  },
  {
    label: 'Affiliates',
    to: '/affiliates',
    eyebrow: 'Partners',
    blurb: 'Disclosure-first partnerships. A referral link never promises a return.',
    links: [
      ['Affiliate programme', '/affiliates', 'The programme, rules and disclosure standard.'],
      ['Plans & pricing', '/pricing', 'What partners can refer to today.'],
      ['Contact partnerships', '/contact', 'Talk to the team about distribution.'],
    ],
  },
  {
    label: 'Launch',
    to: '/launch',
    eyebrow: 'Status',
    blurb: 'A launch date is not a claim that every product is available.',
    links: [
      ['Launch status', '/launch', 'What is live, what is proposed and what is blocked.'],
      ['Changelog', '/changelog', 'Every material public correction.'],
      ['Methodology', '/methodology', 'How claims are sourced and qualified.'],
      ['About the company', '/about', 'The company record and product scope.'],
    ],
  },
  {
    label: 'Academy',
    to: '/academy',
    eyebrow: 'Education',
    blurb: 'Structured education, not signals or profit claims.',
    links: [
      ['Academy overview', '/academy', 'The full curriculum and learning paths.'],
      ['Research notes', '/research', 'Public notes with sources and review status.'],
      ['Blog', '/blog', 'Essays on journaling, risk and market structure.'],
      ['Guides', '/guides', 'Practical start-to-review workflows.'],
      ['Webinars', '/webinars', 'Recorded and live working sessions.'],
    ],
  },
  {
    label: 'Company',
    to: '/about',
    eyebrow: 'Company',
    blurb: 'TradingBible Holdings. Inc. — a private, pre-IPO Delaware company.',
    links: [
      ['About', '/about', 'The company record, scope and disclosures.'],
      ['Team', '/team', 'Documented roles and open hiring priorities.'],
      ['Careers', '/careers', 'Open roles and how we hire.'],
      ['Contact', '/contact', 'Product, billing, security and legal enquiries.'],
      ['Security', '/security', 'Security model, access controls and disclosure.'],
      ['Legal & privacy', '/privacy', 'Terms, privacy, cookies, risk and refunds.'],
    ],
  },
  {
    label: 'Team',
    to: '/team',
    eyebrow: 'People',
    blurb: 'Only documented roles are named. Open seats are priorities, not appointments.',
    links: [
      ['Team record', '/team', 'The current people and functions.'],
      ['About the company', '/about', 'Formation, governance and scope.'],
      ['Careers', '/careers', 'The roles we are hiring for.'],
      ['Contact', '/contact', 'Reach the team directly.'],
    ],
  },
  {
    label: 'Investors',
    to: '/investors',
    eyebrow: 'Public record',
    blurb: 'Private and pre-IPO. No public securities offering is open.',
    links: [
      ['Investor relations', '/investors', 'The public company record.'],
      ['Financials', '/investors/financials', 'Published status and unavailable items.'],
      ['Governance', '/investors/governance', 'Board roles, policies and open seats.'],
      ['IPO readiness', '/investors/ipo', 'TB is a proposed ticker, not a listed security.'],
      ['Documents', '/investors/documents', 'The public document index.'],
      ['Contact IR', '/investors/contact', 'Investor relations and public-record questions.'],
    ],
  },
  {
    label: 'TBC',
    to: '/tbc',
    eyebrow: 'Proposed token',
    blurb: 'TBC is proposed. No sale, listing, approval or live token exists.',
    links: [
      ['TBC overview', '/tbc', 'The proposal and its current status.'],
      ['Whitepaper', '/tbc/whitepaper', 'The proposed design, published as a proposal.'],
      ['Roadmap', '/tbc/roadmap', 'The gates that remain open.'],
      ['Tokenomics', '/tbc/tokenomics', 'Proposed supply and allocation.'],
      ['Risks', '/tbc/risks', 'Regulatory, market, custody and execution risk.'],
      ['Purchases', '/tbc/purchases', 'Not live. No payment or claim is open.'],
    ],
  },
];

const PUBLIC_HEAD_META = [
  'Private company',
  'Pre-IPO',
  'No public offering',
  'Fundraising status · none open',
  'Launch · 25 December 2026',
];

function PublicNav({ homeTo, isAuthed }) {
  const { t } = useI18n();
  const { settings } = usePlatformSettings();
  const { pathname } = useLocation();
  const [open, setOpen] = React.useState(false);
  const [openMenu, setOpenMenu] = React.useState(null);
  const [mobileGroup, setMobileGroup] = React.useState(null);
  const closeTimer = React.useRef(null);
  const brand = String(settings.platformName || 'TradingBible').trim();
  const close = () => { setOpen(false); setMobileGroup(null); };
  const mobileLink = 'landing-menu-link block rounded-xl px-4 py-3 text-sm font-medium transition-colors';

  React.useEffect(() => {
    setOpenMenu(null);
    setOpen(false);
    setMobileGroup(null);
  }, [pathname]);

  React.useEffect(() => () => clearTimeout(closeTimer.current), []);

  const showMenu = (label) => {
    clearTimeout(closeTimer.current);
    setOpenMenu(label);
  };
  const hideMenu = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenMenu(null), 140);
  };

  return (
    <header className="landing-header fixed inset-x-0 top-[var(--header-h)] z-40">
      <div className="mx-auto flex w-full max-w-[110rem] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6">
        <Link to={homeTo} onClick={close} className="flex min-w-0 shrink-0 items-center gap-2.5" aria-label={`${brand} home`}>
          <img src={TRADINGBIBLE_LOGO} alt="" className="tb-header-logo h-10 w-10 shrink-0 rounded-xl object-contain sm:h-11 sm:w-11" />
          <BrandName name={brand} className="landing-word truncate text-lg font-extrabold tracking-tight sm:text-2xl" />
        </Link>

        <nav className="landing-nav-pill hidden items-center gap-0.5 rounded-full p-1 xl:flex" aria-label="Public navigation">
          {NAV_GROUPS.map((group, index) => {
            const openThis = openMenu === group.label;
            const alignRight = index >= NAV_GROUPS.length - 4;
            return (
              <div
                key={group.label}
                className="landing-nav-group"
                onMouseEnter={() => showMenu(group.label)}
                onMouseLeave={hideMenu}
              >
                <button
                  type="button"
                  className={`landing-nav-link landing-nav-trigger rounded-full px-2.5 py-2 text-[11px] font-semibold transition-colors 2xl:px-3 2xl:text-[12px] ${openThis ? 'is-open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={openThis}
                  aria-controls={`public-nav-${index}`}
                  onClick={() => setOpenMenu((current) => (current === group.label ? null : group.label))}
                  onFocus={() => showMenu(group.label)}
                >
                  {group.label}
                  <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${openThis ? 'rotate-180' : ''}`} aria-hidden />
                </button>
                {openThis && (
                  <div
                    id={`public-nav-${index}`}
                    className={`landing-mega ${alignRight ? 'right-0' : 'left-0'}`}
                    onMouseEnter={() => showMenu(group.label)}
                    onMouseLeave={hideMenu}
                  >
                    <div className="landing-mega__head">
                      <div>
                        <span className="landing-mega__eyebrow">{group.eyebrow}</span>
                        <Link to={group.to} className="landing-mega__title" onClick={() => setOpenMenu(null)}>
                          {group.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                        <p>{group.blurb}</p>
                      </div>
                      <Link to="/app/terminal" className="landing-mega__terminal" onClick={() => setOpenMenu(null)}>
                        Open terminal <ArrowRight className="h-3 w-3" aria-hidden />
                      </Link>
                    </div>
                    <div className={`landing-mega__grid ${group.links.length <= 4 ? 'is-compact' : ''}`}>
                      {group.links.map(([label, to, desc]) => (
                        <Link key={`${group.label}-${to}-${label}`} to={to} className="landing-mega__link" onClick={() => setOpenMenu(null)}>
                          <span>
                            <b>{label}</b>
                            <small>{desc}</small>
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
          <ThemeSwitcher inline className="landing-control" />
          <LanguageSwitcher className="landing-control" />
          {isAuthed ? (
            <GoldButton to={homeTo} className="hidden px-4 py-2.5 text-sm sm:inline-flex">{t('land.openDash')}</GoldButton>
          ) : (
            <GoldButton to="/pricing" className="hidden px-4 py-2.5 text-sm sm:inline-flex">{t('land.viewPricing')}</GoldButton>
          )}
          <button type="button" onClick={() => setOpen((o) => !o)} aria-label={t('nav.menu')} aria-expanded={open}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] transition hover:bg-white/5 active:scale-95 xl:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="landing-menu max-h-[calc(100dvh-var(--header-h)-4rem)] overflow-y-auto px-4 pb-5 pt-2 xl:hidden">
          <nav className="flex flex-col gap-0.5" aria-label="Public mobile navigation">
            {NAV_GROUPS.map((group, index) => {
              const openThis = mobileGroup === group.label;
              return (
                <div key={group.label} className="landing-mobile-group">
                  <button
                    type="button"
                    onClick={() => setMobileGroup(openThis ? null : group.label)}
                    aria-expanded={openThis}
                    aria-controls={`public-mobile-nav-${index}`}
                    className={`landing-menu-link flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-colors ${openThis ? 'is-open' : ''}`}
                  >
                    <span>{group.label}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openThis ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  {openThis && (
                    <div id={`public-mobile-nav-${index}`} className="landing-mobile-sub">
                      <Link to={group.to} onClick={close} className="landing-mobile-sub__overview">
                        {group.eyebrow} overview <ArrowRight className="h-3 w-3" aria-hidden />
                      </Link>
                      {group.links.map(([label, to, desc]) => (
                        <Link key={`${group.label}-${to}-${label}`} to={to} onClick={close} className="landing-mobile-sub__link">
                          <span>{label}</span>
                          <small>{desc}</small>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <Link to="/contact" onClick={close} className={mobileLink}>Contact</Link>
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

export default function PublicSiteShell({ children, className = '' }) {
  const { user, isAuthed } = useAuth();
  const homeTo = homeRouteForUser(isAuthed ? user : null);
  return (
    <div className={`public-site-shell relative min-h-screen overflow-x-clip bg-transparent text-[#f5f5f7] ${className}`}>
      <PublicNav homeTo={homeTo} isAuthed={isAuthed} />
      {children}
      <Footer />
    </div>
  );
}

export function PublicBreadcrumbs() {
  const { pathname } = useLocation();
  const route = getPublicRoute(pathname);
  const crumbs = getBreadcrumbs(route);
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">
      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1;
        return (
          <React.Fragment key={crumb.path}>
            {index > 0 && <ChevronRight className="h-2.5 w-2.5 text-[#636366]" aria-hidden />}
            {isLast ? (
              <span aria-current="page" className="text-[#d4af37]">{crumb.label}</span>
            ) : (
              <Link to={crumb.path} className="transition hover:text-[#f5f5f7]">{crumb.label}</Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function PublicPageHead({ eyebrow, title, description, meta = [], actions, children }) {
  // Pass meta={null} for a page that carries its own status strip and does not
  // need the shared scrolling rail. Other pages keep the default rail.
  const railItems = meta === null ? [] : (Array.isArray(meta) && meta.length ? meta : PUBLIC_HEAD_META);
  return (
    <section className="public-page-head relative overflow-hidden border-b border-[#d4af37]/10">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.025] to-transparent" />
      <div className="relative mx-auto w-full max-w-[110rem] px-5 pb-8 pt-[calc(7.5rem+var(--safe-top))] sm:px-8 sm:pb-10 sm:pt-[calc(8.5rem+var(--safe-top))]">
        <div className="public-page-head__copy max-w-4xl">
          <PublicBreadcrumbs />
          {eyebrow && <Kicker>{eyebrow}</Kicker>}
          <h1 className="mt-3 text-balance text-[2.15rem] font-extrabold leading-[0.99] tracking-[-0.045em] sm:text-[3.4rem]">{title}</h1>
          {description && <p className="mt-4 max-w-3xl text-pretty text-sm leading-relaxed text-[#aeaeb2] sm:text-base">{description}</p>}
          {railItems.length > 0 && (
            <div className="public-page-head__rail mt-5 flex flex-wrap gap-1.5" role="list" aria-label="Company and fundraising status">
              {railItems.map((item) => (
                <span key={item} role="listitem" className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/[0.06] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-text-2)]">
                  {item}
                </span>
              ))}
            </div>
          )}
          {actions && <div className="at-scope mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">{actions}</div>}
          {children}
        </div>
      </div>
    </section>
  );
}

export function PublicSection({ id, eyebrow, title, sub, children, className = '' }) {
  return (
    <section id={id} className={`mx-auto w-full max-w-[110rem] scroll-mt-28 px-5 py-12 sm:px-8 sm:py-16 ${className}`}>
      {(eyebrow || title || sub) && (
        <div className="mb-7 max-w-3xl">
          {eyebrow && <Kicker>{eyebrow}</Kicker>}
          {title && <h2 className="tb-h2 mt-2 text-balance text-[1.7rem] leading-[1.04] tracking-[-0.035em] sm:text-[2.35rem]">{title}</h2>}
          {sub && <p className="tb-sub mt-2">{sub}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function PublicNotice({ children, tone = 'gold' }) {
  const tones = {
    gold: 'border-[#d4af37]/25 bg-[#d4af37]/[0.06] text-[#c7c7cc]',
    amber: 'border-amber-400/25 bg-amber-400/[0.06] text-[#c7c7cc]',
  };
  return (
    <div className={`flex gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${tones[tone] || tones.gold}`}>
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af37]" />
      <div>{children}</div>
    </div>
  );
}

export function PublicCheckList({ items, columns = 2 }) {
  return (
    <ul className={`grid gap-2 ${columns === 1 ? '' : 'sm:grid-cols-2'}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-2 rounded-lg border border-[#d4af37]/10 bg-[#d4af37]/5 px-3.5 py-2.5 text-xs leading-relaxed text-[#aeaeb2]">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" />{item}
        </li>
      ))}
    </ul>
  );
}

export function PublicCTA({ eyebrow = 'Start here', title, body, primaryTo = '/pricing', primaryHref, primary = 'Choose your plan', secondaryTo = '/contact', secondary = 'Talk to support' }) {
  return (
    <section className="mx-auto w-full max-w-[110rem] px-5 pb-16 sm:px-8 sm:pb-24">
      <Card hover className="relative overflow-hidden rounded-2xl border-[#d4af37]/25 p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 tb-art-halo" style={{ background: 'radial-gradient(ellipse at top right, color-mix(in srgb, var(--tb-gold, #d4af37) 16%, transparent), transparent 55%)' }} />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#d4af37]">{eyebrow}</div>
            <h2 className="mt-2 max-w-2xl text-balance text-[1.8rem] font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-4xl">{title}</h2>
            {body && <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8e8e93]">{body}</p>}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
            {primaryHref ? (
              <GoldButton href={primaryHref} className="justify-center px-6 py-3.5">{primary} <ArrowRight className="h-4 w-4" /></GoldButton>
            ) : (
              <GoldButton to={primaryTo} className="justify-center px-6 py-3.5">{primary} <ArrowRight className="h-4 w-4" /></GoldButton>
            )}
            {secondaryTo && <GhostButton to={secondaryTo} className="justify-center border px-6 py-3.5 text-[#f5f5f7]">{secondary}</GhostButton>}
          </div>
        </div>
      </Card>
    </section>
  );
}
