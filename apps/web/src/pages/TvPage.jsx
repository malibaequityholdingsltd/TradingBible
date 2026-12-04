import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MonitorPlay, Play, Pause, Volume2, VolumeX, Maximize, Minimize, ExternalLink, Radio, X, Loader2, ChevronLeft, ChevronRight, Lock, Crown, WifiOff, Clock, Bell, BellRing, ListVideo } from 'lucide-react';
import { API_SERVER_URL } from '@/lib/apiServerClient';
import { useI18n, localizeAd } from '@/lib/i18n';
import { useAuth } from '@/hooks/useAuth';
import { BrandName, TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { hardenEmbed, useLiveChannels, ytVideoEmbed, swapEmbedHost, youtubeEmbedUrl, localizeChannelHours } from '@/lib/liveChannels';
import { useLiveStatus } from '@/lib/useLiveStatus';
import { meetsPlan } from '@/lib/entitlements';
import YoutubePlayer from '@/components/YoutubePlayer';
import { EmptyState } from '@/components/ui-kit';
import ErrorBoundary from '@/components/ErrorBoundary';
import TvProviderGuide from '@/components/TvProviderGuide';

const DEFAULT_SETTINGS = {
  rotationSeconds: 12,
  autoOpenIntervalMinutes: 0,
  headerText: 'TradingBible TV',
  footerText: 'Advertise with TradingBible',
  advertiserEmail: 'ads@tradingbible.app',
};

const HIDE_UI_MS = 3500;

// Minimum time the "tuning in" loader stays up on every tune — channel hops
// read as deliberate retunes instead of flicker.
const TUNE_SPIN_MS = 3000;

export default function TvPage() {
  const { t, lang } = useI18n();
  const { user, isAuthed } = useAuth();
  const nav = useNavigate();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [ads, setAds] = useState([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uiHidden, setUiHidden] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [channelsOpen, setChannelsOpen] = useState(false);
  const [guideMode, setGuideMode] = useState('live'); // 'live' | 'providers'
  const [activeChannel, setActiveChannel] = useState(0);
  const [playChannel, setPlayChannel] = useState(null); // index into live channels, or null for ads rotation
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [minSpinDone, setMinSpinDone] = useState(false);
  const [bootDone, setBootDone] = useState(false);
  const [ytMuted, setYtMuted] = useState(true);
  const [ytStarted, setYtStarted] = useState(false);
  const [ytError, setYtError] = useState(false);
  const [ytBlocked, setYtBlocked] = useState(false);
  const [ytRetry, setYtRetry] = useState(0);
  const [ytApi, setYtApi] = useState(false);

  const liveChannels = useLiveChannels();
  const ytRef = useRef(null);
  // Direct-first playback + dead-desk memory (same chain as the widget:
  // confirmed-live video direct → endpoint fallback → auto-advance →
  // slate only when exhausted).
  const [useEndpoint, setUseEndpoint] = useState(false);
  const [altHost, setAltHost] = useState(false);
  const attemptsRef = useRef(new Set());
  const advanceTimer = useRef(null);
  // Self-retry: exhausted slates silently reset and remount every 30s.
  const retryTimerTv = useRef(null);
  const retryIdTv = useRef(null);
  const playChannelRef = useRef(playChannel);
  playChannelRef.current = playChannel;

  const openGuide = useCallback((mode = 'live') => {
    setGuideMode(mode);
    setChannelsOpen(true);
  }, []);

  const scheduleAutoRetryTv = useCallback(() => {
    clearTimeout(retryTimerTv.current);
    const id = String(liveChannels[playChannelRef.current]?.id || '');
    retryIdTv.current = id;
    retryTimerTv.current = setTimeout(() => {
      if (String(liveChannels[playChannelRef.current]?.id || '') !== retryIdTv.current) return;
      attemptsRef.current.clear();
      setUseEndpoint(false); setYtError(false); setYtBlocked(false); setFrameLoaded(false);
      setYtRetry((n) => n + 1);
    }, 30000);
  }, [liveChannels]);
  // Shared broadcast state (read-only here — the widget owns notifications).
  const { states: tvStates, liveOf, liveCount, bell, toggleBell, markConfirmed } = useLiveStatus(liveChannels);
  const playIsYoutube = playChannel !== null && /(youtube\.com|youtube-nocookie\.com|youtu\.be)/.test(`${liveChannels[playChannel]?.embedUrl || ''} ${liveChannels[playChannel]?.url || ''}`);
  // Resolve the playable embed URL once: probed live video wins, then the
  // channel's own embed URL, coerced so a watch/channel URL can never reach
  // an iframe raw (YouTube answers those with X-Frame-Options → blocked).
  const playBaseSrc = (() => {
    if (playChannel === null) return null;
    const cc = liveChannels[playChannel];
    if (!cc) return null;
    const probeVid = tvStates[cc.id]?.videoId;
    if (probeVid && !useEndpoint) return ytVideoEmbed(probeVid);
    return youtubeEmbedUrl(hardenEmbed(cc.embedUrl || '')) || youtubeEmbedUrl(cc.url || '');
  })();
  const playSrc = playBaseSrc && altHost ? swapEmbedHost(playBaseSrc) : playBaseSrc;

  const toggleYtSound = useCallback(() => {
    try {
      const p = ytRef.current;
      if (!p) return;
      if (p.isMuted()) { p.unMute(); p.setVolume(100); setYtMuted(false); }
      else { p.mute(); setYtMuted(true); }
    } catch { /* noop */ }
  }, []);

  // Auto-sound: the channel tap's user activation is still valid when the
  // player API attaches — sound starts with the picture, no second tap.
  const tryAutoTvSound = useCallback(() => {
    try {
      const ua = navigator.userActivation;
      if (!ua || (!ua.isActive && !ua.hasBeenActive)) return;
      const p = ytRef.current;
      if (!p || typeof p.unMute !== 'function') return;
      if (typeof p.isMuted === 'function' && !p.isMuted()) { setYtMuted(false); return; }
      p.unMute();
      if (typeof p.setVolume === 'function') p.setVolume(100);
      setYtMuted(false);
    } catch { /* stays muted */ }
  }, []);

  useEffect(() => { setYtMuted(true); setYtStarted(false); setYtError(false); setYtBlocked(false); setYtRetry(0); setYtApi(false); setUseEndpoint(false); setAltHost(false); return () => { clearTimeout(advanceTimer.current); clearTimeout(retryTimerTv.current); }; }, [playChannel]);

  // Tuning-in spin: restart the minimum-spin clock on every tune (channel
  // switch, retry, endpoint fallback) and once for the boot screen.
  const tuneTimer = useRef(null);
  const bootTimer = useRef(null);
  useEffect(() => {
    setMinSpinDone(false);
    clearTimeout(tuneTimer.current);
    tuneTimer.current = setTimeout(() => setMinSpinDone(true), TUNE_SPIN_MS);
    return () => clearTimeout(tuneTimer.current);
  }, [playChannel, ytRetry, useEndpoint, altHost]);
  useEffect(() => {
    bootTimer.current = setTimeout(() => setBootDone(true), TUNE_SPIN_MS);
    return () => clearTimeout(bootTimer.current);
  }, []);

  // Channel entitlements: the Bloomberg desk plays for everyone (top of
  // funnel, even logged out); higher desks need their plan, and logged-out
  // viewers are sent to sign in first.
  const canWatch = useCallback((c) => {
    if (!c?.plan || c.plan === 'pro') return true;
    return meetsPlan(user, c.plan);
  }, [user]);

  const goUpgrade = useCallback((c) => {
    if (!isAuthed) nav('/login');
    else nav('/pricing');
  }, [isAuthed, nav]);

  // Play a live channel full-stage inside the TV (no new tab, no login).
  // A manual tune closes the guide. Background auto-advance passes
  // closeGuide:false so a dead player can never yank a member out of the
  // provider directory while they are reading it.
  const playLiveChannel = useCallback((i, options = {}) => {
    if (typeof i !== 'number' || i < 0 || i >= liveChannels.length) return;
    const c = liveChannels[i];
    if (c && !canWatch(c)) { goUpgrade(c); return; }
    attemptsRef.current.clear();
    setActiveChannel(i);
    setPlayChannel(i);
    if (options.closeGuide !== false) setChannelsOpen(false);
    setFrameLoaded(false);
  }, [canWatch, goUpgrade, liveChannels]);

  const exitLiveChannel = useCallback(() => {
    setPlayChannel(null);
  }, []);

  // Deep-link support: /tv?channel=<id> (used by global search) auto-plays that desk
  const location = useLocation();
  useEffect(() => {
    try {
      const id = new URLSearchParams(location.search).get('channel');
      if (!id) return;
      const idx = liveChannels.findIndex((c) => String(c.id) === String(id));
      if (idx >= 0) playLiveChannel(idx);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dead-desk chain (mirrors the widget): confirmed-live video direct →
  // auto-advance to the next playable desk → slate only when exhausted.
  // Advance priority: confirmed-live, then unchecked, then off-air last.
  const findNextPlayableTv = useCallback((from) => {
    const tried = attemptsRef.current;
    for (let pass = 0; pass < 3; pass++) {
      for (let k = 1; k <= liveChannels.length; k++) {
        const i = (from + k) % liveChannels.length;
        const cc = liveChannels[i];
        if (!cc || !canWatch(cc) || tried.has(String(cc.id))) continue;
        const st = liveOf(cc);
        if (pass === 0 && st !== true) continue;
        if (pass === 1 && st === false) continue;
        return i;
      }
    }
    return -1;
  }, [liveChannels, canWatch, tvStates]);

  const handleStreamErrorTv = useCallback((blocked) => {
    const cc = playChannel !== null ? liveChannels[playChannel] : null;
    const id = cc ? String(cc.id) : '';
    const probeVid = (id && tvStates[id]?.videoId) || null;
    if (probeVid && !useEndpoint) {
      setUseEndpoint(true);
      setYtError(false); setYtBlocked(false); setFrameLoaded(false);
      return;
    }
    // Same video, alternate YouTube host — networks and blockers often
    // refuse one host while the other plays. Tried once per channel.
    if (!altHost) {
      setAltHost(true);
      setYtError(false); setYtBlocked(false); setFrameLoaded(false);
      return;
    }
    if (id) attemptsRef.current.add(id);
    const next = findNextPlayableTv(playChannel ?? 0);
    if (next >= 0) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => playLiveChannel(next, { closeGuide: false }), 1200);
    } else if (blocked) {
      setYtBlocked(true);
      scheduleAutoRetryTv();
    } else {
      setYtError(true);
      scheduleAutoRetryTv();
    }
  }, [playChannel, liveChannels, useEndpoint, altHost, tvStates, findNextPlayableTv, playLiveChannel, scheduleAutoRetryTv]);

  // Autoplay on load: /tv opens straight into the best desk
  // (live → 24/7 → first unlocked) — motion with zero taps.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || playChannel !== null || !liveChannels.length) return;
    autoStarted.current = true;
    const live = liveChannels.findIndex((cc) => liveOf(cc) === true && canWatch(cc));
    const clock = live >= 0 ? live : liveChannels.findIndex((cc) => cc.roundTheClock && canWatch(cc));
    const idx = clock >= 0 ? clock : liveChannels.findIndex((cc) => canWatch(cc));
    if (idx >= 0) playLiveChannel(idx);
  }, [liveChannels, playChannel, canWatch, playLiveChannel]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const timerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_SERVER_URL}/ads`);
        if (!res.ok) throw new Error('failed to load feed');
        const data = await res.json();
        if (cancelled) return;
        setSettings({ ...DEFAULT_SETTINGS, ...(data.settings || {}) });
        setAds(Array.isArray(data.ads) ? data.ads : []);
      } catch {
        if (!cancelled) setError(t('tv.unavailable'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const ad = ads.length > 0 ? ads[index % ads.length] : null;
  const lad = ad ? localizeAd(ad, lang) : null;

  useEffect(() => {
    if (paused || ads.length === 0 || playChannel !== null) return;
    const seconds = Math.max(4, Math.min(60, Number(settings.rotationSeconds) || 12));
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % ads.length);
    }, seconds * 1000);
    return () => clearInterval(timerRef.current);
  }, [paused, ads.length, settings.rotationSeconds, playChannel]);

  useEffect(() => {
    if (!ad || muted) return;
    fetch(`${API_SERVER_URL}/ads/${encodeURIComponent(ad.id)}/view`, { method: 'POST' }).catch(() => {});
  }, [index, ad, muted]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (paused) el.pause();
    else { el.play().catch(() => {}); }
    el.muted = muted;
  }, [paused, muted, ad]);

  useEffect(() => {
    setDetailsOpen(false);
  }, [index]);

  useEffect(() => {
    if (!channelsOpen || guideMode !== 'live') return undefined;
    const cols = window.innerWidth >= 640 ? 2 : 1;
    const onKey = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveChannel((a) => Math.min(a + cols, liveChannels.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveChannel((a) => Math.max(a - cols, 0)); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setActiveChannel((a) => Math.min(a + 1, liveChannels.length - 1)); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setActiveChannel((a) => Math.max(a - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); playLiveChannel(activeChannel); }
      else if (e.key === 'Escape') { setChannelsOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [channelsOpen, guideMode, activeChannel, playLiveChannel, liveChannels.length]);

  // Keep the keyboard-selected channel visible.
  useEffect(() => {
    if (!channelsOpen || guideMode !== 'live') return undefined;
    document.querySelector(`[data-chidx="${activeChannel}"]`)?.scrollIntoView({ block: 'nearest' });
    return undefined;
  }, [channelsOpen, guideMode, activeChannel]);

  const wakeUi = useCallback(() => {
    setUiHidden(false);
    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setUiHidden(true), HIDE_UI_MS);
  }, []);

  useEffect(() => {
    wakeUi();
    window.addEventListener('mousemove', wakeUi);
    window.addEventListener('touchstart', wakeUi, { passive: true });
    const onKey = (e) => {
      if (e.code === 'Space') { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'm' || e.key === 'M') setMuted((m) => !m);
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      else if (e.key === 'ArrowRight' && !channelsOpen && ads.length > 1) setIndex((i) => (i + 1) % ads.length);
      else if (e.key === 'ArrowLeft' && !channelsOpen && ads.length > 1) setIndex((i) => (i - 1 + ads.length) % ads.length);
    };
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('mousemove', wakeUi);
      window.removeEventListener('touchstart', wakeUi);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
      clearTimeout(hideTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ads.length, wakeUi, channelsOpen]);

  const openAd = () => {
    if (!ad?.linkUrl) return;
    fetch(`${API_SERVER_URL}/ads/${encodeURIComponent(ad.id)}/click`, { method: 'POST' }).catch(() => {});
    window.open(ad.linkUrl, '_blank', 'noopener');
  };

  // Minimize: hand the live channel to the floating widget and leave the
  // full-screen page — the stream keeps playing in the mini player while
  // the user browses the app. Id-based so guide reorders never retarget it.
  const minimizeTv = useCallback(() => {
    try {
      if (playChannel !== null) {
        localStorage.setItem('tb:tv-minimized', JSON.stringify({ id: liveChannels[playChannel]?.id, at: Date.now() }));
      }
    } catch { /* ignore */ }
    if (window.history.length > 1) nav(-1);
    else nav(isAuthed ? '/app' : '/');
  }, [playChannel, liveChannels, nav, isAuthed]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const seconds = Math.max(4, Math.min(60, Number(settings.rotationSeconds) || 12));

  if (loading || !bootDone) {
    return (
      <div data-force-dark className="tb-tv-stage tv-stage-text flex min-h-screen items-center justify-center bg-[#0a0a0f]">
        <div className="flex flex-col items-center gap-5">
          <div className="relative">
            <div className="absolute -inset-6 animate-ping rounded-full border border-[#d4af37]/20" />
            <img src={TRADINGBIBLE_LOGO} alt="TradingBible" className="h-16 w-16 rounded-2xl object-contain" onError={e => { e.currentTarget.style.display = 'none'; }} />
          </div>
          <div className="text-xs tracking-[0.35em] text-[#d4af37] uppercase">{t('tv.tuning')}</div>
        </div>
      </div>
    );
  }

  return (
    <div data-force-dark className="tb-tv-stage tv-stage-text tb-enter relative flex h-[100dvh] flex-col overflow-hidden bg-[#0a0a0f] text-[#f5f5f7]" onClick={wakeUi}>
      {/* ── Full-bleed stage: live channel or ads rotation ────────── */}
      {playChannel !== null ? (
        <ErrorBoundary
          fallback={
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#07070a] p-6 text-center">
              <p className="font-semibold text-[#f5f5f7]">This player hit a snag</p>
              <button onClick={() => { setPlayChannel(null); openGuide('live'); }} className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-6 text-sm font-bold text-[#0a0a0f]">
                Back to guide
              </button>
            </div>
          }
        >
        <div key={liveChannels[playChannel].id} className="absolute inset-0 bg-black">
          {(!frameLoaded || !minSpinDone) && (
            <div className="absolute inset-0 grid place-items-center">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-[#d4af37]" />
                <span className="text-xs tracking-[0.25em] text-[#d4af37] uppercase">Tuning in…</span>
              </div>
            </div>
          )}
          {playIsYoutube ? (
            playSrc ? (
            <YoutubePlayer
              key={`yt-${playChannel}-${tvStates[liveChannels[playChannel]?.id]?.videoId || 'live'}-${useEndpoint ? 'ep' : 'd'}-${altHost ? 'alt' : 'main'}-${ytRetry}`}
              src={playSrc}
              title={liveChannels[playChannel].title}
              ref={ytRef}
              onPlaying={(ok, proven) => { if (ok) { setFrameLoaded(true); setYtStarted(true); if (proven) markConfirmed(liveChannels[playChannel]?.id); } else { handleStreamErrorTv(false); } }}
              onBlocked={() => handleStreamErrorTv(true)}
              onApiReady={(ready) => { setYtApi(!!ready); if (ready) tryAutoTvSound(); }}
              onLoaded={() => setFrameLoaded(true)}
            />
            ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#07070a] p-6 text-center">
              <Radio className="h-8 w-8 text-[#6e6e73]" />
              <p className="font-semibold text-[#f5f5f7]">This desk is off-air right now</p>
              <p className="max-w-sm text-sm text-[#8e8e93]">Live shows run at set hours — pick a desk with a LIVE badge in the guide.</p>
              <div className="mt-1 flex items-center gap-2">
                <button onClick={() => openGuide('live')} className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-6 text-sm font-bold text-[#0a0a0f] transition hover:opacity-90">
                  Back to guide
                </button>
                <a href={liveChannels[playChannel]?.url} target="_blank" rel="noopener noreferrer" className="min-h-[44px] rounded-xl border border-[#d4af37]/30 px-6 py-3 text-sm font-bold text-[#d4af37] transition hover:bg-[#d4af37]/10">
                  Open on YouTube
                </a>
              </div>
            </div>
            )
          ) : (
            <iframe
              src={hardenEmbed(liveChannels[playChannel].embedUrl || liveChannels[playChannel].url)}
              title={liveChannels[playChannel].title}
              className="absolute inset-0 h-full w-full border-0"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              onLoad={() => setFrameLoaded(true)}
            />
          )}
          {playIsYoutube && ytBlocked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#07070a] p-6 text-center">
              <WifiOff className="h-8 w-8 text-[#6e6e73]" />
              <p className="font-semibold text-[#f5f5f7]">Can't reach YouTube</p>
              <p className="max-w-sm text-sm leading-relaxed text-[#8e8e93]">Your network is blocking youtube.com — check connection, VPN, ad-blocker or region restrictions, then try again.</p>
              <p className="text-[10px] uppercase tracking-wider text-[#6e6e73]">Retrying automatically…</p>
              <button onClick={() => { attemptsRef.current.clear(); setUseEndpoint(false); setAltHost(false); setYtBlocked(false); setYtError(false); setFrameLoaded(false); setYtRetry((n) => n + 1); }} className="mt-1 min-h-[44px] rounded-xl border border-[#d4af37]/30 px-6 text-sm font-bold text-[#d4af37] transition hover:bg-[#d4af37]/10">
                Try again
              </button>
              <a href={liveChannels[playChannel]?.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#8e8e93] hover:text-[#d4af37] hover:underline">
                Open on YouTube instead
              </a>
            </div>
          )}
          {playIsYoutube && ytError && !ytBlocked && !ytStarted && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#07070a] p-6 text-center">
              <Radio className="h-8 w-8 text-[#6e6e73]" />
              <p className="font-semibold text-[#f5f5f7]">This desk is off-air right now</p>
              <p className="max-w-sm text-sm text-[#8e8e93]">Live shows run at set hours — pick a desk with a LIVE badge in the guide.</p>
              <div className="mt-1 flex items-center gap-2">
                <button onClick={() => { attemptsRef.current.clear(); setUseEndpoint(false); setAltHost(false); setYtError(false); setFrameLoaded(false); setYtRetry((n) => n + 1); }} className="min-h-[44px] rounded-xl border border-[#d4af37]/30 px-6 text-sm font-bold text-[#d4af37] transition hover:bg-[#d4af37]/10">
                  Try again
                </button>
                <button onClick={() => openGuide('live')} className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-6 text-sm font-bold text-[#0a0a0f] transition hover:opacity-90">
                  All channels
                </button>
              </div>
              <p className="max-w-sm text-xs text-[#6e6e73]">Tip: tap the bell in the guide — we'll ping you the moment a desk goes live.</p>
              <p className="text-[10px] uppercase tracking-wider text-[#6e6e73]">Retrying automatically…</p>
            </div>
          )}
          {/* No-touch shield — always on from the first frame: no tap on the
              video can pause or start it, or open suggestions. Fully
              automatic; controls live above. Hidden while a slate shows so
              its buttons stay tappable. */}
          {!ytBlocked && !ytError && <div aria-hidden className="absolute inset-0 bg-transparent" />}
          {/* Floating transport — sound centered, channel steppers by the sides */}
          <div className={`pointer-events-none absolute inset-x-0 bottom-20 z-10 flex items-center justify-center gap-3 transition-all duration-500 ${uiHidden ? 'translate-y-4 opacity-0' : 'translate-y-0 opacity-100'}`}>
            <button onClick={() => playLiveChannel((playChannel - 1 + liveChannels.length) % liveChannels.length)} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-black/60 text-[#f5f5f7] backdrop-blur-md transition-colors hover:bg-black/80 hover:text-[#d4af37]" aria-label="Previous channel" title="Previous channel">
              <ChevronLeft className="h-5 w-5" />
            </button>
            {playIsYoutube && ytApi && (
              <button onClick={toggleYtSound} className="btn-sheen tb-attn pointer-events-auto flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#0a0a0f] shadow-[0_4px_16px_rgba(212,175,55,0.35)] backdrop-blur-sm transition hover:opacity-95 active:scale-95" aria-label={ytMuted ? 'Unmute' : 'Mute'}>
                {ytMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                {ytMuted ? 'Tap for sound' : 'Tap to play'}
              </button>
            )}
            <button onClick={() => playLiveChannel((playChannel + 1) % liveChannels.length)} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-black/60 text-[#f5f5f7] backdrop-blur-md transition-colors hover:bg-black/80 hover:text-[#d4af37]" aria-label="Next channel" title="Next channel">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
        </ErrorBoundary>
      ) : error ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6">
          <EmptyState icon={MonitorPlay} title={error} />
        </div>
      ) : !ad ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6">
          <EmptyState icon={MonitorPlay} title={t('tv.noLive')} sub={t('tv.checkBack')} />
        </div>
      ) : (
        <div key={ad.id} className="absolute inset-0">
          {ad.videoUrl ? (
            <video
              ref={videoRef}
              src={ad.videoUrl}
              className="h-full w-full object-cover"
              autoPlay muted={muted} loop playsInline
            />
          ) : ad.imageUrl ? (
            <img src={ad.imageUrl} alt="" className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = 'none'; }} />
          ) : null}
          <div className="absolute inset-0 bg-black/10" />
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to bottom, rgba(5,5,7,0.82) 0%, rgba(5,5,7,0.25) 22%, rgba(5,5,7,0) 45%, rgba(5,5,7,0.55) 78%, rgba(5,5,7,0.94) 100%)' }}
          />
          <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 220px rgba(5,5,7,0.75)' }} />
        </div>
      )}

      {/* ── Brand + quick nav pills ──────────────────────────────────
          Company name rides left (home), Dashboard sits beside
          All channels on the right. The floating TV widget keeps
          its own buttons — untouched. */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--header-h)+10px)] z-30 flex items-start justify-between gap-2 px-4">
        <button
          onClick={() => nav(isAuthed ? '/app' : '/')}
          className="tv-pill pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-black/60 py-2 pl-2.5 pr-3.5 text-xs font-black tracking-tight text-[#f5f5f7] backdrop-blur-md transition hover:border-[#d4af37]/50"
          aria-label="TradingBible home"
          title="TradingBible home"
        >
          <img src={TRADINGBIBLE_LOGO} alt="" aria-hidden className="h-5 w-5 object-contain" onError={e => { e.currentTarget.style.display = 'none'; }} />
          <span><BrandName name="TradingBible" /><span className="font-semibold text-[#8e8e93]"> TV</span></span>
        </button>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => nav(isAuthed ? '/app' : '/')}
            className="tv-pill flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 py-2 pl-2.5 pr-3.5 text-xs font-bold text-[#f5f5f7] backdrop-blur-md transition hover:border-[#d4af37]/50 hover:text-[#d4af37]"
            aria-label="Back to dashboard"
            title="Back to dashboard"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
          {!channelsOpen && (
            <>
              <button
                onClick={() => openGuide('providers')}
                className="tv-pill flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 py-2 pl-2.5 pr-3.5 text-xs font-bold text-[#f5f5f7] backdrop-blur-md transition hover:border-[#d4af37]/50 hover:text-[#d4af37] sm:pl-3.5 sm:pr-2.5"
                aria-label="TV providers"
                title="TV providers"
              >
                <span className="hidden sm:inline">Providers</span>
                <ListVideo className="h-4 w-4" />
              </button>
              <button
                onClick={() => openGuide('live')}
                className="tv-pill flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 py-2 pl-3.5 pr-2.5 text-xs font-bold text-[#f5f5f7] backdrop-blur-md transition hover:border-[#d4af37]/50 hover:text-[#d4af37]"
                aria-label="All channels"
                title="All channels"
              >
                <span className="hidden sm:inline">All channels</span>
                <Radio className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Content ──────────────────────────────────────────────── */}
      {ad && playChannel === null && (
        <main className="tv-stage-text relative z-10 flex flex-1 flex-col justify-end px-6 pb-10 sm:px-12">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              {ad.logoUrl && (
                <img src={ad.logoUrl} alt="" className="h-14 w-14 rounded-2xl bg-white/95 object-contain p-1.5 ring-1 ring-[#d4af37]/40" onError={e => { e.currentTarget.style.display = 'none'; }} />
              )}
              <span className="text-xs font-bold uppercase tracking-[0.3em] text-[#f0d675]">{ad.brand || t('tv.featured')}</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold leading-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)] sm:text-5xl" style={{ color: ad.accent || '#f5f5f7' }}>
              {lad.title}
            </h1>
            {lad.headline && (
              <p className="mt-3 max-w-xl text-base leading-relaxed text-[#f5f5f7] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-lg">{lad.headline}</p>
            )}
            {lad.snippet && (
              <>
                <button onClick={() => setDetailsOpen((o) => !o)} className="mt-2 text-xs font-semibold uppercase tracking-wider text-[#d4af37] hover:underline">
                  {detailsOpen ? t('tv.hideDetails') : t('tv.showDetails')}
                </button>
                {detailsOpen && (
                  <p className="mt-2 max-w-xl whitespace-pre-line rounded-xl bg-black/50 p-4 text-sm leading-relaxed text-[#c7c7cc] backdrop-blur-sm">{lad.snippet}</p>
                )}
              </>
            )}
            {ad.linkUrl && (
              <button onClick={openAd} className="mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-[#0a0a0f] shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-transform hover:scale-[1.03]" style={{ background: ad.accent || '#d4af37' }}>
                {lad.cta || t('tv.learnMore')} <ExternalLink className="h-4 w-4" />
              </button>
            )}
          </div>
        </main>
      )}

      {/* ── Live channel guide (Bloomberg live desks) ─────────────── */}
      {channelsOpen && (
        <div className="tv-guide-overlay overlay-pop absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040406]/80 p-3 backdrop-blur-xl sm:p-6" onClick={() => setChannelsOpen(false)}>
          <div className="tv-guide-card sheen-panel relative flex max-h-[86dvh] w-full max-w-4xl flex-1 flex-col overflow-hidden rounded-3xl border border-[#d4af37]/20 bg-[#0b0b10]/95 p-5 shadow-[0_32px_100px_rgba(0,0,0,0.8)] sm:p-7" onClick={(e) => e.stopPropagation()}>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#d4af37]/70 to-transparent" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/25 bg-[#d4af37]/[0.07] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#d4af37]">
                  {guideMode === 'live' ? <Radio className="h-3.5 w-3.5" /> : <ListVideo className="h-3.5 w-3.5" />}
                  {guideMode === 'live' ? 'Live TV guide' : 'TV directory'}
                </div>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#f5f5f7] sm:text-3xl">
                  {guideMode === 'live' ? 'All channels' : t('tv.providersTitle', null, 'TV providers')}
                </h2>
                <p className="mt-1.5 text-xs text-[#8e8e93]">
                  {guideMode === 'live'
                    ? <>Plays right here on TradingBible TV · <span className="font-mono">↑↓←→</span> browse · <span className="font-mono">Enter</span> watch</>
                    : t('tv.providersSub', null, 'Satellite, digital, free-to-air and streaming services — availability varies by country, package and date.')}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {guideMode === 'live' && (
                  <button onClick={toggleBell} title={bell ? 'Live alerts on — tap to mute' : 'Notify me when a desk goes live'} aria-label="Toggle go-live alerts" className={`grid h-10 w-10 place-items-center rounded-full backdrop-blur-sm transition-colors ${bell ? 'bg-[#d4af37] text-[#0a0a0f]' : 'bg-black/50 text-[#f5f5f7] hover:bg-black/70'}`}>
                    {bell ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                  </button>
                )}
                <button onClick={() => setChannelsOpen(false)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/50 text-[#f5f5f7] backdrop-blur-sm transition-colors hover:bg-black/70" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex w-full shrink-0 items-center gap-1 rounded-full border border-white/[0.07] bg-black/30 p-1">
              <button
                onClick={() => setGuideMode('live')}
                aria-pressed={guideMode === 'live'}
                className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[11px] font-bold transition-all ${guideMode === 'live' ? 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}
              >
                <Radio className="h-3.5 w-3.5" /> {t('tv.liveDesks', null, 'Live desks')}
              </button>
              <button
                onClick={() => setGuideMode('providers')}
                aria-pressed={guideMode === 'providers'}
                className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[11px] font-bold transition-all ${guideMode === 'providers' ? 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}
              >
                <ListVideo className="h-3.5 w-3.5" /> {t('tv.providers', null, 'Providers & streaming')}
              </button>
            </div>

            {guideMode === 'live' && bell && (
              <p className="mt-2 text-xs text-[#8e8e93]">Alerts on — we'll ping you the moment an off-air desk goes live.</p>
            )}
            {guideMode === 'live' ? (
            <div className="no-scrollbar scroll-contain mt-4 grid flex-1 content-start gap-2.5 overflow-y-auto pb-2 sm:grid-cols-2">
              {liveChannels.map((c, ci) => {
                const locked = !canWatch(c);
                const st = liveOf(c);
                const liveTitle = st === true ? tvStates[c.id]?.title || null : null;
                return (
                <button
                  key={c.id}
                  data-chidx={ci}
                  onClick={() => playLiveChannel(ci)}
                  onMouseEnter={() => setActiveChannel(ci)}
                  className={`tv-guide-row group flex items-center gap-3.5 rounded-2xl border p-4 text-left backdrop-blur-md transition-all duration-200 hover:translate-x-1 ${st === true ? 'tv-live-row border-[#e50914]/50 bg-gradient-to-r from-[#e50914]/[0.12] to-transparent shadow-[0_0_28px_rgba(229,9,20,0.18)]' : ci === activeChannel ? 'tv-guide-row-active border-[#d4af37]/60 bg-[#d4af37]/[0.08]' : 'border-white/[0.07] bg-white/[0.02] hover:border-[#d4af37]/45 hover:bg-[#d4af37]/[0.06]'} ${st === false ? 'opacity-60' : ''}`}
                >
                  <span className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${st === true ? 'bg-[#e50914]/15 text-[#ff5a62]' : 'bg-[#d4af37]/12 text-[#d4af37]'}`}>
                    {locked ? <Lock className="h-4 w-4" /> : <Radio className="h-4 w-4" />}
                    {st === true && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-[#07070a] bg-[#e50914]" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="block truncate text-[15px] font-bold text-[#f5f5f7]">{c.title}</span>
                      {st === true && <span className="shrink-0 rounded-full bg-[#e50914] px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-white">Live</span>}
                      {st === false && <span className="shrink-0 rounded-full bg-white/8 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-[#8e8e93]">Off-air</span>}
                      {c.isNew && <span className="shrink-0 rounded-full bg-[#d4af37] px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-[#0a0a0f]">New</span>}
                      {c.roundTheClock && st !== true && <span className="shrink-0 rounded-full bg-emerald-400/15 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-emerald-400">24/7</span>}
                      {locked && <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/8 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-[#d4af37]"><Crown className="h-2.5 w-2.5" />{c.plan}</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[#8e8e93]" title={liveTitle || undefined}>{locked ? (isAuthed ? 'Upgrade to unlock this desk' : 'Sign in to unlock this desk') : liveTitle || (st === false ? 'Off-air — tap to retry' : c.blurb)}</span>
                    {!c.roundTheClock && c.hours && st !== true && (
                      <span className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6e6e73]"><Clock className="h-3 w-3 shrink-0" /> Typically live: {localizeChannelHours(c)}</span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#c7c7cc]">{c.desk}</span>
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#d4af37]/12 text-[#d4af37] transition group-hover:bg-[#d4af37] group-hover:text-[#0a0a0f]">
                      <Play className="h-3.5 w-3.5" />
                    </span>
                  </span>
                </button>
                );
              })}
            </div>
            ) : (
              <TvProviderGuide />
            )}
          </div>
        </div>
      )}

      {/* ── Widget shortcut (bottom-left): leave the page, continue in the floating TV.
          The floating widget is intentionally hidden on phones, so this
          shortcut is desktop/tablet-only. */}
      <div className="fixed bottom-4 left-4 z-30 hidden items-center gap-2 sm:flex">
        <button
          onClick={() => {
            try {
              const id = playChannel !== null ? liveChannels[playChannel]?.id : undefined;
              localStorage.setItem('tb:tv-minimized', JSON.stringify({ id, expanded: true, at: Date.now() }));
            } catch { /* ignore */ }
            nav('/app');
          }}
          aria-label="Continue in TV widget zoomed big" title="TV widget — zoom big"
          className="grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/30 bg-black/60 text-[#f5f5f7] backdrop-blur-md transition hover:border-[#d4af37]/60 hover:text-[#d4af37]"
        >
          <Maximize className="h-5 w-5" />
        </button>
        <button
          onClick={() => {
            try {
              const id = playChannel !== null ? liveChannels[playChannel]?.id : undefined;
              localStorage.setItem('tb:tv-minimized', JSON.stringify({ id, expanded: false, at: Date.now() }));
            } catch { /* ignore */ }
            nav('/app');
          }}
          aria-label="Continue in TV widget zoomed small" title="TV widget — zoom small"
          className="grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/30 bg-black/60 text-[#f5f5f7] backdrop-blur-md transition hover:border-[#d4af37]/60 hover:text-[#d4af37]"
        >
          <Minimize className="h-5 w-5" />
        </button>
      </div>

      {/* ── Bottom bar ───────────────────────────────────────────── */}
      <footer
        className={`relative z-10 mt-auto shrink-0 bg-transparent px-5 pb-2 pt-4 transition-all duration-500 sm:px-8 ${uiHidden ? 'translate-y-full opacity-0' : 'translate-y-0 opacity-100'}`}
      >
        {playChannel !== null ? (
            <div className="mx-auto flex max-w-none items-center justify-center gap-3">
              <span className="flex min-w-0 max-w-full items-center gap-2 truncate rounded-full border border-white/10 bg-black/60 px-4 py-2 text-[11px] font-semibold text-[#f5f5f7] backdrop-blur-md">
                <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#e50914]" />
                <span className="truncate">LIVE TV · {liveChannels[playChannel].title}</span>
              </span>
            </div>
        ) : (
          <div className="mx-auto flex max-w-none flex-col gap-3">
            <div className="flex items-center justify-between text-[11px] text-[#8e8e93]">
              <span className="truncate">{settings.footerText && settings.footerText !== 'Advertise with TradingBible' ? settings.footerText : t('tv.advertise')}</span>
              <span className="hidden rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] tracking-widest text-[#d4af37] backdrop-blur-sm sm:inline">{index + 1} / {ads.length}</span>
            </div>
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                key={`${ad?.id}-${index}`}
                className="tv-progress h-full rounded-full bg-gradient-to-r from-[#d4af37] to-[#f0d675]"
                style={{ animationDuration: `${seconds}s`, animationPlayState: paused ? 'paused' : 'running' }}
              />
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}
