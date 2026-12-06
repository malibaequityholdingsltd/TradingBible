import React, { Suspense, lazy } from 'react';
import { Route, Routes, BrowserRouter as Router, Navigate, useLocation, useParams } from 'react-router-dom';
import RouteMeta from '@/components/RouteMeta';
import StructuredData from '@/components/StructuredData';
import { Lock } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { ThemeProvider } from '@/hooks/useTheme';
import { I18nProvider } from '@/lib/i18n';
import { homeRouteForUser } from '@/lib/homeRoute';
import { hasFundAccess, meetsPlan, isStaffUser } from '@/lib/entitlements';
import { isAdminPreview } from '@/lib/adminPreview';
import { usePlatformSettings } from '@/lib/platformSettings';
import { TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { NotificationsProvider } from '@/hooks/useNotifications';
import ScrollToTop from './components/ScrollToTop';
import GlobalTicker from './components/GlobalTicker';
import AlertMonitor from './components/AlertMonitor';
import AmbientDepth from './components/AmbientDepth';
import PwaStatus from './components/PwaStatus';
import ErrorBoundary from './components/ErrorBoundary';
import { AppChromeShell } from './components/AppLayout';
import { AdminChromeShell } from './components/AdminLayout';
import { InvestorChromeShell } from './components/InvestorShell';
import { AdProvider } from './lib/ads/components.jsx';
import pb from './lib/pocketbaseClient';
// Heavy persistent widgets load after first paint — they mount once and
// survive navigation, but must never bloat the initial bundle.
const LiveChatWidget = lazy(() => import('./components/LiveChatWidget'));
const AdminCompanyWidget = lazy(() => import('./components/AdminCompanyWidget'));
const TvWidget = lazy(() => import('./components/TvWidget'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const PublicTerminalPage = lazy(() => import('./pages/PublicTerminalPage'));
import { LoginPage, SignupPage, ResetPage, OnboardingPage } from './pages/AuthFlow';

// Lazy-load heavy authenticated + secondary pages so the initial bundle stays
// small and each surface is fetched on demand.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const FreeWelcomePage = lazy(() => import('./pages/FreeWelcomePage'));
const JournalPage = lazy(() => import('./pages/JournalPage'));
const CoachPage = lazy(() => import('./pages/CoachPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const HeatmapsPage = lazy(() => import('./pages/HeatmapsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const RiskToolsPage = lazy(() => import('./pages/RiskToolsPage'));
const CommunityPage = lazy(() => import('./pages/CommunityPage'));
const AcademyPage = lazy(() => import('./pages/AcademyPage'));
const SecurityPage = lazy(() => import('./pages/SecurityPage'));
const SecurityInfoPage = lazy(() => import('./pages/SecurityInfoPage'));
const ApiDocsPage = lazy(() => import('./pages/ApiDocsPage'));

const BrandingPage = lazy(() => import('./pages/BrandingPage'));
const BillingPage = lazy(() => import('./pages/BillingPage'));
const WalletPage = lazy(() => import('./pages/WalletPage'));
const OrderFlowPage = lazy(() => import('./pages/OrderFlowPage'));
const WatchlistsPage = lazy(() => import('./pages/WatchlistsPage'));
const TerminalPremiumPage = lazy(() => import('./pages/TerminalPremiumPage'));
const AlertsPage = lazy(() => import('./pages/AlertsPage'));
const SignalsPage = lazy(() => import('./pages/SignalsPage'));
const EconomicCalendarPage = lazy(() => import('./pages/EconomicCalendarPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const TeamPage = lazy(() => import('./pages/TeamPage'));
const ProgramsPublicPage = lazy(() => import('./pages/ProgramsPublicPage'));
const AffiliatesPublicPage = lazy(() => import('./pages/AffiliatesPublicPage'));
const LaunchPublicPage = lazy(() => import('./pages/LaunchPublicPage'));
const FundPage = lazy(() => import('./pages/FundPage'));
const FinancialServicesPage = lazy(() => import('./pages/FinancialServicesPage'));
const HedgeFundsPage = lazy(() => import('./pages/HedgeFundsPage'));
const MethodologyPage = lazy(() => import('./pages/MethodologyPage'));
const MarketsPage = lazy(() => import('./pages/MarketsPage'));
const MarketScreenerPage = lazy(() => import('./pages/market-lab/MarketScreenerPage'));
const MarketHeatmapsPage = lazy(() => import('./pages/market-lab/MarketHeatmapsPage'));
const MarketCalendarsPage = lazy(() => import('./pages/market-lab/MarketCalendarsPage'));
const MarketNewsFlowPage = lazy(() => import('./pages/market-lab/MarketNewsFlowPage'));
const MarketPortfoliosPage = lazy(() => import('./pages/market-lab/MarketPortfoliosPage'));
const MarketYieldCurvesPage = lazy(() => import('./pages/market-lab/MarketYieldCurvesPage'));
const MarketOptionsPage = lazy(() => import('./pages/market-lab/MarketOptionsPage'));
const MarketMacroMapPage = lazy(() => import('./pages/market-lab/MarketMacroMapPage'));
const PineLabPage = lazy(() => import('./pages/market-lab/PineLabPage'));
const McpServerPage = lazy(() => import('./pages/market-lab/McpServerPage'));
const ResearchHubPage = lazy(() => import('./pages/ResearchPage').then((m) => ({ default: m.ResearchHubPage })));
const ResearchDetailPage = lazy(() => import('./pages/ResearchPage').then((m) => ({ default: m.ResearchDetailPage })));
const DataSourcesPage = lazy(() => import('./pages/DataSourcesPage'));
const ChangelogPage = lazy(() => import('./pages/ChangelogPage'));
const HedgeFundPortalPage = lazy(() => import('./pages/HedgeFundPortalPage'));
const FundAccessGate = lazy(() => import('./components/FundAccessGate'));
const FundraisingStatusPage = lazy(() => import('./pages/FundraisingStatusPage'));
const PublicFeaturesPage = lazy(() => import('./pages/PublicFeaturePages').then((m) => ({ default: m.FeatureHubPage })));
const PublicFeatureDetailPage = lazy(() => import('./pages/PublicFeaturePages').then((m) => ({ default: m.PublicFeaturePage })));
const CommunityPublicPage = lazy(() => import('./pages/PublicFeaturePages').then((m) => ({ default: m.CommunityPublicPage })));
const TvPage = lazy(() => import('./pages/TvPage'));
const BrokersPage = lazy(() => import('./pages/ExtraPages').then((m) => ({ default: m.BrokersPage })));
const SuspendedPage = lazy(() => import('./pages/SuspendedPage'));
const AffiliatePage = lazy(() => import('./pages/AffiliatePage'));
const AdminDashboard = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminDashboard })));
const AdminUsers = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminUsers })));
const AdminAnalytics = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminAnalytics })));
const AdminBilling = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminBilling })));
const AdminContent = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminContent })));
const AdminReports = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminReports })));
const AdminSettings = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminSettings })));
const AdminIntegrations = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminIntegrations })));
const AdminApiKeys = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminApiKeys })));
const AdminPlugins = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminPlugins })));
const AdminJobs = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminJobs })));
const AdminEmployees = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminEmployees })));
const AdminWallet = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminWallet })));
const AdminCompany = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminCompany })));
const AdminTvAds = lazy(() => import('./pages/AdminPortal').then((m) => ({ default: m.AdminTvAds })));
const AdminAirdrops = lazy(() => import('./pages/AdminAirdrops'));
const AdminProductSurfacesPage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminProductSurfacesPage })));
const AdminAcademyPage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminAcademyPage })));
const AdminChallengesPage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminChallengesPage })));
const AdminSignalsPage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminSignalsPage })));
const AdminCommunityPage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminCommunityPage })));
const AdminAffiliatesPage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminAffiliatesPage })));
const AdminPublicSitePage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminPublicSitePage })));
const AdminCompliancePage = lazy(() => import('./pages/AdminOperationsPages').then((m) => ({ default: m.AdminCompliancePage })));
const StaffPortal = lazy(() => import('./pages/StaffPortal'));
const PricingPage = lazy(() => import('./pages/ExtraPages').then((m) => ({ default: m.PricingPage })));
const UserApiKeysPage = lazy(() => import('./pages/UserApiKeysPage'));
const GuidesPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.GuidesPage })));
const WebinarsPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.WebinarsPage })));
const AcademyInfoPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.AcademyInfoPage })));
const BlogPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.BlogPage })));
const CareersPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.CareersPage })));
const ContactPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.ContactPage })));
const StudentDashboardPage = lazy(() => import('./pages/StudentDashboardPage').then((m) => ({ default: () => <m.StudentGuard><m.default /></m.StudentGuard> })));
const TermsPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.TermsPage })));
const PolicyPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.PolicyPage })));
const CookiesPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.CookiesPage })));
const RiskPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.RiskPage })));
const RefundPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.RefundPage })));
const FaqPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.FaqPage })));
const AdsDemoPage = lazy(() => import('./pages/AdsDemoPage'));
const ProGuidePage = lazy(() => import('./pages/ProGuidePage'));
const TbcPublicPage = lazy(() => import('./pages/TbcPublicPage'));
const TbcChainPage = lazy(() => import('./pages/TbcChainPage'));
const StockTbPage = lazy(() => import('./pages/StockTbPage'));
const TbStockDocumentsPage = lazy(() => import('./pages/TbStockDocumentsPage'));
const InvestorRelationsPage = lazy(() => import('./pages/InvestorRelationsPage'));
const ShareholderPortalPage = lazy(() => import('./pages/ShareholderPortalPage'));
const AppInvestorAccessPage = lazy(() => import('./pages/InvestorAccessPage'));
const AdminInvestorRelationsPage = lazy(() => import('./pages/AdminInvestorRelationsPage'));
const AdminEquityPage = lazy(() => import('./pages/AdminEquityPage'));
const AdminTbcPage = lazy(() => import('./pages/AdminTbcPage'));
const AdminTbcDocumentsPage = lazy(() => import('./pages/AdminTbcDocumentsPage'));
const AdminTbStockDocumentsPage = lazy(() => import('./pages/AdminTbStockDocumentsPage'));
const AdminFundraisingDocumentsPage = lazy(() => import('./pages/AdminFundraisingDocumentsPage'));
const AdminCommunicationsPage = lazy(() => import('./pages/AdminCommunicationsPage'));
const AdminInvestorLettersPage = lazy(() => import('./pages/AdminInvestorLettersPage'));
const AdminWorkforceCompliancePage = lazy(() => import('./pages/AdminWorkforceCompliancePage'));
const AdminSecurityProgrammePage = lazy(() => import('./pages/AdminSecurityProgrammePage'));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage'));
const BacktestPage = lazy(() => import('./pages/BacktestPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const PaperPage = lazy(() => import('./pages/PaperPage'));
const StaffBioPage = lazy(() => import('./pages/StaffBioPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const StaffIdCardsPage = lazy(() => import('./pages/StaffIdCardsPage'));

// Legacy routes merged into Terminal Pro (?symbol= is preserved).
function PageFallback() {
    return (
        <div className="grid min-h-screen place-items-center bg-transparent text-sm text-[#8e8e93]">
            <div className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#d4af37]/40 border-t-[#d4af37]" />
                Loading…
            </div>
        </div>
    );
}

function isSubscriber(user) {
    if (!user) return false;
    if (user.role === 'admin') return true;
    // Hired staff work here — they pass the subscriber floor without buying
    // a plan. Tier gates (elite/professional) still apply via meetsPlan.
    if (isStaffUser(user)) return true;
    return ['pro', 'premium', 'elite', 'professional', 'teams'].includes((user.plan || '').toLowerCase());
}

function LoginRedirect() {
    const { pathname, search } = useLocation();
    const next = `${pathname}${search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
}

function SubscriberProtected({ children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    if (user?.role === 'admin' && !isAdminPreview()) return <Navigate to="/admin" replace />;
    if (!isSubscriber(user)) return <Navigate to="/app/welcome" replace />;
    return children;
}

// Tier gate: requires a paid plan AT or ABOVE the given tier
// ('pro' | 'elite' | 'professional'). Below-tier users land on pricing to
// upgrade. Admins always pass. The `gate` prop names a key in the admin-
// editable planGates settings map, so plan requirements can change with no
// code deploy — the `plan` prop is the fallback default.
function PlanProtected({ plan, gate, children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    const { planGates } = usePlatformSettings();
    const effective = (gate && planGates?.[gate]) || plan;
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    if (user?.role === 'admin' && !isAdminPreview()) return <Navigate to="/admin" replace />;
    if (!isSubscriber(user)) return <Navigate to="/app/welcome" replace />;
    if (!meetsPlan(user, effective)) return <Navigate to="/pricing" replace />;
    return children;
}

function Protected({ children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    // Admins live in their own portal, unless they entered "View app" preview.
    if (user?.role === 'admin' && !isAdminPreview()) return <Navigate to="/admin" replace />;
    return children;
}

// The fund workspace is restricted to admins, hired staff and accounts
// explicitly approved in Supabase Auth app_metadata. A plan alone is not
// enough, and admins are not bounced to the admin console.
function FundProtected({ children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    if (!hasFundAccess(user)) return <FundAccessGate />;
    return children;
}

function AdminProtected({ children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    // Subscribers cannot access the admin portal.
    if (user?.role !== 'admin') return <Navigate to="/app" replace />;
    return children;
}

function StaffProtected({ children }) {
  const { isAuthed, isAuthReady, user } = useAuth();
  if (!isAuthReady) return <PageFallback />;
  if (!isAuthed) return <LoginRedirect />;
  // Hired staff are flagged by the admin hire endpoint. A member's
  // accountType may be "trader", so it is never proof of staff access.
  if (user?.role !== 'admin' && !isStaffUser(user)) return <Navigate to="/app" replace />;
  return children;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAFF_PORTAL_TOOL_IDS = new Set([
  'dashboard', 'terminal', 'journal', 'analytics', 'risk', 'signals',
  'courses', 'webinars', 'students', 'settings',
]);

function staffPortalToolId(id) {
  return STAFF_PORTAL_TOOL_IDS.has(String(id || '').toLowerCase());
}

function decodePathSegment(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

function isPublicStaffProfilePath(pathname) {
  const match = String(pathname || '').match(/^\/staff\/([^/]+)\/?$/);
  if (!match) return false;
  const id = decodePathSegment(match[1]);
  return UUID_RE.test(id) || !staffPortalToolId(id);
}

// `/staff/:id` is the public QR profile, but the staff portal also lives under
// `/staff/*` (terminal, journal, analytics…). UUIDs and human-readable name
// slugs open the public profile; the portal's fixed tool ids keep working.
function StaffProfileGate() {
  const { id } = useParams();
  if (UUID_RE.test(id || '') || !staffPortalToolId(id)) return <StaffBioPage />;
  return <StaffProtected><StaffPortal /></StaffProtected>;
}

// Premium plan required before entering the trading terminal and desk tools.
// Free accounts land on the welcome hub, with billing/profile always open.
function PaidProtected({ children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    if (user?.role === 'admin' && !isAdminPreview()) return <Navigate to="/admin" replace />;
    if (!isSubscriber(user)) return <Navigate to="/app/welcome" replace />;
    return children;
}

// One canonical terminal address for everyone. Guests get the read-only
// public terminal; signed-in members get the full desk at the same URL.
// Legacy /app/terminal-pro and /terminal links redirect here with their query
// string intact so shared chart links keep working.
function TerminalEntry() {
    const { isAuthed, isAuthReady } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <PublicTerminalPage />;
    return <PaidProtected><TerminalPremiumPage /></PaidProtected>;
}

function TerminalRedirect() {
    const { search } = useLocation();
    return <Navigate to={`/app/terminal${search}`} replace />;
}

// Platform admins can switch features off from the Admin Portal. FeatureGate
// blocks the page and shows a friendly notice when one is disabled.

// Pay-once, access forever: allows access if user is a subscriber OR has ever paid (hasEverPaid flag).
// This is for features that should be permanently unlocked after first successful payment.
function EverPaidProtected({ children }) {
    const { isAuthed, isAuthReady, user } = useAuth();
    if (!isAuthReady) return <PageFallback />;
    if (!isAuthed) return <LoginRedirect />;
    if (user?.role === 'admin' && !isAdminPreview()) return <Navigate to="/admin" replace />;
    // Allow if subscriber OR has ever made a successful payment (hasEverPaid flag)
    if (!isSubscriber(user) && !user?.hasEverPaid) return <Navigate to="/app/welcome" replace />;
    return children;
}
function FeatureGate({ feature, children }) {
    const { features, loaded } = usePlatformSettings();
    const { user } = useAuth();
    const isDev = import.meta.env.DEV;
    const enabled = !loaded || features[feature] !== false || user?.role === 'admin' || isDev;
    if (enabled) return children;
    return (
        <div className="grid min-h-[60vh] place-items-center px-6">
            <div className="glass w-full max-w-md rounded-2xl p-8 text-center">
                <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/25 text-[#d4af37]">
                    <Lock className="h-5 w-5" />
                </div>
                <h2 className="mb-2 text-lg font-semibold text-[#f5f5f7]">This feature is currently unavailable</h2>
                <p className="text-sm leading-relaxed text-[#8e8e93]">
                    The platform admin has temporarily disabled it. Please check back soon or contact support if you believe this is an error.
                </p>
            </div>
        </div>
    );
}

// Global maintenance mode: non-admins see a clean holding screen instead of
// the whole app when the platform admin toggles maintenance on.
function MaintenanceGate({ children }) {
    const { settings, loaded } = usePlatformSettings();
    const { user } = useAuth();
    if (loaded && settings.maintenance && user?.role !== 'admin') {
        return (
            <div className="grid min-h-screen place-items-center px-6">
                <div className="glass w-full max-w-md rounded-2xl p-8 text-center">
                    <img src={TRADINGBIBLE_LOGO} alt={`${settings.platformName} logo`} className="mx-auto mb-5 h-14 w-14 rounded-xl object-contain gold-glow" />
                    <h1 className="mb-2 text-xl font-bold text-[#f5f5f7]">We&apos;ll be right back</h1>
                    <p className="text-sm leading-relaxed text-[#8e8e93]">
                        {settings.platformName} is undergoing scheduled maintenance. Please check back shortly.
                    </p>
                    {settings.supportEmail && (
                        <a href={`mailto:${settings.supportEmail}`} className="mt-5 inline-block text-sm font-semibold text-[#d4af37] hover:underline">
                            {settings.supportEmail}
                        </a>
                    )}
                </div>
            </div>
        );
    }
    return children;
}

function AppChrome() {
    const { pathname, search } = useLocation();
    const embedded = new URLSearchParams(search).get('embed') === '1';
    const isPublicStaffProfile = isPublicStaffProfilePath(pathname);
    const hideTicker = embedded || pathname.startsWith('/hedge-funds/portal') || ['/login', '/signup', '/reset', '/onboarding'].includes(pathname) || isPublicStaffProfile;
    // SI coach + TV widgets live here (above the per-route error boundary)
    // so they mount ONCE and survive page navigation without reloading
    // videos, chats, drag positions or panel state. App routes only —
    // public pages and auth flows stay clean. Both bubbles show on every
    // plan; the SI panel itself upsells below Elite, and per-channel TV
    // locks live inside the guide. Each widget gets its own error boundary
    // so a widget crash can never blank the whole app again.
    const { features } = usePlatformSettings();
    const inApp = pathname.startsWith('/app') || pathname.startsWith('/student') || pathname === '/tv';

    return (
        <>
            <AmbientDepth />
            {!hideTicker && <GlobalTicker />}
            <AlertMonitor />
            <ScrollToTop />
            {!embedded && inApp && features.aiCoach !== false && <ErrorBoundary fallback={null}><Suspense fallback={null}><LiveChatWidget /></Suspense></ErrorBoundary>}
            {pathname.startsWith('/admin') && <ErrorBoundary fallback={null}><Suspense fallback={null}><AdminCompanyWidget /></Suspense></ErrorBoundary>}
            {!embedded && pathname !== '/tv' && inApp && <ErrorBoundary fallback={null}><Suspense fallback={null}><TvWidget /></Suspense></ErrorBoundary>}
        </>
    );
}

// Signed-in users hitting the bare domain land straight in their area
// (.app/ instead of .app/app/).
function RootRedirect() {
    const { isAuthed, isAuthReady, user } = useAuth();
    const { pathname } = useLocation();
    // Only redirect if authenticated AND auth is ready AND at root
    // For unauthenticated users, let them see the landing page immediately
    if (!isAuthReady) return null;
    if (!isAuthed || pathname !== '/') return null;
    return <Navigate to={homeRouteForUser(user)} replace />;
}

// Keep the right chrome mounted while moving between sections in the same
// product. The page body swaps inside a keyed error boundary; the rail,
// header, footer and phone dock do not remount on every click.
function PersistentChrome({ children }) {
    const { pathname } = useLocation();
    const { isAuthed } = useAuth();
    const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
    // MarketLab tools are member surfaces. Mount the member chrome for a
    // signed-in user so opening a market tool never drops them into the
    // public site header/footer. Guests are redirected by the route guards;
    // the public /markets atlas stays on the public shell.
    const isMemberMarketLab = isAuthed && (
        pathname === '/pine'
        || pathname === '/mcp'
        || pathname.startsWith('/markets/')
    );
    const isApp = pathname === '/app'
        || pathname.startsWith('/app/')
        || pathname === '/leaderboard'
        || pathname === '/student'
        || isMemberMarketLab;
    const isCapital = pathname === '/stock'
        || pathname === '/stock/TB'
        || pathname === '/investors'
        || pathname.startsWith('/investors/');
    if (isAdmin) return <AdminChromeShell>{children}</AdminChromeShell>;
    if (isApp) return <AppChromeShell>{children}</AppChromeShell>;
    if (isCapital) return <InvestorChromeShell>{children}</InvestorChromeShell>;
    return children;
}

// Remounts the page-level error boundary on navigation so one broken page
// never poisons the rest of the app.
function RoutesWithBoundary() {
    const { pathname } = useLocation();
    const { isAuthed, isAuthReady, user } = useAuth();
    // The fund portal is one workspace with many section URLs. Keep its
    // boundary stable so in-session demo edits survive section navigation.
    const boundaryKey = pathname.startsWith('/hedge-funds/portal') ? 'hedge-fund-portal' : pathname;
    // Suspended accounts stay logged in but see only the suspended page
    // (support contact + live chat bubble, which mounts in AppChrome).
    // Admins are never gated here.
    if (isAuthReady && isAuthed && user?.role !== 'admin' && user?.user_settings?.suspended) {
        return (
            <ErrorBoundary key="suspended" showDetails={import.meta.env.DEV}>
                <Suspense fallback={<PageFallback />}>
                    <SuspendedPage />
                </Suspense>
            </ErrorBoundary>
        );
    }
    return (
        <PersistentChrome>
        <ErrorBoundary key={boundaryKey} showDetails={import.meta.env.DEV}>
            <Suspense fallback={<PageFallback />}>
                <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/terminal" element={<TerminalRedirect />} />
                    <Route path="/chart" element={<TerminalRedirect />} />
                    <Route path="/features" element={<PublicFeaturesPage />} />
                    <Route path="/features/:slug" element={<PublicFeatureDetailPage />} />
                    <Route path="/community" element={<CommunityPublicPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/team" element={<TeamPage />} />
                    <Route path="/programs" element={<ProgramsPublicPage />} />
                    <Route path="/affiliates" element={<AffiliatesPublicPage />} />
                    <Route path="/launch" element={<LaunchPublicPage />} />
                    <Route path="/hedge-funds" element={<HedgeFundsPage />} />
                    <Route path="/methodology" element={<MethodologyPage />} />
                    <Route path="/markets" element={<MarketsPage />} />
                    <Route path="/markets/screener" element={<Protected><MarketScreenerPage /></Protected>} />
                    <Route path="/markets/heatmaps" element={<Protected><MarketHeatmapsPage /></Protected>} />
                    <Route path="/markets/calendars" element={<Protected><MarketCalendarsPage /></Protected>} />
                    <Route path="/markets/news" element={<Protected><MarketNewsFlowPage /></Protected>} />
                    <Route path="/markets/portfolios" element={<Protected><MarketPortfoliosPage /></Protected>} />
                    <Route path="/markets/yield-curves" element={<Protected><MarketYieldCurvesPage /></Protected>} />
                    <Route path="/markets/options" element={<Protected><MarketOptionsPage /></Protected>} />
                    <Route path="/markets/macro" element={<Protected><MarketMacroMapPage /></Protected>} />
                    <Route path="/pine" element={<Protected><PineLabPage /></Protected>} />
                    <Route path="/mcp" element={<Protected><McpServerPage /></Protected>} />
                    <Route path="/research" element={<ResearchHubPage />} />
                    <Route path="/research/:slug" element={<ResearchDetailPage />} />
                    <Route path="/data-sources" element={<DataSourcesPage />} />
                    <Route path="/changelog" element={<ChangelogPage />} />
                    <Route path="/hedge-funds/portal/*" element={<FundProtected><HedgeFundPortalPage /></FundProtected>} />
                    <Route path="/fund-portal" element={<Navigate to="/hedge-funds/portal/overview" replace />} />
                    <Route path="/fund" element={<FundPage />} />
                    <Route path="/financial" element={<FinancialServicesPage />} />
                    <Route path="/fundraising" element={<FundraisingStatusPage />} />
                    <Route path="/guides" element={<GuidesPage />} />
                    <Route path="/webinars" element={<WebinarsPage />} />
                    <Route path="/academy" element={<AcademyInfoPage />} />
                    <Route path="/blog" element={<BlogPage />} />
                    <Route path="/careers" element={<CareersPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/policy" element={<PolicyPage />} />
                    <Route path="/privacy" element={<PolicyPage />} />
                    <Route path="/cookies" element={<CookiesPage />} />
                    <Route path="/risk" element={<RiskPage />} />
                    <Route path="/refund" element={<RefundPage />} />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/security" element={<SecurityInfoPage />} />
                    <Route path="/tbc" element={<TbcPublicPage section="overview" />} />
                    <Route path="/tbc/whitepaper" element={<TbcPublicPage section="whitepaper" />} />
                    <Route path="/tbc/roadmap" element={<TbcPublicPage section="roadmap" />} />
                    <Route path="/tbc/tokenomics" element={<TbcPublicPage section="tokenomics" />} />
                    <Route path="/tbc/utility" element={<TbcPublicPage section="utility" />} />
                    <Route path="/tbc/risks" element={<TbcPublicPage section="risks" />} />
                    <Route path="/tbc/documents" element={<TbcPublicPage section="documents" />} />
                    <Route path="/tbc/purchases" element={<TbcPublicPage section="purchases" />} />
                    <Route path="/tbc/eligibility" element={<TbcPublicPage section="eligibility" />} />
                    <Route path="/tbc/compliance" element={<TbcPublicPage section="compliance" />} />
                    <Route path="/tbc/separation" element={<TbcPublicPage section="separation" />} />
                    <Route path="/tbc/faqs" element={<TbcPublicPage section="faqs" />} />
                    <Route path="/chain" element={<TbcChainPage view="overview" />} />
                    <Route path="/chain/explorer" element={<TbcChainPage view="explorer" />} />
                    <Route path="/chain/validators" element={<TbcChainPage view="validators" />} />
                    <Route path="/chain/governance" element={<TbcChainPage view="governance" />} />
                    <Route path="/developers/tbc" element={<TbcChainPage view="developers" />} />
                    <Route path="/stock" element={<Navigate to="/stock/TB" replace />} />
                    <Route path="/stock/TB" element={<StockTbPage />} />
                    <Route path="/stock/TB/documents" element={<TbStockDocumentsPage />} />
                    <Route path="/investors" element={<InvestorRelationsPage section="overview" />} />
                    <Route path="/investors/financials" element={<InvestorRelationsPage section="financials" />} />
                    <Route path="/investors/governance" element={<InvestorRelationsPage section="governance" />} />
                    <Route path="/investors/ipo" element={<InvestorRelationsPage section="ipo" />} />
                    <Route path="/investors/news" element={<InvestorRelationsPage section="news" />} />
                    <Route path="/investors/documents" element={<InvestorRelationsPage section="documents" />} />
                    <Route path="/investors/contact" element={<InvestorRelationsPage section="contact" />} />
                    <Route path="/investors/shareholders" element={<ShareholderPortalPage />} />
                    {/* Public staff profile — opened by scanning an ID-card QR */}
                    <Route path="/staff/:id" element={<StaffProfileGate />} />
                    {/* TBC now lives on the public record; the member TBC page is retired. */}
                    <Route path="/app/tbc" element={<Navigate to="/tbc" replace />} />
                    <Route path="/app/tbc/support" element={<Navigate to="/contact" replace />} />
                    <Route path="/app/tbc/:tab" element={<Navigate to="/tbc" replace />} />
                    <Route path="/app/support" element={<Navigate to="/contact" replace />} />
                    <Route path="/app/defi" element={<Navigate to="/tbc" replace />} />
                    <Route path="/app/market" element={<Navigate to="/app/signals?tab=market" replace />} />
                    <Route path="/app/funded" element={<Navigate to="/app/challenges" replace />} />
                    <Route path="/app/prop-firms" element={<Navigate to="/app/challenges" replace />} />
                    <Route path="/tv" element={<EverPaidProtected><TvPage /></EverPaidProtected>} />
                    {import.meta.env.DEV && <Route path="/__tvtest" element={<div style={{ minHeight: "200dvh", background: "#0a0a0f" }}><TvWidget /></div>} />}
                    {import.meta.env.DEV && <Route path="/__ads-demo" element={<Protected><AdsDemoPage /></Protected>} />}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/reset" element={<ResetPage />} />
                    <Route path="/onboarding" element={<Protected><OnboardingPage /></Protected>} />
                    <Route path="/app/welcome" element={<Protected><FreeWelcomePage /></Protected>} />
                    <Route path="/app" element={<PaidProtected><DashboardPage /></PaidProtected>} />
                    <Route path="/app/investors" element={<Protected><AppInvestorAccessPage /></Protected>} />
                    <Route path="/app/analytics" element={<PaidProtected><AnalyticsPage /></PaidProtected>} />
                    <Route path="/app/watchlists" element={<PaidProtected><WatchlistsPage /></PaidProtected>} />
                    <Route path="/app/orderflow" element={<PaidProtected><OrderFlowPage /></PaidProtected>} />
                    <Route path="/app/terminal" element={<TerminalEntry />} />
                    <Route path="/app/terminal-pro" element={<TerminalRedirect />} />
                    <Route path="/app/alerts" element={<PaidProtected><FeatureGate feature="signals"><AlertsPage /></FeatureGate></PaidProtected>} />
                    <Route path="/app/signals" element={<PaidProtected><FeatureGate feature="signals"><SignalsPage /></FeatureGate></PaidProtected>} />
                    <Route path="/app/economic-calendar" element={<EverPaidProtected><FeatureGate feature="economicCalendar"><EconomicCalendarPage /></FeatureGate></EverPaidProtected>} />
                    <Route path="/app/charts" element={<TerminalRedirect />} />
                    <Route path="/app/heatmaps" element={<PaidProtected><FeatureGate feature="chartBuilder"><HeatmapsPage /></FeatureGate></PaidProtected>} />
                    <Route path="/app/indicators" element={<Navigate to="/app/terminal?view=indicators" replace />} />
                    <Route path="/app/journal" element={<PaidProtected><JournalPage /></PaidProtected>} />
                    <Route path="/app/challenges" element={<Protected><ChallengesPage /></Protected>} />
                    <Route path="/app/paper" element={<Protected><PaperPage /></Protected>} />
                    <Route path="/app/backtest" element={<PaidProtected><BacktestPage /></PaidProtected>} />
                    <Route path="/app/staking" element={<Navigate to="/app" replace />} />
                    {/* The SI coach is the only mentor surface. */}
                    <Route path="/app/mentors" element={<Navigate to="/app/coach" replace />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    <Route path="/app/reports" element={<PlanProtected plan="elite" gate="reports"><ReportsPage /></PlanProtected>} />
                    <Route path="/app/coach" element={<PlanProtected plan="elite" gate="coach"><FeatureGate feature="aiCoach"><CoachPage /></FeatureGate></PlanProtected>} />
                    <Route path="/app/tools" element={<SubscriberProtected><FeatureGate feature="riskTools"><RiskToolsPage /></FeatureGate></SubscriberProtected>} />
                    <Route path="/app/community" element={<Protected><FeatureGate feature="community"><CommunityPage /></FeatureGate></Protected>} />
                    <Route path="/app/guide" element={<Protected><ProGuidePage /></Protected>} />
                    <Route path="/app/academy" element={<Protected><FeatureGate feature="academy"><AcademyPage /></FeatureGate></Protected>} />
                    <Route path="/app/security" element={<PaidProtected><SecurityPage /></PaidProtected>} />
                    <Route path="/app/api-docs" element={<PlanProtected plan="professional" gate="apiDocs"><ApiDocsPage /></PlanProtected>} />
                    <Route path="/app/integrations" element={<Navigate to="/admin/integrations" replace />} />
                    <Route path="/app/branding" element={<PlanProtected plan="professional" gate="branding"><BrandingPage /></PlanProtected>} />
                    <Route path="/app/brokers" element={<PaidProtected><BrokersPage /></PaidProtected>} />
                    <Route path="/app/affiliate" element={<PaidProtected><AffiliatePage /></PaidProtected>} />
                    <Route path="/app/billing" element={<Protected><BillingPage /></Protected>} />
                    <Route path="/app/wallet" element={<EverPaidProtected><WalletPage /></EverPaidProtected>} />
                    <Route path="/app/profile" element={<Protected><ProfilePage /></Protected>} />
                    <Route path="/app/api-keys" element={<PlanProtected plan="professional" gate="apiKeys"><UserApiKeysPage /></PlanProtected>} />
                    <Route path="/teacher" element={<Navigate to="/app" replace />} />
                    <Route path="/student" element={<Protected><StudentDashboardPage /></Protected>} />
                    <Route path="/admin" element={<AdminProtected><AdminDashboard /></AdminProtected>} />
                    <Route path="/admin/product-surfaces" element={<AdminProtected><AdminProductSurfacesPage /></AdminProtected>} />
                    <Route path="/admin/academy" element={<AdminProtected><AdminAcademyPage /></AdminProtected>} />
                    <Route path="/admin/challenges" element={<AdminProtected><AdminChallengesPage /></AdminProtected>} />
                    <Route path="/admin/signals" element={<AdminProtected><AdminSignalsPage /></AdminProtected>} />
                    <Route path="/admin/community" element={<AdminProtected><AdminCommunityPage /></AdminProtected>} />
                    <Route path="/admin/affiliates" element={<AdminProtected><AdminAffiliatesPage /></AdminProtected>} />
                    <Route path="/admin/public-site" element={<AdminProtected><AdminPublicSitePage /></AdminProtected>} />
                    <Route path="/admin/compliance" element={<AdminProtected><AdminCompliancePage /></AdminProtected>} />
                    <Route path="/admin/users" element={<AdminProtected><AdminUsers /></AdminProtected>} />
                    <Route path="/admin/employees" element={<AdminProtected><AdminEmployees /></AdminProtected>} />
                    <Route path="/admin/staff-id-cards" element={<AdminProtected><StaffIdCardsPage /></AdminProtected>} />
                    <Route path="/admin/analytics" element={<AdminProtected><AdminAnalytics /></AdminProtected>} />
                    <Route path="/admin/billing" element={<AdminProtected><AdminBilling /></AdminProtected>} />
                    <Route path="/admin/content" element={<AdminProtected><AdminContent /></AdminProtected>} />
                    <Route path="/admin/reports" element={<AdminProtected><AdminReports /></AdminProtected>} />
                    <Route path="/admin/settings" element={<AdminProtected><AdminSettings /></AdminProtected>} />
                    <Route path="/admin/integrations" element={<AdminProtected><AdminIntegrations /></AdminProtected>} />
                    <Route path="/admin/tv" element={<AdminProtected><AdminTvAds /></AdminProtected>} />
                    <Route path="/admin/airdrops" element={<AdminProtected><AdminAirdrops /></AdminProtected>} />
                    <Route path="/admin/api-keys" element={<AdminProtected><AdminApiKeys /></AdminProtected>} />
                    <Route path="/admin/plugins" element={<AdminProtected><AdminPlugins /></AdminProtected>} />
                    <Route path="/admin/jobs" element={<AdminProtected><AdminJobs /></AdminProtected>} />
                    <Route path="/admin/wallet" element={<AdminProtected><AdminWallet /></AdminProtected>} />
                    <Route path="/admin/company" element={<AdminProtected><AdminCompany /></AdminProtected>} />
                    <Route path="/admin/tbc" element={<AdminProtected><AdminTbcPage /></AdminProtected>} />
                    <Route path="/admin/investor-relations" element={<AdminProtected><AdminInvestorRelationsPage /></AdminProtected>} />
                    <Route path="/admin/equity" element={<AdminProtected><AdminEquityPage /></AdminProtected>} />
                    <Route path="/admin/legal-vault" element={<AdminProtected><AdminTbcDocumentsPage /></AdminProtected>} />
                    <Route path="/admin/tb-stock-documents" element={<AdminProtected><AdminTbStockDocumentsPage /></AdminProtected>} />
                    <Route path="/admin/fundraising-documents" element={<AdminProtected><AdminFundraisingDocumentsPage /></AdminProtected>} />
                    <Route path="/admin/communications" element={<AdminProtected><AdminCommunicationsPage /></AdminProtected>} />
                    <Route path="/admin/investor-letters" element={<AdminProtected><AdminInvestorLettersPage /></AdminProtected>} />
                    <Route path="/admin/workforce" element={<AdminProtected><AdminWorkforceCompliancePage /></AdminProtected>} />
                    <Route path="/admin/security" element={<AdminProtected><AdminSecurityProgrammePage /></AdminProtected>} />
                    <Route path="/staff/*" element={<StaffProtected><StaffPortal /></StaffProtected>} />
                    <Route path="/home" element={<Navigate to="/" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </Suspense>
        </ErrorBoundary>
        </PersistentChrome>
    );
}


// The bull/bear artwork belongs to the public company site and the auth
// surfaces. Member, admin, staff and student portals keep the clean mineral
// canvas so charts, tables and cards never sit on a photographic backdrop.
const PORTAL_ROOTS = ['/app', '/admin', '/staff', '/student', '/leaderboard', '/tv', '/hedge-funds/portal'];

function AppBackdrop() {
    const { pathname } = useLocation();
    const portal = PORTAL_ROOTS.some((root) => pathname === root || pathname.startsWith(`${root}/`))
        || pathname === '/investors/shareholders'
        || pathname.startsWith('/investors/shareholders/');
    if (portal) return null;
    return <div id="app-bg" aria-hidden="true" />;
}

function App() {
    return (
        <I18nProvider>
        <ThemeProvider>
        <AuthProvider>
          <NotificationsProvider>
          <AdProvider options={{ apiUrl: '/hcgi/api/ads', abTestingOptions: { getToken: () => pb.authStore.token } }}>
            <Router>
                <AppBackdrop />
                <RouteMeta />
                <StructuredData />
                <MaintenanceGate>
                    <RootRedirect />
                    <AppChrome />
                    <RoutesWithBoundary />
                </MaintenanceGate>
                <PwaStatus />
                <Toaster />
            </Router>
          </AdProvider>
          </NotificationsProvider>
        </AuthProvider>
        </ThemeProvider>
        </I18nProvider>
    );
}

export default App;
