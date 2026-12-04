import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { NAV_GROUPS } from '@/lib/publicNavGroups';

/**
 * The public navigation surface.
 *
 * Desktop groups open on hover and on keyboard focus, keep a real overview
 * link in the panel, and close when focus leaves the group. Mobile uses the
 * same group data as an accordion so no destination is desktop-only.
 */
export default function PublicMegaNav({ className = '', onNavigate }) {
  const { pathname } = useLocation();
  const [openMenu, setOpenMenu] = useState(null);
  const closeTimer = useRef(null);

  const close = () => {
    clearTimeout(closeTimer.current);
    setOpenMenu(null);
  };

  useEffect(() => { close(); }, [pathname]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const show = (label) => {
    clearTimeout(closeTimer.current);
    setOpenMenu(label);
  };
  const hideSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenMenu(null), 140);
  };

  return (
    <nav className={`landing-nav-pill items-center gap-0.5 rounded-full p-1 ${className}`} aria-label="Public navigation">
      {NAV_GROUPS.map((group, index) => {
        const open = openMenu === group.label;
        const alignRight = index >= NAV_GROUPS.length - 4;
        return (
          <div
            key={group.label}
            className="landing-nav-group"
            onMouseEnter={() => show(group.label)}
            onMouseLeave={hideSoon}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) hideSoon();
            }}
          >
            <button
              type="button"
              className={`landing-nav-link landing-nav-trigger rounded-full px-2.5 py-2 text-[11px] font-semibold transition-colors 2xl:px-3 2xl:text-[12px] ${open ? 'is-open' : ''}`}
              aria-haspopup="true"
              aria-expanded={open}
              aria-controls={`public-nav-${index}`}
              onClick={() => setOpenMenu((current) => (current === group.label ? null : group.label))}
              onFocus={() => show(group.label)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  close();
                  event.currentTarget.focus();
                }
              }}
            >
              {group.label}
              <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {open ? (
              <div
                id={`public-nav-${index}`}
                className={`landing-mega ${alignRight ? 'right-0' : 'left-0'}`}
                onMouseEnter={() => show(group.label)}
                onMouseLeave={hideSoon}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    close();
                  }
                }}
              >
                <div className="landing-mega__head">
                  <div>
                    <span className="landing-mega__eyebrow">{group.eyebrow}</span>
                    <Link to={group.to} className="landing-mega__title" onClick={close}>
                      {group.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                    <p>{group.blurb}</p>
                  </div>
                  <Link to="/app/terminal" className="landing-mega__terminal" onClick={close}>
                    Open terminal <ArrowRight className="h-3 w-3" aria-hidden />
                  </Link>
                </div>
                <div className={`landing-mega__grid ${group.links.length <= 4 ? 'is-compact' : ''}`}>
                  {group.links.map(([label, to, desc]) => (
                    <Link key={`${group.label}-${to}-${label}`} to={to} className="landing-mega__link" onClick={close}>
                      <span>
                        <b>{label}</b>
                        <small>{desc}</small>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

export function PublicMobileNav({ onNavigate, extraLinks = [], className = '' }) {
  const { pathname } = useLocation();
  const [openGroup, setOpenGroup] = useState(null);
  const close = () => {
    setOpenGroup(null);
    onNavigate?.();
  };

  useEffect(() => { setOpenGroup(null); }, [pathname]);

  return (
    <nav className={`flex flex-col gap-0.5 ${className}`} aria-label="Public mobile navigation">
      {NAV_GROUPS.map((group, index) => {
        const open = openGroup === group.label;
        return (
          <div key={group.label} className="landing-mobile-group">
            <button
              type="button"
              onClick={() => setOpenGroup(open ? null : group.label)}
              aria-expanded={open}
              aria-controls={`public-mobile-nav-${index}`}
              className={`landing-menu-link flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-colors ${open ? 'is-open' : ''}`}
            >
              <span>{group.label}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {open ? (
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
            ) : null}
          </div>
        );
      })}
      {extraLinks.map(({ label, href }) => (
        <a key={href} href={href} onClick={onNavigate} className="landing-menu-link block rounded-xl px-4 py-3 text-sm font-medium transition-colors">
          {label}
        </a>
      ))}
      <Link to="/contact" onClick={close} className="landing-menu-link block rounded-xl px-4 py-3 text-sm font-medium transition-colors">
        Contact
      </Link>
    </nav>
  );
}
