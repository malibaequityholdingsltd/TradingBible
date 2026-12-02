import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Trophy, Plus, Send, X } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import ShareOrb from '@/components/ShareOrb';
import { Card, EmptyState, GoldButton, PageBar, Tabs } from '@/components/ui-kit';
import { useI18n } from '@/lib/i18n';
import pb from '@/lib/pocketbaseClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { avatarUrl } from '@/lib/avatar';
import { displayName } from '@/lib/displayName';

function Avatar({ src, letter, className = 'h-10 w-10 text-sm' }) {
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#d4af37]/12 font-bold text-[#d4af37] ${className}`}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : (letter || 'T').charAt(0).toUpperCase()}
    </div>
  );
}

const input = 'w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-3 py-2.5 text-sm text-[#f5f5f7] placeholder-[#6e6e73] outline-none focus:border-[#d4af37]/50';
const CATS = ['General', 'Strategies', 'Psychology', 'Crypto', 'Forex', 'Stocks', 'Wins'];

function timeAgo(iso, t) {
  const diff = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diff < 1) return t('com.now');
  if (diff < 60) return t('com.minAgo', { n: diff });
  if (diff < 1440) return t('com.hrAgo', { n: Math.round(diff / 60) });
  return t('com.dayAgo', { n: Math.round(diff / 1440) });
}

function ThreadModal({ thread, onClose, onReplied }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [replies, setReplies] = useState([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const items = await pb.collection('forum_replies').getFullList({ filter: `thread = "${thread.id}"`, sort: 'created' });
      setReplies(items);
    } catch { setReplies([]); }
  }, [thread.id]);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      await pb.collection('forum_replies').create({ body, thread: thread.id, owner: user.id, authorName: displayName(user), authorAvatar: avatarUrl(user) });
      await pb.collection('forum_threads').update(thread.id, { replyCount: (thread.replyCount || 0) + 1 }).catch(() => {});
      setBody(''); await load(); onReplied?.();
    } catch {
      toast({ variant: 'destructive', title: t('com.replyFail') });
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div className="tb-card max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><span className="rounded-full bg-[#d4af37]/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#d4af37]">{t(`com.cat_${(thread.category || 'General').toLowerCase()}`, null, thread.category || 'General')}</span><h3 className="mt-2 text-lg font-semibold text-[#f5f5f7]">{thread.title}</h3></div>
          <button onClick={onClose} className="text-[#8e8e93] hover:text-[#f5f5f7]"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-sm text-[#c7c7cc]">{thread.body}</p>
        <div className="mt-1 text-xs text-[#6e6e73]">{t('com.by', { name: thread.authorName || t('com.trader') })} · {timeAgo(thread.created, t)}</div>

        <div className="mt-5 space-y-3 border-t border-white/8 pt-4">
          {replies.length === 0 && <p className="text-sm text-[#8e8e93]">{t('com.noReplies')}</p>}
          {replies.map((r) => (
            <div key={r.id} className="flex gap-3 rounded-xl bg-white/[0.03] p-3">
              <Avatar src={r.authorAvatar} letter={r.authorName} className="h-8 w-8 text-xs" />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2 text-xs text-[#8e8e93]"><span className="font-medium text-[#d4af37]">{r.authorName || t('com.trader')}</span> · {timeAgo(r.created, t)}</div>
                <p className="whitespace-pre-wrap text-sm text-[#f5f5f7]">{r.body}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="mt-4 flex gap-2">
          <input className={input} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('com.replyPh')} />
          <GoldButton disabled={busy} className="shrink-0 px-4"><Send className="h-4 w-4" /></GoldButton>
        </form>
      </div>
    </div>
  );
}

function Forum() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [active, setActive] = useState(null);
  const [form, setForm] = useState({ title: '', body: '', category: 'General' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setThreads(await pb.collection('forum_threads').getFullList({ sort: '-created' })); }
    catch { setThreads([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    setBusy(true);
    try {
      await pb.collection('forum_threads').create({ ...form, owner: user.id, authorName: displayName(user), authorAvatar: avatarUrl(user), replyCount: 0 });
      setForm({ title: '', body: '', category: 'General' }); setCreating(false); await load();
      toast({ title: t('com.threadPosted') });
    } catch {
      toast({ variant: 'destructive', title: t('com.postThreadFail') });
    } finally { setBusy(false); }
  };

  return (
    <div>
      <PageBar
        actions={(
          <>
            <ShareOrb label={t('com.sharePage', null, 'Share community')} />
            <GoldButton onClick={() => setCreating(!creating)}><Plus className="h-4 w-4" /> {t('com.newThread')}</GoldButton>
          </>
        )}
      />

      {creating && (
        <form onSubmit={create} className="tb-card mb-5">
          <div className="grid grid-cols-1 gap-3">
            <input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t('com.threadTitlePh')} />
            <textarea className={`${input} min-h-[90px] resize-y`} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={t('com.thoughtsPh')} />
            <div className="flex flex-wrap items-center gap-3">
              <select className={`${input} w-auto`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATS.map((c) => <option key={c} value={c} className="bg-[#0f0f14]">{t(`com.cat_${c.toLowerCase()}`)}</option>)}</select>
              <GoldButton disabled={busy}>{t('com.postThread')}</GoldButton>
            </div>
          </div>
        </form>
      )}

      {loading ? <Card><p className="py-10 text-center text-sm text-[#8e8e93]">{t('com.loadingDisc')}</p></Card> : threads.length === 0 ? (
        <EmptyState icon={MessageSquare} title={t('com.noThreads')} />
      ) : (
        <div className="space-y-3">
          {threads.map((th) => (
            <button key={th.id} onClick={() => setActive(th)} className="tb-card tb-card-hover flex w-full items-center gap-4 text-left">
              <Avatar src={th.authorAvatar} letter={th.authorName} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className="rounded-full bg-[#d4af37]/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#d4af37]">{t(`com.cat_${(th.category || 'General').toLowerCase()}`, null, th.category || 'General')}</span></div>
                <div className="mt-1 font-medium leading-snug text-[#f5f5f7]">{th.title}</div>
                <div className="truncate text-xs text-[#8e8e93]">{th.authorName || t('com.trader')} · {timeAgo(th.created, t)}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#d4af37]/15 bg-[#d4af37]/[0.06] px-2.5 py-1 text-xs text-[#c7c7cc]"><MessageSquare className="h-3.5 w-3.5 text-[#d4af37]" />{th.replyCount || 0}</div>
            </button>
          ))}
        </div>
      )}

      {active && <ThreadModal thread={active} onClose={() => { setActive(null); load(); }} onReplied={load} />}
    </div>
  );
}

// Real contributor leaderboard, ranked by actual forum activity. No synthetic
// traders or fabricated P&L — until members post, the board is empty.
function Leaderboard() {
  const { t } = useI18n();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [threads, replies] = await Promise.all([
          pb.collection('forum_threads').getFullList({ sort: '-created' }),
          pb.collection('forum_replies').getFullList({ sort: '-created' }),
        ]);
        const map = {};
        const bump = (name, avatar, key) => {
          if (!name) return;
          map[name] = map[name] || { name, avatar, threads: 0, replies: 0 };
          if (avatar && !map[name].avatar) map[name].avatar = avatar;
          map[name][key] += 1;
        };
        threads.forEach((t) => bump(t.authorName, t.authorAvatar, 'threads'));
        replies.forEach((r) => bump(r.authorName, r.authorAvatar, 'replies'));
        const list = Object.values(map)
          .map((m) => ({ ...m, contributions: m.threads + m.replies }))
          .sort((a, b) => b.contributions - a.contributions);
        setRows(list);
      } catch { setRows([]); } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Card><p className="py-10 text-center text-sm text-[#8e8e93]">{t('com.loadingLb')}</p></Card>;
  if (rows.length === 0) {
    return (
      <EmptyState icon={Trophy} title={t('com.lbEmpty')} />
    );
  }
  return (
    <div>
      <p className="mb-4 text-xs text-[#6e6e73]">{t('com.lbRanked')}</p>
      <div className="tb-card no-scrollbar overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8e8e93]"><th className="p-3">#</th><th className="p-3">{t('com.thTrader')}</th><th className="p-3 text-right">{t('com.thThreads')}</th><th className="p-3 text-right">{t('com.thReplies')}</th><th className="p-3 text-right">{t('com.thContrib')}</th></tr></thead>
          <tbody>
            {rows.map((t, i) => (
              <tr key={t.name} className="border-t border-white/5">
                <td className="p-3"><span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${i === 0 ? 'bg-gradient-to-br from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f]' : i === 1 ? 'bg-white/10 text-[#c7c7cc]' : i === 2 ? 'bg-[#a67c1e]/30 text-[#d4af37]' : 'text-[#8e8e93]'}`}>{i + 1}</span></td>
                <td className="p-3 font-medium text-[#f5f5f7]">@{t.name}</td>
                <td className="p-3 text-right font-mono text-[#c7c7cc]">{t.threads}</td>
                <td className="p-3 text-right font-mono text-[#c7c7cc]">{t.replies}</td>
                <td className="p-3 text-right font-mono text-emerald-400">{t.contributions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function CommunityPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState('forum');
  return (
    <AppLayout title={t('com.pageTitle')}>
      <div className="tb-page">
        <Tabs
          tabs={[
            { id: 'forum', label: t('com.forum'), icon: MessageSquare },
            { id: 'leaders', label: t('com.leaders'), icon: Trophy },
          ]}
          active={tab}
          onChange={setTab}
        />
        {tab === 'forum' ? <Forum /> : <Leaderboard />}
      </div>
    </AppLayout>
  );
}
