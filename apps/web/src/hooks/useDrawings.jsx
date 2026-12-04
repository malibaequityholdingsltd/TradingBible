import { useCallback, useEffect, useRef, useState } from 'react';
import pb from '@/lib/pocketbaseClient';

// Persists per-user, per-symbol chart drawings.
// Cloud: PocketBase `chart_drawings` (single non-template live record per
// owner+symbol, plus named templates).
// Local: localStorage mirror `tb:drawings:v1:{uid||anon}:{symbol}` —
// write-through on every update + hydrate before cloud load, so refresh
// survives logged-out / offline / RLS failures. Cloud wins when it loads
// with data; local is kept as fallback.
function lsKey(symbol, uid, instanceKey = 'main') {
  const scope = instanceKey && instanceKey !== 'main' ? `${instanceKey}:` : '';
  return `tb:drawings:v1:${uid || 'anon'}:${scope}${String(symbol || '').toUpperCase()}`;
}

function readLocal(symbol, uid, instanceKey = 'main') {
  try {
    const raw = localStorage.getItem(lsKey(symbol, uid, instanceKey));
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function writeLocal(symbol, uid, next, instanceKey = 'main') {
  try {
    localStorage.setItem(lsKey(symbol, uid, instanceKey), JSON.stringify(next.slice(0, 500)));
  } catch { /* storage full — keep in memory */ }
}

export function useDrawings(symbol, instanceKey = 'main') {
  // Split/quad panes are independent work surfaces. Their drawing sets live
  // in a pane-scoped local key; the main chart keeps the synchronized cloud
  // record per symbol. This prevents two panes on the same symbol from
  // editing each other's drawings.
  const scoped = instanceKey && instanceKey !== 'main';
  const [uid, setUid] = useState(() => pb.authStore.record?.id || null);
  const [drawings, setDrawings] = useState(() => readLocal(symbol, pb.authStore.record?.id || null, instanceKey));
  const [recordId, setRecordId] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const saveTimer = useRef(null);
  const drawingsRef = useRef(drawings);
  const history = useRef({ past: [], future: [] });
  const [, forceHistoryRender] = useState(0);

  useEffect(() => {
    drawingsRef.current = drawings;
  }, [drawings]);

  // Reactive auth: late session resolution must reload, not stay logged-out.
  useEffect(() => {
    const unsub = pb.authStore.onChange?.((_t, record) => {
      setUid(record?.id || null);
    });
    pb.authStore.ready?.then(() => setUid(pb.authStore.record?.id || null)).catch(() => {});
    return unsub;
  }, []);

  // Re-hydrate the local mirror when symbol, uid or pane instance changes
  // (before cloud load).
  useEffect(() => {
    history.current = { past: [], future: [] };
    forceHistoryRender((value) => value + 1);
    setDrawings(readLocal(symbol, uid, instanceKey));
    setRecordId(null);
  }, [symbol, uid, instanceKey]);

  const loadTemplates = useCallback(async () => {
    if (!uid) return;
    try {
      const list = await pb.collection('chart_drawings').getFullList({
        filter: `symbol = "${symbol}" && is_template = true`,
        sort: '-created',
        requestKey: `tpl-${symbol}`,
      });
      setTemplates(list);
    } catch { /* ignore */ }
  }, [symbol, uid]);

  // Load the live drawing set for this symbol. Cloud wins if non-empty;
  // otherwise keep the local mirror (never wipe to [] blindly).
  useEffect(() => {
    let active = true;
    setLoaded(false);
    (async () => {
      // Scoped panes are intentionally local-first; they must never read or
      // overwrite the account-level drawing record of the main chart.
      if (!uid || scoped) { if (active) setLoaded(true); return; }
      try {
        const rec = await pb.collection('chart_drawings').getFirstListItem(
          `owner = "${uid}" && symbol = "${symbol}" && is_template = false`,
          { requestKey: `live-${symbol}` },
        );
        if (!active) return;
        setRecordId(rec.id);
        const cloud = Array.isArray(rec.data) ? rec.data : [];
        if (cloud.length) {
          setDrawings(cloud);
          writeLocal(symbol, uid, cloud, instanceKey);
        } else {
          // Cloud empty — keep local mirror (may hold unsynced work).
          setDrawings(readLocal(symbol, uid, instanceKey));
        }
        setSaveError(null);
      } catch {
        if (!active) return;
        // No cloud row / RLS / offline — keep local mirror as-is.
        setRecordId(null);
        setDrawings(readLocal(symbol, uid, instanceKey));
      }
      if (active) setLoaded(true);
    })();
    if (!scoped) loadTemplates();
    return () => { active = false; };
  }, [symbol, uid, loadTemplates, instanceKey, scoped]);

  // Debounced cloud auto-save (local already written synchronously).
  const persist = useCallback((next) => {
    if (!uid || scoped) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        if (recordId) {
          await pb.collection('chart_drawings').update(recordId, { data: next }, { requestKey: `save-${symbol}` });
        } else {
          const rec = await pb.collection('chart_drawings').create({
            owner: uid, symbol, is_template: false, shared: false, data: next, name: 'live',
          }, { requestKey: `save-${symbol}` });
          setRecordId(rec.id);
        }
        setSaveError(null);
      } catch (e) {
        // Local mirror already kept the work — surface for UI hint.
        setSaveError('cloud save failed — kept on this device');
      }
    }, 600);
  }, [uid, recordId, symbol, scoped]);

  const commit = useCallback((next, { record = true } = {}) => {
    const safe = Array.isArray(next) ? next : [];
    if (record) {
      history.current.past.push(drawingsRef.current);
      if (history.current.past.length > 50) history.current.past.shift();
      history.current.future = [];
    }
    drawingsRef.current = safe;
    setDrawings(safe);
    writeLocal(symbol, pb.authStore.record?.id || uid, safe, instanceKey);
    persist(safe);
    forceHistoryRender((value) => value + 1);
  }, [persist, symbol, uid, instanceKey]);

  const update = useCallback((updater) => {
    const next = typeof updater === 'function' ? updater(drawingsRef.current) : updater;
    commit(next);
  }, [commit]);

  const undo = useCallback(() => {
    const previous = history.current.past.pop();
    if (!previous) return;
    history.current.future.push(drawingsRef.current);
    drawingsRef.current = previous;
    setDrawings(previous);
    writeLocal(symbol, pb.authStore.record?.id || uid, previous, instanceKey);
    persist(previous);
    forceHistoryRender((value) => value + 1);
  }, [persist, symbol, uid, instanceKey]);

  const redo = useCallback(() => {
    const next = history.current.future.pop();
    if (!next) return;
    history.current.past.push(drawingsRef.current);
    if (history.current.past.length > 50) history.current.past.shift();
    drawingsRef.current = next;
    setDrawings(next);
    writeLocal(symbol, pb.authStore.record?.id || uid, next, instanceKey);
    persist(next);
    forceHistoryRender((value) => value + 1);
  }, [persist, symbol, uid, instanceKey]);

  const saveTemplate = useCallback(async (name, shared) => {
    if (!uid) return;
    await pb.collection('chart_drawings').create({
      owner: uid, symbol, is_template: true, shared: !!shared, name: name || 'Template', data: drawings,
    });
    loadTemplates();
  }, [uid, symbol, drawings, loadTemplates]);

  const applyTemplate = useCallback((tpl) => {
    const data = Array.isArray(tpl?.data) ? tpl.data : [];
    update(() => data.map((d) => ({ ...d, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` })));
  }, [update]);

  const deleteTemplate = useCallback(async (id) => {
    try { await pb.collection('chart_drawings').delete(id); } catch { /* ignore */ }
    loadTemplates();
  }, [loadTemplates]);

  return {
    drawings,
    update,
    undo,
    redo,
    canUndo: history.current.past.length > 0,
    canRedo: history.current.future.length > 0,
    loaded,
    templates,
    saveTemplate,
    applyTemplate,
    deleteTemplate,
    saveError,
  };
}

export default useDrawings;
