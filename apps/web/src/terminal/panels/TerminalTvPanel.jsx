import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink, Loader2, Lock, MonitorPlay, Pause, Play, Radio, RefreshCw,
  Volume2, VolumeX,
} from 'lucide-react';
import YoutubePlayer from '@/components/YoutubePlayer';
import { useAuth } from '@/hooks/useAuth';
import { meetsPlan } from '@/lib/entitlements';
import {
  hardenEmbed, swapEmbedHost, useLiveChannels, ytVideoEmbed,
} from '@/lib/liveChannels';
import { useLiveStatus } from '@/lib/useLiveStatus';

/**
 * TradingBible TV inside the terminal.
 *
 * The desk tab is a real live-channel viewer, not a link card. It uses the
 * same provider embeds and live-status probes as /tv, keeps the stream
 * running while the trader switches chart tabs, and never autoplays above
 * the chart without a mute control.
 */
export default function TerminalTvPanel({ fill = false }) {
  const channels = useLiveChannels();
  const { states, liveOf, liveCount } = useLiveStatus(channels);
  const { user, isAuthed } = useAuth();
  const playerRef = useRef(null);
  const [activeId, setActiveId] = useState('');
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [altHost, setAltHost] = useState(false);

  const canWatch = (channel) => {
    if (!channel?.plan || channel.plan === 'pro') return true;
    return meetsPlan(user, channel.plan);
  };
  const available = (Array.isArray(channels) ? channels : []).filter(canWatch);
  const active = available.find((channel) => String(channel.id) === String(activeId)) || available[0] || null;
  const liveState = active ? states?.[active.id] : null;
  const videoId = liveState?.videoId || null;
  const rawEmbed = videoId ? ytVideoEmbed(videoId) : (active?.embedUrl || '');
  const embed = hardenEmbed(altHost && rawEmbed ? swapEmbedHost(rawEmbed) : rawEmbed);

  useEffect(() => {
    if (!available.length) return;
    if (!available.some((channel) => String(channel.id) === String(activeId))) {
      setActiveId(String(available[0].id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channels.length, user?.plan]);

  useEffect(() => {
    setBlocked(false);
    setFailed(false);
    setAltHost(false);
    setMuted(true);
    setPlaying(true);
  }, [activeId]);

  const setMute = (next) => {
    setMuted(next);
    try {
      if (next) playerRef.current?.mute?.();
      else playerRef.current?.unMute?.();
    } catch { /* player not ready yet */ }
  };

  const retry = () => {
    setBlocked(false);
    setFailed(false);
    setAltHost(true);
  };

  return (
    <div className={`flex min-h-0 flex-col gap-2 ${fill ? 'h-full' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/20 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
            <MonitorPlay className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#d4af37]">TradingBible TV</span>
            <strong className="block truncate text-[12px] text-[#f5f5f7]">
              {active?.title || 'Live market desks'}
            </strong>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[#8e8e93]">
            <Radio className={`h-3 w-3 ${liveCount ? 'text-emerald-400' : 'text-[#636366]'}`} /> {liveCount} live
          </span>
          <button
            type="button"
            onClick={() => {
              if (playing) playerRef.current?.pauseVideo?.();
              else playerRef.current?.playVideo?.();
              setPlaying(!playing);
            }}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-[#8e8e93] transition hover:border-[#d4af37]/40 hover:text-[#f5f5f7]"
            title={playing ? 'Pause TV' : 'Play TV'}
            aria-label={playing ? 'Pause TV' : 'Play TV'}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMute(!muted)}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-[#8e8e93] transition hover:border-[#d4af37]/40 hover:text-[#f5f5f7]"
            title={muted ? 'Unmute TV' : 'Mute TV'}
            aria-label={muted ? 'Unmute TV' : 'Mute TV'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <Link
            to="/tv"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d4af37]/25 px-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#d4af37] transition hover:bg-[#d4af37]/10"
            title="Open the full TV guide"
          >
            Full guide <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className={`relative min-h-[220px] flex-1 overflow-hidden rounded-lg border border-white/10 bg-black ${fill ? '' : 'aspect-video'}`}>
        {active && embed && !blocked && !failed ? (
          <YoutubePlayer
            key={`${active.id}-${altHost ? 'alt' : 'main'}`}
            ref={playerRef}
            src={embed}
            title={active.title || 'TradingBible TV live channel'}
            onPlaying={(ok) => { setBlocked(false); setFailed(false); setPlaying(Boolean(ok)); }}
            onPlayingChange={setPlaying}
            onBlocked={() => setBlocked(true)}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_25%,rgba(212,175,55,0.12),transparent_55%)] px-6 text-center">
            <div className="max-w-sm">
              {active && !canWatch(active) ? <Lock className="mx-auto mb-3 h-7 w-7 text-[#d4af37]" /> : <MonitorPlay className="mx-auto mb-3 h-7 w-7 text-[#d4af37]" />}
              <p className="text-sm font-bold text-[#f5f5f7]">
                {blocked ? 'This provider is blocked on your network.' : failed ? 'The live player did not start.' : active ? 'This desk is off air right now.' : 'No channel is available.'}
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-[#8e8e93]">
                TradingBible frames each provider's own player. It does not rebroadcast or host the stream. Try the alternate host, open the provider, or choose another desk below.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {active && (
                  <button type="button" onClick={retry} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d4af37]/30 px-3 text-[10px] font-bold text-[#d4af37]">
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                )}
                {active?.url ? (
                  <a href={active.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-bold text-[#c7c7cc]">
                    Open provider <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
                {!isAuthed ? <Link to="/login" className="inline-flex h-8 items-center rounded-lg bg-[#d4af37] px-3 text-[10px] font-bold text-[#0a0a0f]">Sign in</Link> : null}
              </div>
            </div>
          </div>
        )}
        {!active && !blocked && !failed ? <Loader2 className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 animate-spin text-[#d4af37]" /> : null}
      </div>

      <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto pb-0.5">
        {available.map((channel) => {
          const isActive = active && String(active.id) === String(channel.id);
          const live = liveOf(channel);
          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => setActiveId(String(channel.id))}
              className={`min-w-[9.5rem] shrink-0 rounded-lg border px-2.5 py-2 text-left transition ${isActive ? 'border-[#d4af37]/45 bg-[#d4af37]/10' : 'border-white/8 bg-white/[0.02] hover:border-white/20'}`}
            >
              <span className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                <i className={`h-1.5 w-1.5 rounded-full ${live === true ? 'bg-emerald-400' : live === false ? 'bg-[#636366]' : 'bg-amber-400'}`} />
                {channel.desk || 'Live'} · {live === true ? 'live' : live === false ? 'off air' : 'checking'}
              </span>
              <span className={`mt-1 block truncate text-[11px] font-semibold ${isActive ? 'text-[#f5f5f7]' : 'text-[#c7c7cc]'}`}>{channel.title}</span>
            </button>
          );
        })}
        {!available.length ? <p className="py-2 text-[10px] text-[#8e8e93]">Channels are loading. The full guide is at /tv.</p> : null}
      </div>
      <p className="shrink-0 text-[9px] leading-relaxed text-[#636366]">
        Third-party live feeds. Availability, schedule and content belong to each provider. No trade signal or recommendation is implied.
      </p>
    </div>
  );
}
