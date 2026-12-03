import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, FileText, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui-kit';
import PublicSiteShell, { PublicNotice, PublicPageHead } from '@/components/PublicSiteShell';

const UPDATED = 'December 2026';
const FILED_ENTITY = 'TradingBible Holdings. Inc.';
const INTENDED_ENTITY = 'TradingBible Holdings, Inc.';
const ENTITY_NOTE = 'The Delaware certificate prints the name with a period after Holdings. The comma form is the intended commercial name; a certificate of correction is pending.';

const LEGAL_LINKS = [
  ['Terms of Service', '/terms'],
  ['Privacy Policy', '/privacy'],
  ['Cookie Policy', '/cookies'],
  ['Risk Disclosure', '/risk'],
  ['Refund Policy', '/refund'],
  ['FAQ', '/faq'],
  ['Security', '/security'],
  ['Third-party notices', '/terms#third-party-notices'],
  ['Pricing', '/pricing'],
];

function LegalShell({ title, subtitle, children }) {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow={`Legal · Last updated ${UPDATED}`}
        title={title}
        description={subtitle}
        meta={[FILED_ENTITY, 'Delaware, USA', 'Public record']}
      />
      <div className="mx-auto grid w-full max-w-[110rem] gap-5 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start">
        <div className="space-y-3">{children}</div>
        <aside className="lg:sticky lg:top-28">
          <Card className="rounded-xl p-4">
            <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#d4af37]"><FileText className="h-3.5 w-3.5" /> Legal index</div>
            <nav className="mt-3 flex flex-col gap-1" aria-label="Legal documents">
              {LEGAL_LINKS.map(([label, to]) => (
                <Link key={to} to={to} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#8e8e93] transition hover:bg-white/[0.04] hover:text-[#f5f5f7]">{label}</Link>
              ))}
            </nav>
          </Card>
          <div className="mt-3">
            <PublicNotice><span className="font-semibold text-[#f5f5f7]">Published by {FILED_ENTITY}</span>, the Delaware company that owns and operates TradingBible. {ENTITY_NOTE} These documents apply to the public site and the member platform.</PublicNotice>
          </div>
        </aside>
      </div>
    </PublicSiteShell>
  );
}

function Section({ id, heading, children }) {
  return (
    <section id={id} className={id ? 'scroll-mt-28' : undefined}>
      <Card className="rounded-xl p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-tight text-[#f5f5f7] sm:text-lg">{heading}</h2>
        <div className="mt-2 space-y-3 text-sm leading-relaxed text-[#aeaeb2]">{children}</div>
      </Card>
    </section>
  );
}

export function TermsPage() {
  return (
    <LegalShell title="Terms of Service" subtitle={`These Terms of Service (the "Terms") form a binding agreement between you and ${FILED_ENTITY}, the name recorded on the Delaware certificate of incorporation (intended form: ${INTENDED_ENTITY}), owner and operator of the TradingBible service (the "Service"). ${ENTITY_NOTE} By creating an account or using the Service you accept these Terms in full.`}>
      <Section heading="1. Eligibility and acceptance">
        <p>You confirm that you are at least 18 years old and legally capable of entering into a binding contract in your jurisdiction. If you use the Service on behalf of an entity, you represent that you are authorised to bind that entity. The Service is not offered where prohibited by law, and you are responsible for compliance with all laws applicable to you.</p>
      </Section>
      <Section heading="2. Nature of the Service — not financial advice">
        <p>TradingBible is a trading journal, analytics, education, and account-aggregation tool. Nothing produced by the platform — including SI-generated reviews, coaching messages, scores, signals, heatmaps, economic-calendar data, watchlists, or statistics — constitutes financial, investment, tax, accounting, or legal advice, a solicitation, or a recommendation to buy, sell, or hold any instrument. We are not a broker-dealer, investment adviser, or fiduciary. You make all trading decisions independently and at your own risk.</p>
      </Section>
      <Section heading="3. Risk disclosure">
        <p>Trading foreign exchange, CFDs, futures, equities, options, and crypto assets involves substantial risk and is not suitable for every investor. Leverage magnifies both gains and losses and you may lose more than your initial deposit. Markets are volatile and prices may move rapidly against you. Past performance, back-tests, hypothetical results, and any figures displayed in the Service are not indicative of future results. We do not guarantee any profit or protection against loss. You should not trade with money you cannot afford to lose and should seek independent professional advice where appropriate.</p>
      </Section>
      <Section heading="4. Account balances and broker connections">
        <p>New accounts start with a zero balance. Balances displayed in the Service are populated only after you connect a live brokerage or prop-firm account; demo accounts are not supported. Connections are made using read-oriented API keys or OAuth authorisations that you provide; you must not share credentials granting withdrawal rights, and you may revoke access at any time. Balances, trades, and figures synced from third parties are provided for informational purposes only and may differ from your broker&apos;s official records, which prevail.</p>
      </Section>
      <Section heading="5. Accounts and security">
        <p>You are responsible for maintaining the confidentiality of your credentials and for all activity under your account. Enable two-factor authentication where available and notify us immediately of any unauthorised use.</p>
      </Section>
      <Section heading="6. Subscriptions, billing, and taxes">
        <p>Premium is billed in advance on a recurring monthly or annual basis through our payment processor, Stripe. Prices are shown at checkout, are exclusive of applicable taxes unless stated, and may change with prior notice. Your Premium subscription renews automatically until cancelled. Cancellation stops future renewals but does not retroactively refund the current term except as set out in our Refund Policy. You are responsible for any taxes arising from your use of the Service.</p>
      </Section>
      <Section heading="7. Acceptable use">
        <p>You agree not to: (a) reverse engineer, decompile, scrape, or resell the Service; (b) upload unlawful, infringing, or misleading content; (c) use the Service to facilitate market manipulation, insider dealing, money laundering, fraud, or any illegal activity; (d) attempt to disrupt, overload, or gain unauthorised access to our systems or other users&apos; data; or (e) circumvent usage limits or security controls. Violations may result in immediate suspension or termination and referral to authorities.</p>
      </Section>
      <Section heading="8. Intellectual property">
        <p>All software, design, content and other intellectual property provided by TradingBible is owned by or licensed to the company. You retain ownership of the trade data and notes you submit and grant us a limited, worldwide, royalty-free licence to host and process that data solely to operate and improve the Service for you. The “TradingBible” word mark is used by the company; the trademark intake form names Malik Nlem individually and a company assignment is pending. The company does not claim a registered trademark or exclusive ownership of the mark until that assignment is effective and, where applicable, recorded. “TradingBible” and associated marks may not be used without written permission.</p>
        <p><strong>8.1 Academy Pro licence.</strong> An Academy Pro purchase grants the purchaser a non-exclusive, non-transferable, revocable licence to use the Academy lessons and materials for the purchaser&apos;s internal training and client-education purposes. The licence does not permit resale, redistribution, public performance, or use in a competing product. It terminates if the purchaser breaches these Terms. All other rights remain with the company.</p>
      </Section>
      <Section heading="9. Disclaimers of warranty">
        <p>The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind, whether express, implied, or statutory, including merchantability, fitness for a particular purpose, accuracy, and non-infringement. We do not warrant that the Service will be uninterrupted, error-free, secure, or that data (including third-party market and broker data) is accurate, complete, or timely.</p>
      </Section>
      <Section heading="10. Limitation of liability">
        <p>To the maximum extent permitted by law, the company, its affiliates, officers, and suppliers shall not be liable for any trading losses, lost profits, lost data, loss of goodwill, or any indirect, incidental, special, consequential, or punitive damages arising from or related to the Service, even if advised of the possibility. Our aggregate liability for any claim shall not exceed the greater of (a) the total fees you paid to us in the twelve months preceding the event giving rise to the claim, or (b) USD 100. Some jurisdictions do not allow certain exclusions, so parts of this section may not apply to you.</p>
      </Section>
      <Section heading="11. Indemnification">
        <p>You agree to defend, indemnify, and hold harmless the company, its affiliates, and their respective directors, officers, employees, and agents from and against any claims, liabilities, damages, losses, and expenses (including reasonable legal fees) arising out of or connected with your use of the Service, your trading activity, your content, or your breach of these Terms or applicable law.</p>
      </Section>
      <Section heading="12. Termination">
        <p>We may suspend or terminate your account at any time for violation of these Terms, suspected fraud, or legal requirement. You may close your account at any time from your profile settings. Sections that by their nature should survive termination (including IP, disclaimers, liability, indemnity, and governing law) will survive.</p>
      </Section>
      <Section heading="13. Governing law and dispute resolution">
        <p>These Terms are governed by the laws of the State of Delaware, United States, without regard to conflict-of-law rules. The state and federal courts located in Delaware shall have exclusive jurisdiction, save that we may seek injunctive relief in any competent court. Before commencing formal proceedings, the parties agree to attempt good-faith resolution by contacting legal@tradingbible.app. Nothing in this section affects mandatory consumer-protection rights available to you in your country of residence.</p>
      </Section>
      <Section heading="14. Changes and contact">
        <p>We may update these Terms from time to time; material changes will be notified in-app or by email, and continued use constitutes acceptance. Questions about these Terms can be sent to legal@tradingbible.app or to {FILED_ENTITY} (intended form: {INTENDED_ENTITY}), the operator of TradingBible.</p>
      </Section>
      <Section id="third-party-notices" heading="15. Third-party notices">
        <p>Our charting surface uses the following open-source software. The attribution notice required by its licence is reproduced here and linked from the public site:</p>
        <p>
          <strong>TradingView Lightweight Charts™</strong><br />
          Copyright (с) 2025 TradingView, Inc. <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="text-[#d4af37] underline underline-offset-2">https://www.tradingview.com/</a><br />
          Licensed under the Apache License, Version 2.0.
        </p>
        <p>TradingView is the product creator of Lightweight Charts™. TradingBible is not affiliated with, endorsed by, or sponsored by TradingView. The TradingView name and logo are trademarks of TradingView, Inc. The terminal chart surface does not display TradingView branding; this notice and link satisfy the library&apos;s attribution requirement.</p>
      </Section>
    </LegalShell>
  );
}

export function PolicyPage() {
  return (
    <LegalShell title="Privacy Policy" subtitle={`This policy explains what data TradingBible (operated by ${FILED_ENTITY}, the data controller; intended form: ${INTENDED_ENTITY}) collects, why we collect it, and the choices you have. ${ENTITY_NOTE} It is designed to comply with the EU/UK GDPR, the California Consumer Privacy Act (CCPA/CPRA), and other applicable data-protection laws.`}>
      <Section heading="1. Data we collect">
        <p>We collect: (a) account data (first and last name, date of birth, email, phone, authentication metadata for one-time code access); (b) profile preferences (primary market, experience, goals); (c) trading data synced from brokers and prop firms you connect (symbols, entries, exits, sizes, P&amp;L, balances, timestamps); (d) billing metadata processed by Stripe; and (e) technical logs, device, and usage data needed to secure and operate the Service.</p>
      </Section>
      <Section heading="2. Legal bases (GDPR)">
        <p>We process personal data on the bases of: performance of our contract with you (providing the Service); our legitimate interests (securing, improving, and analysing the Service); compliance with legal obligations; and your consent where required (e.g. certain communications). You may withdraw consent at any time.</p>
      </Section>
      <Section heading="3. How we use your data">
        <p>To operate the journal, compute analytics, power SI reviews and coaching, process billing through Stripe, prevent fraud and abuse, comply with law, and send service notifications such as reports and security alerts. SI processing generates insights for you and is not used to train third-party public models.</p>
      </Section>
      <Section heading="4. Broker and prop-firm connections">
        <p>Credentials and API keys are encrypted in transit and at rest, scoped to the minimum permissions required to read trade history and balances, and are never used to place orders or move funds. You can disconnect an account and delete its data at any time.</p>
      </Section>
      <Section heading="5. Sharing and international transfers">
        <p>We do not sell your personal data. We share limited data with processors strictly to run the Service — for example our payment processor (Stripe), infrastructure and hosting providers, and the SI provider used to generate your reports — each bound by confidentiality and data-processing obligations. Where data is transferred internationally, we rely on appropriate safeguards such as Standard Contractual Clauses.</p>
      </Section>
      <Section heading="6. Data retention">
        <p>We keep personal data only as long as needed for the purposes described or as required by law. Trading and account data are retained while your account is active. When you delete your account, associated trade and broker records are removed, subject to records we must retain for legal or fraud-prevention purposes.</p>
      </Section>
      <Section heading="7. Your rights">
        <p>Depending on your jurisdiction you may have rights to access, correct, delete, port, restrict, or object to processing of your data, and to opt out of the &quot;sale&quot; or &quot;sharing&quot; of personal information (we do not sell). California residents have rights under the CCPA/CPRA, and EU/UK residents under the GDPR, including the right to lodge a complaint with a supervisory authority. Exercise your rights via your account settings or by emailing privacy@tradingbible.app; we will not discriminate against you for doing so.</p>
      </Section>
      <Section heading="8. Security">
        <p>We use access controls, encrypted connections and isolated per-user data across the platform. No system is perfectly secure, but we work continuously to safeguard your information and will notify you and regulators of qualifying breaches as required by law.</p>
      </Section>
      <Section id="cookies" heading="9. Cookies">
        <p>We use essential cookies and similar technologies to keep you signed in and to secure and operate the Service, and limited analytics to improve it. You can control non-essential cookies through your browser settings.</p>
      </Section>
      <Section heading="10. Children">
        <p>The Service is not directed to individuals under 18 and we do not knowingly collect their data. If you believe a minor has provided us data, contact us for deletion.</p>
      </Section>
      <Section heading="11. Contact">
        <p>Privacy questions and data requests can be sent to privacy@tradingbible.app or to the data controller, {FILED_ENTITY} (intended form: {INTENDED_ENTITY}).</p>
      </Section>
    </LegalShell>
  );
}

export function RefundPage() {
  return (
    <LegalShell title="Refund Policy" subtitle="We want you to trade with confidence in the platform, not just the markets. Here is exactly how refunds work.">
      <Section heading="1. Free accounts and Premium">
        <p>TradingBible offers a free account with access to the Academy catalogue, community, paper trading and profile. TradingBible Premium is $19.99 per month or $199 per year and is required for the live terminal, journal, analytics, SI coach, reports, signals, alerts, heatmaps, broker sync and risk tools. Premium carries the 14-day money-back guarantee below.</p>
      </Section>
      <Section heading="2. 14-day money-back guarantee">
        <p>If you upgrade to a paid plan and are not satisfied, you may request a full refund within 14 days of your first payment on that plan. Contact billing@tradingbible.app from your account email and we will process the refund to your original payment method.</p>
      </Section>
      <Section heading="3. Renewals">
        <p>Subscription renewals are generally non-refundable. To avoid being charged for the next term, cancel at least 24 hours before your renewal date from your profile settings. Cancelling immediately stops future billing while keeping access until the end of the paid period.</p>
      </Section>
      <Section heading="4. Non-refundable items">
        <p>The following are non-refundable except where required by law: (a) subscription periods used beyond the 14-day guarantee window; (b) partial or unused portions of a term after the guarantee window; (c) add-ons or one-time fees expressly marked non-refundable at checkout; and (d) accounts terminated for breach of our Terms, fraud, or abuse.</p>
      </Section>
      <Section heading="5. Exceptions and goodwill">
        <p>We may issue prorated or goodwill refunds at our discretion in cases of extended service outages or duplicate charges. Refunds are handled through Stripe and may take 5–10 business days to appear on your statement.</p>
      </Section>
      <Section heading="6. Chargebacks and dispute process">
        <p>Please contact us before initiating a chargeback so we can resolve the issue directly and quickly. Email billing@tradingbible.app with your account email and reason; most requests are answered within one business day. If you remain dissatisfied, disputes are handled under the governing law and dispute-resolution provisions of our Terms of Service.</p>
      </Section>
      <Section heading="7. Statutory rights">
        <p>Nothing in this Refund Policy limits any non-waivable statutory refund or cancellation rights you may have as a consumer in your country of residence.</p>
      </Section>
    </LegalShell>
  );
}

export function RiskPage() {
  return (
    <LegalShell title="Risk Disclosure" subtitle={`This disclosure is published by ${FILED_ENTITY} (intended form: ${INTENDED_ENTITY}), the operator of TradingBible. It summarises the principal risks of using the platform. It is not a substitute for the Terms of Service, broker documentation or independent professional advice.`}>
      <Section heading="1. Trading risk">
        <p>Trading foreign exchange, CFDs, futures, equities, options, commodities and crypto assets involves substantial risk of loss and is not suitable for every person. You may lose more than your initial deposit where leverage or negative-balance arrangements apply. Prices can gap, liquidity can disappear and orders may fill at a materially worse price than expected.</p>
      </Section>
      <Section heading="2. Leverage and margin">
        <p>Leverage magnifies both gains and losses. A small adverse move can erase a large proportion of your account. Margin requirements can change without notice, and a broker may close positions without consulting you. You are responsible for monitoring your own margin and positions.</p>
      </Section>
      <Section heading="3. Crypto and digital assets">
        <p>Crypto assets are volatile, may be illiquid and are subject to varying and rapidly changing laws. Self-custody introduces key-loss, smart-contract and network risks. A displayed balance is not a promise of liquidity, redemption or recoverability. TradingBible does not custody crypto assets or guarantee any token, wallet or chain.</p>
      </Section>
      <Section heading="4. No advice or recommendation">
        <p>TradingBible provides journaling, analytics, education and account-aggregation tools. SI reviews, scores, alerts, heatmaps, signals and educational content are not financial, investment, tax, accounting or legal advice, and are not a recommendation to buy, sell or hold any instrument. You make every trading decision independently.</p>
      </Section>
      <Section heading="5. Past performance and hypothetical results">
        <p>Past performance, back-tests, paper-trading results, hypothetical outcomes and any displayed statistics are not reliable indicators of future results. A back-test can be overfitted, a paper account can ignore slippage and a short record can be lucky. No member, fund or strategy is guaranteed to make money.</p>
      </Section>
      <Section heading="6. Broker and third-party data">
        <p>Balances, positions and fills are read from connected providers and may be delayed, incomplete or different from the provider’s official records. The provider’s records prevail. TradingBible does not place orders, move funds or modify a connected account. Market data may be delayed or licensed from third parties and may not be suitable for every purpose.</p>
      </Section>
      <Section heading="7. Fund and capital-raising status">
        <p>TradingBible Capital is proposed. No fund vehicle, outside capital, AUM, audited track record or investor offering exists. Nothing on this site is an offer to sell, a solicitation to buy or a recommendation to invest in any fund or security. Any future fund would be a separate entity with its own governing documents and risk disclosures.</p>
      </Section>
      <Section heading="8. Technology and availability">
        <p>The platform may be unavailable, delayed or contain errors. You should not rely on it as your only record, risk system or execution path. Keep independent records and use the provider’s own platform for order entry, risk checks and account control.</p>
      </Section>
      <Section heading="9. Contact">
        <p>Questions about this disclosure can be sent to support@tradingbible.app or legal@tradingbible.app. For a personal decision, consult a licensed adviser in your jurisdiction.</p>
      </Section>
    </LegalShell>
  );
}

export function CookiesPage() {
  return (
    <LegalShell title="Cookie Policy" subtitle={`This policy explains how ${FILED_ENTITY} (intended form: ${INTENDED_ENTITY}) uses cookies and similar technologies on TradingBible. It should be read with the Privacy Policy.`}>
      <Section heading="1. What cookies are">
        <p>Cookies are small text files stored by your browser. We also use local storage and similar technologies to keep a session, remember preferences and protect the Service. Some are essential; others are optional.</p>
      </Section>
      <Section heading="2. Essential cookies">
        <p>Essential cookies and local storage keep you signed in, protect forms against cross-site request forgery, remember security settings and route requests correctly. The Service cannot work without them. They do not track you across unrelated websites.</p>
      </Section>
      <Section heading="3. Preference storage">
        <p>We store choices such as theme, language, layout, watchlists and workspace settings in your browser. These are used to make the interface behave consistently. Clearing them resets the interface but does not delete your account or trading record.</p>
      </Section>
      <Section heading="4. Analytics and diagnostics">
        <p>Where enabled, limited analytics help us understand page performance, errors and aggregate usage. We do not use analytics to sell personal data. You can block non-essential cookies in your browser; some diagnostics may then be unavailable.</p>
      </Section>
      <Section heading="5. Third-party services">
        <p>Payment processing, authentication, market data and embedded media may set their own cookies or storage when you use those features. Those providers are responsible for their own notices. We do not control third-party cookies.</p>
      </Section>
      <Section heading="6. Managing cookies">
        <p>You can delete or block cookies in your browser settings. Blocking essential cookies may prevent sign-in, payments or security features from working. You can also clear browser-local workspace data from the relevant settings page.</p>
      </Section>
      <Section heading="7. Contact">
        <p>Questions about cookies or privacy can be sent to privacy@tradingbible.app or to the data controller, {FILED_ENTITY} (intended form: {INTENDED_ENTITY}).</p>
      </Section>
    </LegalShell>
  );
}

export const FAQS = [
  { q: 'Is TradingBible financial advice?', a: 'No. TradingBible is a journaling and analytics tool. Our SI reviews and scores are educational and reflect your own historical data — they are never buy/sell recommendations.' },
  { q: 'How does broker sync work?', a: 'You connect a broker using read-oriented API keys or OAuth. We import your historical and ongoing trades automatically into your journal, dashboard, and SI reports. Credentials are encrypted and never used to place trades or withdraw funds.' },
  { q: 'Which brokers and platforms are supported?', a: 'Live read-only API sync is currently available for Binance, Bybit and OKX. Additional broker, OAuth and MT5 bridge integrations appear in the product only when their adapter is live and tested (live accounts only — demo accounts are not supported). TradingBible Funded evaluations and self-custody wallet tracking (BTC, ETH, USDC, Solana) are separate features. We do not ask for broker passwords.' },
  { q: 'Is there a free account?', a: 'Yes. A free account includes the Academy catalogue, community, paper trading and profile. Premium is $19.99/month or $199/year and unlocks the live terminal and desk tools. Every first Premium payment is covered by our 14-day money-back guarantee.' },
  { q: 'Can I cancel anytime?', a: 'Yes. Cancel from your profile settings in a couple of clicks. You keep access until the end of your current billing period, and no further charges are made.' },
  { q: 'How is my data protected?', a: 'We use access controls, encrypted connections and isolated per-user data. Your trade data is only used to generate insights for you.' },
  { q: 'What does the SI Coach actually do?', a: 'It is your 24/7 SI coach: it reviews your synced trades for quality, risk, and discipline, detects recurring mistakes (widened stops, revenge trading, overtrading), grades your discipline, and answers questions grounded in your real history, such as “What is my biggest mistake?” or “Which strategy works best for me?”.' },
  { q: 'How does the Academy work?', a: 'Academy 2.0 has four lifetime tiers: Individual at $150, Pro at $199 with a commercial internal-training licence, Family at $299 for up to four learners, and Teams at $499 for up to ten. The Academy is organised into four schools and 17 programmes, including Forex Mastery A–Z, Crypto Mastery A–Z, Order Flow Mastery, Multi-Asset, Derivatives & Futures, Global Macro, Quant & Systematic Trading, Platform Mastery, Funded/Prop Desk, TBC & Digital Assets, Investor & Ownership, Fund & Hedge Fund Management, AI & Trading Technology and the Company/Creator Business (347 lessons from pips and wallets to futures, options, macro, fund operations and prop-firm challenges). The SI writes every lesson, and every lesson can be read aloud by a male or female voice in eight languages. There are no quizzes while you learn, a 1-on-1 tutor sits inside each lesson, weekly SI-hosted webinar rooms run on a member schedule, and you earn a certificate per programme after passing the final exam. Admins enter free.' },
  { q: 'How do I get a refund?', a: 'We offer a 14-day money-back guarantee on your first payment for a plan. Email billing@tradingbible.app — see our Refund Policy for full details.' },
];

export function FaqPage() {
  const [open, setOpen] = React.useState(0);
  return (
    <LegalShell title="Frequently asked questions" subtitle="Everything you need to know about TradingBible, broker sync, billing, and the SI coach. Still stuck? Email support@tradingbible.app.">
      <Card className="divide-y divide-[#d4af37]/10">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q}>
              <button onClick={() => setOpen(isOpen ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-1 py-4 text-left">
                <span className="font-medium text-[#f5f5f7]">{f.q}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-[#d4af37] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && <p className="px-1 pb-4 text-sm leading-relaxed text-[#aeaeb2]">{f.a}</p>}
            </div>
          );
        })}
      </Card>
    </LegalShell>
  );
}
