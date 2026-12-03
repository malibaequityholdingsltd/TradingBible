import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const DEFAULT_TITLE = 'TradingBible · Trading journal, charting terminal and Academy';
const DEFAULT_DESCRIPTION = 'TradingBible is a trading journal, charting terminal, risk book and Academy. Platform access is live; fund, card and financial-product surfaces are labelled proposed or unavailable until approvals exist.';

const PUBLIC_META = {
  '/': {
    title: 'TradingBible · Trading journal, charting terminal and Academy',
    description: DEFAULT_DESCRIPTION,
  },
  '/hedge-funds': {
    title: 'TradingBible for hedge funds · Platform live, fund proposed',
    description: 'A terminal, journal, risk book and research desk for funds. The platform is live. TradingBible Capital is proposed, with no fund vehicle, AUM, track record or investor offering.',
  },
  '/about': {
    title: 'About TradingBible · Company, record and disclosures',
    description: 'TradingBible Holdings. Inc. is a Delaware company. Read the company record, product scope, team and the disclosures that limit what is live.',
  },
  '/pricing': {
    title: 'Pricing · TradingBible',
    description: 'Compare TradingBible plans for individual traders, teams, schools and funds. Prices and inclusions are shown before checkout.',
  },
  '/methodology': {
    title: 'Methodology · Data labels, sources and corrections',
    description: 'How TradingBible labels verified, sourced, estimated and unavailable data; the source hierarchy; coverage limits; non-claims; and the correction process.',
  },
  '/financial': {
    title: 'Financial services · Status and licensing',
    description: 'The honest status of TradingBible financial services: all-markets direction, licensing readiness, card programme, fund and the gates that remain closed.',
  },
  '/fund': {
    title: 'TradingBible Capital · Proposed fund',
    description: 'TradingBible Capital is proposed. No fund vehicle, outside capital, AUM, track record or investor offering exists.',
  },
  '/fundraising': {
    title: 'Fundraising status · TradingBible',
    description: 'TradingBible fundraising status. No public securities offering is open. TB is a proposed future ticker and is not publicly traded.',
  },
  '/terms': {
    title: 'Terms of Service · TradingBible',
    description: 'The binding terms for using TradingBible, including eligibility, risk, broker connections, third-party notices and contact details.',
  },
  '/policy': {
    title: 'Privacy Policy · TradingBible',
    description: 'How TradingBible collects, uses, stores and protects personal data, and the rights available to you.',
  },
  '/privacy': {
    title: 'Privacy Policy · TradingBible',
    description: 'How TradingBible collects, uses, stores and protects personal data, and the rights available to you.',
  },
  '/cookies': {
    title: 'Cookie Policy · TradingBible',
    description: 'How TradingBible uses essential cookies, preference storage, analytics and third-party services.',
  },
  '/risk': {
    title: 'Risk Disclosure · TradingBible',
    description: 'Principal trading, leverage, crypto, broker-data, technology and fund risks. TradingBible does not provide investment advice.',
  },
  '/refund': {
    title: 'Refund Policy · TradingBible',
    description: 'TradingBible subscription, cancellation and refund terms.',
  },
  '/faq': {
    title: 'FAQ · TradingBible',
    description: 'Answers about TradingBible accounts, broker connections, plans, the terminal, Academy and fund status.',
  },
  '/security': {
    title: 'Security · TradingBible',
    description: 'TradingBible security model, data handling, access controls and responsible disclosure.',
  },
  '/contact': {
    title: 'Contact · TradingBible',
    description: 'Contact TradingBible for product, billing, security, legal and investor enquiries.',
  },
  '/features': {
    title: 'Platform features · TradingBible',
    description: 'The terminal, journal, risk book, analytics, broker sync, Academy and fund operating record.',
  },
  '/team': {
    title: 'Team · TradingBible',
    description: 'The people and functions behind TradingBible.',
  },
  '/careers': {
    title: 'Careers · TradingBible',
    description: 'Open roles and how TradingBible hires.',
  },
  '/academy': {
    title: 'Academy · TradingBible',
    description: 'Structured trading education across 17 paths, 76 courses and 347 lessons.',
  },
  '/blog': {
    title: 'Blog · TradingBible',
    description: 'Research, product notes and market education from TradingBible.',
  },
  '/community': {
    title: 'Community · TradingBible',
    description: 'The TradingBible community and its moderation standards.',
  },
  '/programs': {
    title: 'Programs · TradingBible',
    description: 'TradingBible programs for traders, schools, teams and funds.',
  },
  '/affiliates': {
    title: 'Affiliates · TradingBible',
    description: 'The TradingBible affiliate programme and its disclosure rules.',
  },
  '/launch': {
    title: 'Launch · TradingBible',
    description: 'TradingBible launch status and what is live today.',
  },
  '/guides': {
    title: 'Guides · TradingBible',
    description: 'Practical TradingBible guides for the terminal, journal and risk process.',
  },
  '/webinars': {
    title: 'Webinars · TradingBible',
    description: 'TradingBible webinars and recorded sessions.',
  },
  '/tbc': {
    title: 'TBC · Proposed token',
    description: 'TBC is proposed. No token sale, listing, approval or live token exists.',
  },
  '/chain': {
    title: 'TBC chain · Proposed infrastructure',
    description: 'The proposed TBC chain and its published status. No live network is claimed.',
  },
};

const PORTAL_PREFIXES = ['/app', '/admin', '/staff', '/student', '/hedge-funds/portal', '/investors/shareholders'];

function setMeta(name, content) {
  if (typeof document === 'undefined' || !content) return;
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (PORTAL_PREFIXES.some((root) => pathname === root || pathname.startsWith(`${root}/`))) return undefined;
    const key = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
    const meta = PUBLIC_META[key];
    const previousTitle = document.title;
    document.title = meta?.title || DEFAULT_TITLE;
    setMeta('description', meta?.description || DEFAULT_DESCRIPTION);
    return () => {
      document.title = previousTitle;
    };
  }, [pathname]);

  return null;
}
