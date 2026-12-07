import { Router } from 'express';
import { createHash, randomBytes } from 'crypto';
import { readFileSync } from 'fs';
import path from 'path';
import Stripe from 'stripe';
import { createTransport } from 'nodemailer';
import logger from '../utils/logger.js';
import { supabase, getSupabaseUser, supabaseRest } from '../utils/supabaseClient.js';
import { provisionEmployee } from '../utils/hiring.js';
import { mergeStaffCard, staffCardFromApplication, withStaffCard } from '../utils/staffCard.js';
import { slugifyStaffName, staffSlugMap } from '../utils/staffSlug.js';
import { tbcBalances as balances } from '../utils/tbc-econ.js';
import { TBC_META, tbcContracts } from './tbc.js';
import { supabaseAuth } from '../middleware/supabase-auth.js';
import { findTbcDocument, internalTbcDocuments, publicTbcDocuments, tbcDocumentRoot, toAdminDocument } from '../data/tbc-documents.js';
import { executedDocxPath, hasExecutedDocx } from '../services/tbc-executed-docx.js';
import { companyJobs } from '../data/company-jobs.js';

let API_VERSION = '1.1.0';
try {
	API_VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version || API_VERSION;
} catch { /* keep default */ }

const BOOT_TS = Date.now();

const router = Router();

function adminEmailAllowlist() {
	const configured = String(process.env.ADMIN_EMAILS || '')
		.split(',')
		.map((value) => value.trim().toLowerCase())
		.filter(Boolean);
	return new Set([
		...configured,
		'malibaequityholdingsltd@outlook.com',
		'tradingbible@hotmail.com',
	]);
}

function isAdminEmail(email) {
	return adminEmailAllowlist().has(String(email || '').trim().toLowerCase());
}

function tokenPayload(token) {
	try {
		const part = String(token || '').split('.')[1];
		if (!part) return null;
		return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
	} catch {
		return null;
	}
}

function assertAdminMfa(req) {
	if (String(process.env.ADMIN_MFA_REQUIRED || '').toLowerCase() !== 'true') return;
	const token = req.headers.authorization?.split(' ')?.[1];
	const payload = tokenPayload(token);
	const aal = String(payload?.aal || '');
	const amr = Array.isArray(payload?.amr) ? payload.amr : [];
	const methods = amr
		.map((entry) => (typeof entry === 'string' ? entry : entry?.method))
		.filter(Boolean)
		.map((method) => String(method).toLowerCase());
	const elevated = methods.some((method) => ['totp', 'webauthn', 'sso', 'mfa'].includes(method));
	if (aal !== 'aal2' || !elevated) {
		const err = new Error('Admin MFA is required. Complete TOTP or passkey verification and try again.');
		err.status = 403;
		throw err;
	}
}

export async function assertAdmin(req) {
	const token = req.headers.authorization?.split(' ')?.[1];
	const user = await getSupabaseUser(token);
	if (!user) {
		const err = new Error('Your session has expired. Please sign in again.');
		err.status = 401;
		throw err;
	}
	// Do not trust public.users.role on its own: that table's row-level policy
	// lets an authenticated user update their own row, so a self-written role
	// value is not proof of admin access. The allowlisted owner emails and
	// server-controlled app_metadata are the authorities.
	if (isAdminEmail(user.email) || user.app_metadata?.role === 'admin') {
		assertAdminMfa(req);
		return user;
	}
	const err = new Error('Admin access required.');
	err.status = 403;
	throw err;
}

// ---------------------------------------------------------------------------
// TBC legal & governance vault
// The 26 corporate instruments contain confidential issuer information (EIN,
// registered office, signature blocks). They are deliberately kept outside
// the web bundle and streamed only after an admin session is verified.
// ---------------------------------------------------------------------------
const TBC_DOC_SLUG = /^[a-z0-9-]+$/;

function tbcVaultDoc(slug) {
	if (!TBC_DOC_SLUG.test(String(slug || ''))) return null;
	return findTbcDocument(slug);
}

router.get('/tbc-documents', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const documents = [...internalTbcDocuments, ...publicTbcDocuments].map(toAdminDocument);
		res.setHeader('Cache-Control', 'private, no-store');
		res.json({
			issuer: 'TradingBible Holdings. Inc.',
			preferredName: 'TradingBible Holdings, Inc.',
			nameNote: 'Filed name prints a period after Holdings; comma form is intended and a certificate of correction is pending.',
			jurisdiction: 'Delaware, United States',
			updated: 'November 2026',
			documents,
		});
	} catch (err) {
		next(err);
	}
});

router.get('/tbc-documents/:slug/docx', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const doc = tbcVaultDoc(req.params.slug);
		if (!doc) return res.status(404).json({ error: 'Document not found' });
		const executed = await hasExecutedDocx(doc.slug);
		res.setHeader('Cache-Control', 'private, no-store');
		res.setHeader('X-TBC-Document-State', executed ? 'executed' : 'source');
		const file = executed ? executedDocxPath(doc.slug) : path.join(tbcDocumentRoot, doc.docxProtected || doc.docx);
		return res.download(file, `${doc.slug}-${executed ? 'executed' : 'readonly'}.docx`, { dotfiles: 'allow' }, (err) => {
			if (err && !res.headersSent) next(err);
		});
	} catch (err) {
		next(err);
	}
});

// GET /api/admin/users — full user list via service role (RLS bypass).
// Browser `useUsers` falls back here when the `users` table is RLS-blocked.
// Auth users are the source of truth for who has signed up; `users`-table
// rows add profile data (role, plan, settings) where present.
router.get('/users', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const [rows, authUsers] = await Promise.all([
			supabaseRestListUsers(),
			supabaseRestListAuthUsers(),
		]);
		const byEmail = new Map(rows.map((u) => [String(u.email).toLowerCase(), u]));
		const byId = new Map(rows.map((u) => [String(u.id), u]));
		const merged = new Map();
		for (const au of authUsers) {
			const p = byId.get(String(au.id)) || byEmail.get(String(au.email).toLowerCase());
			merged.set(au.id, {
				id: au.id,
				email: au.email,
				username: p?.username || au.user_metadata?.username || (au.email || '').split('@')[0],
				name: p?.name || au.user_metadata?.name || p?.username || (au.email || '').split('@')[0],
				role: p?.role || au.user_metadata?.role || 'user',
				plan: p?.plan || au.user_metadata?.plan || null,
				accountType: p?.accountType || au.user_metadata?.accountType || 'individual',
				user_settings: p?.user_settings || null,
				fundAccess: au.app_metadata?.fundAccess === true || au.app_metadata?.fundAccess === 'approved',
				paddleCustomerId: p?.paddleCustomerId || null,
				created_at: au.created_at || p?.created_at,
				confirmed: Boolean(au.email_confirmed_at || au.confirmed_at || au.last_sign_in_at),
			});
		}
		for (const u of rows) {
			if (!merged.has(u.id)) {
				merged.set(u.id, {
					id: u.id,
					email: u.email,
					username: u.username || (u.email || '').split('@')[0],
					name: u.name || u.username || (u.email || '').split('@')[0],
					role: u.role || 'user',
					plan: u.plan || null,
					accountType: u.accountType || 'individual',
					user_settings: u.user_settings || null,
					fundAccess: false,
					paddleCustomerId: u.paddleCustomerId || null,
					created_at: u.created_at,
					confirmed: true,
				});
			}
		}
		const users = [...merged.values()].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
		res.json(users);
	} catch (err) {
		next(err);
	}
});

// PATCH /api/admin/users/:id/profile — operator edit of profile fields.
// Auth users may not have a public.users row yet, so the endpoint upserts.
router.patch('/users/:id/profile', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const id = String(req.params.id || '').trim();
		if (!id) return res.status(422).json({ error: 'user id required' });
		const authUser = await supabaseRest(`/auth/v1/admin/users/${encodeURIComponent(id)}`).catch(() => null);
		if (!authUser?.id) return res.status(404).json({ error: 'user not found' });

		// The public.users table carries name/plan/role, not first/last name,
		// dob or phone. Names belong in Auth user_metadata; contact fields
		// belong in user_settings, matching the browser profile path.
		const patch = {};
		if (req.body?.name !== undefined) patch.name = req.body.name;
		if (req.body?.plan !== undefined) patch.plan = req.body.plan === '' ? null : req.body.plan;
		if (req.body?.role !== undefined) patch.role = req.body.role;
		if (patch.role && !['user', 'admin', 'trader', 'teacher', 'student'].includes(patch.role)) {
			return res.status(422).json({ error: 'invalid role' });
		}

		const identity = {};
		for (const key of ['first_name', 'last_name']) {
			if (req.body?.[key] !== undefined) identity[key] = String(req.body[key] || '').trim();
		}
		const contact = {};
		for (const key of ['dob', 'phone']) {
			if (req.body?.[key] !== undefined) contact[key] = req.body[key] === '' ? null : req.body[key];
		}

		if (!Object.keys(patch).length && !Object.keys(identity).length && !Object.keys(contact).length) {
			return res.status(422).json({ error: 'no editable fields supplied' });
		}

		const existing = await supabaseRest('/rest/v1/users', {
			query: { select: 'id,user_settings', id: `eq.${id}`, limit: 1 },
		}).catch(() => null);
		const currentSettings = existing?.[0]?.user_settings && typeof existing[0].user_settings === 'object'
			? existing[0].user_settings
			: {};
		const nextSettings = { ...currentSettings, ...contact };
		if (Object.keys(contact).length) patch.user_settings = nextSettings;

		if (Object.keys(identity).length) {
			const nextMetadata = { ...(authUser.user_metadata && typeof authUser.user_metadata === 'object' ? authUser.user_metadata : {}), ...identity };
			await supabaseRest(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
				method: 'PUT',
				body: { user_metadata: nextMetadata },
			});
		}

		patch.updated_at = new Date().toISOString();
		let row;
		if (existing?.[0]) {
			const rows = await supabaseRest(`/rest/v1/users?id=eq.${encodeURIComponent(id)}`, {
				method: 'PATCH', body: patch, prefer: 'return=representation',
			});
			row = rows?.[0];
		} else {
			const rows = await supabaseRest('/rest/v1/users', {
				method: 'POST',
				body: { id, role: 'user', academyAccess: false, user_settings: {}, ...patch },
				prefer: 'return=representation,resolution=merge-duplicates',
			});
			row = rows?.[0];
		}
		logger.info(`admin profile update ${id}: ${[...Object.keys(patch), ...Object.keys(identity)].join(', ')}`);
		res.json({
			ok: true,
			user: {
				...(row || {}),
				id,
				email: authUser.email || row?.email || null,
				first_name: identity.first_name ?? authUser.user_metadata?.first_name ?? null,
				last_name: identity.last_name ?? authUser.user_metadata?.last_name ?? null,
				dob: nextSettings.dob ?? null,
				phone: nextSettings.phone ?? null,
			},
		});
	} catch (err) { next(err); }
});

// PATCH /api/admin/users/:id/fund-access — approve or revoke the fund
// workspace. The flag lives in Supabase Auth app_metadata, which users cannot
// write themselves, unlike public.users.user_settings.
router.patch('/users/:id/fund-access', supabaseAuth, async (req, res, next) => {
	try {
		const actor = await assertAdmin(req);
		const id = String(req.params.id || '').trim();
		if (!id) return res.status(422).json({ error: 'user id required' });
		if (typeof req.body?.approved !== 'boolean') {
			return res.status(422).json({ error: 'approved must be true or false' });
		}
		const authUser = await supabaseRest(`/auth/v1/admin/users/${encodeURIComponent(id)}`).catch(() => null);
		if (!authUser?.id) return res.status(404).json({ error: 'user not found' });
		const appMetadata = {
			...(authUser.app_metadata && typeof authUser.app_metadata === 'object' ? authUser.app_metadata : {}),
			fundAccess: req.body.approved,
			fundAccessUpdatedAt: new Date().toISOString(),
			fundAccessUpdatedBy: String(actor?.email || 'admin').toLowerCase(),
		};
		const updated = await supabaseRest(`/auth/v1/admin/users/${encodeURIComponent(id)}`, {
			method: 'PUT',
			body: { app_metadata: appMetadata },
		});
		logger.info(`admin fund access ${req.body.approved ? 'approved' : 'revoked'} ${id} by ${actor?.email || 'admin'}`);
		res.setHeader('Cache-Control', 'private, no-store');
		res.json({
			ok: true,
			fundAccess: req.body.approved,
			user: { id: updated?.id || id, email: updated?.email || authUser.email || null },
		});
	} catch (err) { next(err); }
});

// DELETE /api/admin/users/:id — remove an auth account and its public row.
// Admin accounts are protected. This is irreversible and is audited.
router.delete('/users/:id', supabaseAuth, async (req, res, next) => {
	try {
		const admin = await assertAdmin(req);
		const id = String(req.params.id || '').trim();
		if (!id) return res.status(422).json({ error: 'user id required' });
		if (String(admin?.id || '') === id) return res.status(409).json({ error: 'you cannot delete your own admin account here' });
		const rows = await supabaseRest('/rest/v1/users', {
			query: { select: 'id,email,role', id: `eq.${id}`, limit: 1 },
		}).catch(() => null);
		let authUser = null;
		if (rows?.[0]?.role !== 'admin') {
			authUser = await supabaseRest(`/auth/v1/admin/users/${encodeURIComponent(id)}`).catch(() => null);
		}
		if (rows?.[0]?.role === 'admin' || authUser?.user_metadata?.role === 'admin' || authUser?.role === 'admin') {
			return res.status(409).json({ error: 'admin accounts cannot be deleted here' });
		}
		await supabaseRest(`/rest/v1/users?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => null);
		await supabaseRest(`/auth/v1/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((err) => {
			logger.warn(`auth delete failed for ${id}: ${err.message}`);
		});
		logger.warn(`admin deleted user ${id}${rows?.[0]?.email ? ` (${rows[0].email})` : ''}`);
		res.json({ ok: true, deleted: id });
	} catch (err) { next(err); }
});

// GET /api/admin/affiliates — affiliate codes, referrals and commission
// totals. Read-only: payouts remain member-initiated and settle in TBC credits.
router.get('/affiliates', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const [codes, signups] = await Promise.all([
			supabaseRest('/rest/v1/affiliate_codes', {
				query: { select: '*', order: 'created.desc', limit: 500 },
			}).catch(() => []),
			supabaseRest('/rest/v1/affiliate_signups', {
				query: { select: '*', order: 'created.desc', limit: 1000 },
			}).catch(() => []),
		]);
		const ownerIds = [...new Set((codes || []).map((c) => c.owner).filter(Boolean))];
		let emailById = {};
		if (ownerIds.length) {
			const users = await supabaseRest('/rest/v1/users', {
				query: { select: 'id,email,name', id: `in.(${ownerIds.map(encodeURIComponent).join(',')})`, limit: 500 },
			}).catch(() => []);
			emailById = Object.fromEntries((users || []).map((u) => [u.id, u.email || u.name || null]));
		}
		const byCode = {};
		for (const s of signups || []) {
			const key = s.code || s.codeId;
			if (!key) continue;
			if (!byCode[key]) byCode[key] = { count: 0, pending: 0, paid: 0 };
			byCode[key].count += 1;
			const amount = Number(s.commission) || 0;
			if (s.status === 'paid') byCode[key].paid += amount;
			else if (['signed_up', 'active', 'pending_payout'].includes(s.status)) byCode[key].pending += amount;
		}
		const rows = (codes || []).map((c) => {
			const agg = byCode[c.code] || byCode[c.id] || { count: 0, pending: 0, paid: 0 };
			return {
				id: c.id,
				code: c.code,
				owner: c.owner,
				ownerEmail: emailById[c.owner] || null,
				clicks: Number(c.clicks) || 0,
				signups: Number(c.signups) || agg.count,
				rate: Number(c.commissionRate) || 0.10,
				pending: agg.pending,
				paid: agg.paid,
				created: c.created_at || c.created || null,
			};
		});
		res.setHeader('Cache-Control', 'private, no-store');
		res.json({
			rate: 0.10,
			totals: {
				codes: rows.length,
				clicks: rows.reduce((n, r) => n + r.clicks, 0),
				signups: rows.reduce((n, r) => n + r.signups, 0),
				pending: rows.reduce((n, r) => n + r.pending, 0),
				paid: rows.reduce((n, r) => n + r.paid, 0),
			},
			codes: rows,
		});
	} catch (err) { next(err); }
});

// PATCH /api/admin/users/:id — suspend / unsuspend (identity-review gate).
// Body: { suspended: boolean, reason?: string }
router.patch('/users/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const id = String(req.params.id || '').trim();
		if (!id) return res.status(422).json({ error: 'user id required' });
		const suspended = req.body?.suspended !== false;
		if (suspended) {
			const reason = String(req.body?.reason || 'manual review').slice(0, 300);
			const { supabaseRest: rest } = await import('../utils/supabaseClient.js');
			const rows = await rest('/rest/v1/users', {
				query: { select: 'id,user_settings', id: `eq.${id}`, limit: 1 },
			}).catch(() => null);
			const cur = rows?.[0]?.user_settings && typeof rows[0].user_settings === 'object' ? rows[0].user_settings : {};
			const settings = { ...cur, suspended: true, suspendedAt: new Date().toISOString(), suspendedReason: 'manual', suspendedDetail: reason };
			if (rows?.[0]) {
				await rest(`/rest/v1/users?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: { user_settings: settings } });
			} else {
				await rest('/rest/v1/users', { method: 'POST', body: { id, user_settings: settings }, prefer: 'return=representation,resolution=merge-duplicates' });
			}
			logger.warn(`account suspended manually ${id}: ${reason}`);
			return res.json({ ok: true, suspended: true });
		}
		const { unsuspendUser } = await import('../utils/payout-scan.js');
		await unsuspendUser(id);
		logger.warn(`account unsuspended manually ${id}`);
		return res.json({ ok: true, suspended: false });
	} catch (err) {
		next(err);
	}
});

async function supabaseRestListUsers() {
	return supabaseRest('/rest/v1/users', {
		query: { select: '*', order: 'created_at.desc', limit: 5000 },
	});
}

async function supabaseRestListAuthUsers() {
	try {
		const data = await supabaseRest('/auth/v1/admin/users', { query: { per_page: 1000 } });
		return Array.isArray(data) ? data : (data?.users || []);
	} catch {
		return [];
	}
}

// ── Trading signals ────────────────────────────────────────────────
// `trading_signals` rows are owner-scoped under RLS, so all admin reads,
// writes and deletes go through the service role here.

router.get('/signals', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/trading_signals', {
			query: { select: '*', order: 'created.desc', limit: 1000 },
		});
		res.json(rows || []);
	} catch (err) { next(err); }
});

router.post('/signals', supabaseAuth, async (req, res, next) => {
	try {
		const admin = await assertAdmin(req);
		const body = req.body || {};
		const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
		const meta = { ...(body.meta && typeof body.meta === 'object' ? body.meta : {}) };
		if (body.timeframe) meta.timeframe = String(body.timeframe).trim().slice(0, 10);
		if (body.signalType) meta.signalType = String(body.signalType).trim().slice(0, 40);
		if (body.strength) meta.strength = String(body.strength).trim().slice(0, 20);
		if (body.reason) meta.reason = String(body.reason).trim().slice(0, 2000);
		const row = {
			owner: admin.id,
			symbol: String(body.symbol || '').trim().toUpperCase().slice(0, 12) || 'BTCUSD',
			side: String(body.side || 'long').trim().toLowerCase().slice(0, 6),
			entry: num(body.entry),
			target: num(body.target),
			stop: num(body.stop),
			status: ['published', 'draft', 'rejected'].includes(body.status) ? body.status : 'published',
			source: 'admin',
			meta: Object.keys(meta).length ? meta : null,
			created: new Date().toISOString(),
		};
		const created = await supabaseRest('/rest/v1/trading_signals', {
			method: 'POST', body: row, prefer: 'return=representation', query: { select: '*' },
		});
		res.status(201).json(created?.[0] || row);
	} catch (err) { next(err); }
});

router.patch('/signals/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const patch = {};
		if (req.body) {
			if ('status' in req.body && ['published', 'draft', 'rejected'].includes(req.body.status)) patch.status = req.body.status;
			if ('side' in req.body) patch.side = String(req.body.side).trim().toLowerCase().slice(0, 6);
			if ('symbol' in req.body) patch.symbol = String(req.body.symbol).trim().toUpperCase().slice(0, 12);
			const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
			if ('entry' in req.body) patch.entry = num(req.body.entry);
			if ('target' in req.body) patch.target = num(req.body.target);
			if ('stop' in req.body) patch.stop = num(req.body.stop);
			if ('meta' in req.body && req.body.meta && typeof req.body.meta === 'object') patch.meta = req.body.meta;
		}
		const updated = await supabaseRest(`/rest/v1/trading_signals?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: patch, prefer: 'return=representation', query: { select: '*' },
		});
		res.json(updated?.[0] || { id: req.params.id, ...patch });
	} catch (err) { next(err); }
});

router.delete('/signals/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		await supabaseRest(`/rest/v1/trading_signals?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE' });
		res.status(204).end();
	} catch (err) { next(err); }
});

// ── Community forum ────────────────────────────────────────────────
// Reads are public (community is shared), but moderation writes and
// deletes go through the service role to avoid RLS ownership checks.

router.get('/forum', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const [threads, replies] = await Promise.all([
			supabaseRest('/rest/v1/forum_threads', { query: { select: '*', order: 'created.desc', limit: 2000 } }),
			supabaseRest('/rest/v1/forum_replies', { query: { select: '*', limit: 5000 } }),
		]);
		res.json({ threads: threads || [], replies: replies || [] });
	} catch (err) { next(err); }
});

router.patch('/forum/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const patch = {};
		const allowed = ['pinned', 'locked'];
		for (const key of allowed) {
			if (req.body && key in req.body) patch[key] = Boolean(req.body[key]);
		}
		await supabaseRest(`/rest/v1/forum_threads?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: patch, prefer: 'return=representation',
		});
		res.json({ id: req.params.id, ...patch });
	} catch (err) { next(err); }
});

router.delete('/forum/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const id = req.params.id;
		await supabaseRest(`/rest/v1/forum_replies?thread=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
		await supabaseRest(`/rest/v1/forum_threads?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
		res.status(204).end();
	} catch (err) { next(err); }
});

router.delete('/forum-replies/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		await supabaseRest(`/rest/v1/forum_replies?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE' });
		res.status(204).end();
	} catch (err) { next(err); }
});


// ── Wallet overview (read-only) ──────────────────────────────────────
// Platform-wide money-movement oversight. No transfer/withdraw powers:
// all value movement stays in user-scoped /wallet routes + billing refunds.

router.get('/wallet/overview', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const [trackers, rails, txns, crypto, ledger] = await Promise.all([
			supabaseRest('/rest/v1/wallet_trackers', { query: { select: 'id,network,created', order: 'created.desc', limit: 1000 } }),
			supabaseRest('/rest/v1/wallet_money_rails', { query: { select: 'connect_status,kyc_status', limit: 1000 } }),
			supabaseRest('/rest/v1/bank_transactions', { query: { select: '*', order: 'created.desc', limit: 25 } }),
			supabaseRest('/rest/v1/crypto_accounts', { query: { select: 'id', limit: 1000 } }),
			supabaseRest('/rest/v1/bank_transactions', { query: { select: 'kind,amount,currency,asset,status,created', order: 'created.desc', limit: 5000 } }),
		]);
		const byStatus = {};
		for (const t of txns || []) byStatus[t.status || 'unknown'] = (byStatus[t.status || 'unknown'] || 0) + 1;
		const OUTFLOW_KINDS = new Set(['withdraw', 'withdraw_crypto', 'pay', 'transfer_out', 'swap']);
		const isTbcRow = (t) => String(t.currency || '').toUpperCase() === 'TBC' || String(t.asset || '').toUpperCase() === 'TBC';
		const sums = { inUsd: 0, outUsd: 0, inTbc: 0, outTbc: 0, inUsd30d: 0, outUsd30d: 0, inTbc30d: 0, outTbc30d: 0, pendingUsd: 0, issuedTbc: 0, circulatingTbc: 0 };
		const cutoff = Date.now() - 30 * 864e5;
		for (const t of ledger || []) {
			const amt = Math.abs(Number(t.amount) || 0);
			const isTbc = isTbcRow(t);
			const out = OUTFLOW_KINDS.has(t.kind);
			const recent = new Date(t.created).getTime() >= cutoff;
			if (['pending', 'processing'].includes(String(t.status)) && !isTbc) sums.pendingUsd += amt;
			if (isTbc) {
				if (!out) sums.issuedTbc += amt;
				sums.circulatingTbc += out ? -amt : amt;
				sums[out ? 'outTbc' : 'inTbc'] += amt;
				if (recent) sums[out ? 'outTbc30d' : 'inTbc30d'] += amt;
			} else {
				sums[out ? 'outUsd' : 'inUsd'] += amt;
				if (recent) sums[out ? 'outUsd30d' : 'inUsd30d'] += amt;
			}
		}
		const maxSupply = Number(TBC_META.maxSupply) || 100000000;
		const contracts = tbcContracts();
		const tbcSupply = {
			maxSupply,
			tokenIssued: process.env.TBC_TOKEN_ISSUED === 'true',
			issuedTbc: Math.round(sums.issuedTbc * 100) / 100,
			circulatingTbc: Math.round(sums.circulatingTbc * 100) / 100,
			remainingTbc: Math.round((maxSupply - sums.issuedTbc) * 100) / 100,
			onChainDeployed: Object.values(contracts).some(Boolean),
			allocation: TBC_META.allocation,
		};
		res.json({
			trackedWallets: (trackers || []).length,
			railsOnboarded: (rails || []).filter((r) => r.connect_status && r.connect_status !== 'none').length,
			kycVerified: (rails || []).filter((r) => r.kyc_status === 'verified').length,
			cryptoAccounts: (crypto || []).length,
			recentTransactions: txns || [],
			transactionsByStatus: byStatus,
			money: sums,
			tbcSupply,
		});
	} catch (err) { next(err); }
});

// ── Generic admin_integrations CRUD (courses, calendar events, etc.) ──
// Content lives in `admin_integrations` under prefixed keys:
//   course:*   — academy course catalog
//   cal_event:* — curated economic calendar events
//   copy:*     — site-copy overrides (see GET /admin/content-copy below)
// The `config` jsonb holds the payload; `enabled` is the publish toggle.

function slugify(raw) {
	return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'item';
}

router.get('/content/:prefix', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const prefix = String(req.params.prefix || '').replace(/[^a-z_-]/gi, '').slice(0, 20);
		if (!prefix) return res.status(400).json({ error: 'invalid prefix' });
		const rows = await supabaseRest('/rest/v1/admin_integrations', {
			query: { select: '*', 'key': `like.${prefix}:%`, order: 'created.desc', limit: 500 },
		});
		res.json(rows || []);
	} catch (err) { next(err); }
});

router.post('/content/:prefix', supabaseAuth, async (req, res, next) => {
	try {
		const admin = await assertAdmin(req);
		const prefix = String(req.params.prefix || '').replace(/[^a-z_-]/gi, '').slice(0, 20);
		if (!prefix) return res.status(400).json({ error: 'invalid prefix' });
		const body = req.body || {};
		const slug = slugify(body.slug || body.title);
		const row = await supabaseRest('/rest/v1/admin_integrations', {
			method: 'POST',
			body: {
				key: `${prefix}:${slug}`,
				provider: String(body.provider || 'admin').slice(0, 20),
				config: body.config && typeof body.config === 'object' ? body.config : {},
				enabled: body.enabled !== false,
			},
			prefer: 'return=representation',
			query: { select: '*' },
		});
		res.status(201).json(row?.[0] || { id: admin.id });
	} catch (err) { next(err); }
});

router.patch('/content/:prefix/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest(`/rest/v1/admin_integrations?id=eq.${encodeURIComponent(req.params.id)}`, { query: { select: '*', limit: 1 } });
		const existing = rows?.[0];
		if (!existing) return res.status(404).json({ error: 'item not found' });
		const patch = {};
		const body = req.body || {};
		if (body.config !== undefined && body.config && typeof body.config === 'object') patch.config = { ...(existing.config || {}), ...body.config };
		if (body.enabled !== undefined) patch.enabled = body.enabled !== false;
		const updated = await supabaseRest(`/rest/v1/admin_integrations?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: patch, prefer: 'return=representation', query: { select: '*' },
		});
		res.json(updated?.[0] || { id: req.params.id, ...patch });
	} catch (err) { next(err); }
});

router.delete('/content/:prefix/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		await supabaseRest(`/rest/v1/admin_integrations?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE' });
		res.status(204).end();
	} catch (err) { next(err); }
});

// ── Public: site-copy overrides (no auth — marketing copy is public) ─
// Admin-curated i18n key → value pairs. The web app merges these over its
// built-in English strings so admins can rewrite page copy without code.
// Rows live under `copy:*` keys with config { key (i18n key), value }.
router.get('/content-copy', async (req, res, next) => {
	try {
		const rows = await supabaseRest('/rest/v1/admin_integrations', {
			query: { select: 'key,config', 'key': 'like.copy:%', enabled: 'eq.true', order: 'created.desc', limit: 200 },
		});
		const overrides = {};
		for (const r of rows || []) {
			const k = r?.config?.key || String(r?.key || '').replace(/^copy:/, '');
			const v = r?.config?.value;
			if (k && typeof v === 'string' && v && !(k in overrides)) overrides[k] = v;
		}
		res.json({ overrides });
	} catch (err) { next(err); }
});

// ── Company Bible (admin-only, A–Z, nothing hidden) ───────────────
// Single source of truth for every company/brand fact admins see in the
// Company widget + /admin/company page. Stored as one row in
// `admin_integrations` (key `company:profile`, config = full JSON object)
// so no migration is needed. GET returns stored config merged over
// COMPANY_DEFAULTS; PUT replaces the stored config wholesale.
export const COMPANY_DEFAULTS = {
	identity: {
		name: 'TradingBible',
		shortName: 'TB',
		tagline: 'TradingBible',
		publicLaunch: '25 December 2026 — planned public launch. Confirm the date internally before any public announcement.',
		stage: 'Pre-launch · private company · no public offering and no live regulated brokerage.',
		formation: 'TradingBible Holdings, Inc. is the intended commercial name of the Delaware stock corporation formed 28 October 2026 (file no. 10821679; good standing 3 November 2026). The filed certificate prints TradingBible Holdings. Inc.; a name correction is pending.',
		mission: 'Empower traders and investors through transparent, data-driven market intelligence, advanced financial technology, trading analytics, risk management, and accessible education.',
		vision: 'Establish TradingBible as a globally recognized financial technology ecosystem connecting professional trading tools, brokerage infrastructure, market intelligence, digital assets, and investment technology.',
		purpose: 'Develop, own, operate, license, and commercialize lawful fintech platforms, software, analytical tools, educational products, data services, and related businesses — subject to applicable licenses.',
		voice: 'Professional, precise, research-driven, globally accessible, transparent about financial risks.',
		responseSLA: 'Team responds within one business day.',
		officialDescription: 'TradingBible Holdings, Inc. is the intended commercial name of a Delaware stock corporation formed 28 October 2026 (file no. 10821679; good standing 3 November 2026). The filed certificate prints TradingBible Holdings. Inc.; a correction is pending. It owns and operates TradingBible, an integrated ecosystem of professional trading intelligence, market analytics, financial education, and trading software. Website: https://tradingbible.app. Software and education do NOT constitute authorization to provide regulated brokerage, advisory, exchange, or custodial services.',
	},
	legal: {
		legalName: 'TradingBible Holdings. Inc.',
		preferredName: 'TradingBible Holdings, Inc.',
		nameNote: 'The Delaware certificate and certified copy print “TradingBible Holdings. Inc.” with a period after Holdings. The comma form is intended and a certificate of correction is pending. Use the exact filed name for government, bank and KYC records until corrected.',
		form: 'Delaware stock corporation',
		formed: 'Formed 28 October 2026, filed 1:51 PM; Delaware file no. 10821679; in good standing as of 3 November 2026.',
		ein: 'Not yet issued — no IRS EIN notice is in company records. Do not state that an EIN is on file. Apply through the IRS and store the CP 575/147C in controlled storage.',
		duns: 'D-U-N-S 14-997-6777 — reported only; verify with D&B before external reliance.',
		naics: '511210',
		agent: 'Northwest Registered Agent Service, Inc. — registered office: 8 The Green, Suite B, Dover, Kent County, DE 19901. This is a registered office/service-of-process address, not proof of a staffed office.',
		authorizedStock: '5,000 shares authorized, par value $0.0001. The supplied record proves no issued shares or stock ledger; any issuance above 5,000 shares requires a charter amendment.',
		holdingCompany: 'TradingBible Holdings, Inc. — intended commercial name of the owner and operator of TradingBible.',
		licenseNote: 'The Delaware certificate and good-standing record are corporate credentials — NONE is a brokerage license. The EIN is not yet issued; D-U-N-S is reported only. No live client deposits until a licensed entity + banking + safeguarding exist.',
		jurisdiction: 'England & Wales (Terms); U.S. retail forex $20M minimum adjusted net capital; Nigeria substance if managed from Nigeria; brokerage structure decided with U.S. + Nigerian counsel BEFORE onboarding.',
		liabilityCap: 'Greater of 12 months fees or USD 100.',
		dataController: 'TradingBible Holdings. Inc. (filed name; intended: TradingBible Holdings, Inc.)',
		franchiseTax: 'Delaware corporate franchise tax applies; confirm current amount and due date with counsel.',
		records: 'Verified: Delaware certificate of incorporation, certified copy and 3 November 2026 good-standing certificate. Open: EIN notice, adopted bylaws, stock ledger/cap table, executed registered-agent agreement, executed virtual-office agreement, trademark assignment, material contracts, accounting records and tax filings.',
		taxNote: 'Cross-border Nigeria/US adviser required. Corporate tax, transfer-pricing and foreign-owner reporting must be confirmed with counsel.',
		fundraising: 'Distinguish issuing shares vs borrowing. NEVER advertise public shares or an IPO as already available.',
	},
	holdings: {
		status: 'ACTIVE — TradingBible Holdings. Inc. (filed name; intended commercial form: TradingBible Holdings, Inc.) owns and operates TradingBible.',
		parent: 'TradingBible Holdings. Inc. (filed name; intended commercial form: TradingBible Holdings, Inc.) — owner and operator of TradingBible.',
		ticker: 'TB',
		tickerStatus: 'Proposed future ticker — NOT reserved, NOT approved. IPO is a long-term objective, not a guaranteed outcome.',
		divisions: 'Product divisions & strategic initiatives under TradingBible Holdings, Inc. (NOT separate subsidiaries unless approved): TradingBible Terminal · Intelligence (research/SI/signals/education) · Prop (challenges/analytics) · Developer (APIs/SDKs/white-label) · Brokerage (FUTURE, regulated) · Coin (proposed TBC). Separate entities only later for regulators/investors/tax/risk.',
		coin: 'TBC — TradingBible Coin (proposed native asset)',
		coinStatus: 'Max 100,000,000 TBC. Cosmos SDK + CometBFT + Cosmos EVM. No routine minting past max. $50K = testnet budget target (not proof of funding). 90-day public testnet observation planned; mainnet conditional on legal/technical/security approvals. Any sale/staking/yield/listing needs jurisdiction-specific legal analysis. TBC IS NOT equity — never interchangeable with stock.',
		control: 'No public shares exist. A future listing may be evaluated later; do not represent TB as listed.',
	},
	brand: {
		colors: 'Signature gold · midnight black · light gold · ivory. Gold #d4af37 · light #f4e6a8 · dark #a67c1e · bg #0a0a0f · card #0f0f14 · text #f0ecdd · muted #8a8577 · dim #6a665a.',
		logo: 'Official TB logo + separate TBC token symbol (supplied by founder). Rounded dark square, gold border/chevron + dot. Bundled /logos/tradingbible-logo.png + CDN fallback. Favicon set.',
		typography: 'system-ui stack; ui-monospace for numbers.',
		voice: 'Professional, precise, research-driven, globally accessible, transparent about financial risks.',
		emailShell: 'Dark #07070a/#0b0b10, gold border, TradingBible header, footer TradingBible Holdings, Inc. (intended commercial name; filed name: TradingBible Holdings. Inc.) · tradingbible.app, tagline: Trade with a record. Review with evidence.',
		socials: 'twitter.com/tradingbible · discord.gg/tradingbible · github.com/tradingbible (+ facebook/linkedin/instagram/youtube/tiktok @tradingbible in footer).',
		attribution: '“Charts by TradingBible” / “Powered by TradingBible” only if the charting IP is genuinely ours and third-party market-data attribution is satisfied.',
	},
	contacts: {
		website: 'https://tradingbible.app',
		support: 'support@tradingbible.app',
		legal: 'legal@tradingbible.app',
		privacy: 'privacy@tradingbible.app',
		ads: 'ads@tradingbible.app',
	},
	leadership: {
		ceo: 'Malik Nlem — President, Treasurer and Director (statutory)',
		vp: 'Victor Okechukwu — Director (statutory)',
		secretary: 'Felicity Nlem — Secretary (statutory; publish only with consent)',
		quant: 'Maliba SI — AI research function (not a human officer)',
		team: 'No employee appointments beyond the statutory officers are recorded. Planned operator, engineering and research roles are listed as hiring priorities, not current team members.',
		confirmNote: 'Statutory appointments come from the incorporator’s initial resolutions: Malik Nlem — President, Treasurer and Director; Felicity Nlem — Secretary; Victor Okechukwu — Director. No CEO, CFO, COO or VP is appointed in that record; later board action is required before using those titles in execution copies or government filings.',
		advisers: 'None engaged: Goldman Sachs / Morgan Stanley / J.P. Morgan / Jefferies / Chapel Hill Denham / Renaissance Capital (proposed only). Hire Delaware + U.S. securities + Nigerian counsel + tax + regulatory first.',
	},
	markets: {
		coverage: 'Metals XAU/USD + silver · Crypto BTC/USD, ETH, SOL+ · Forex EUR/USD, GBP/USD, USD/JPY+ · U.S. (+eventually other) equities · S&P 500 / Nasdaq indices+ · Crude, natgas, copper, agriculturals · Sector + broad-market ETFs. Gold + Bitcoin are signature markets.',
		feeds: 'Binance klines (crypto, live when reachable) · CoinGecko aggregate fallback · Yahoo reference quotes/candles · Finnhub (US stocks, when keyed) · Alpha Vantage cached (25 req/day free). Licensed slots are catalogued but not configured. Every response carries source and delay; missing feeds return unavailable/empty, never synthetic prices.',
		dataStandard: 'Institutional order flow needs licensed exchange-grade data: timestamps, provenance, venue-specific depth.',
		categories: 'Forex · Gold · Bitcoin derivatives · Stocks & indices · Commodities · Crypto spot. Regulated launch starts with a manageable set.',
		mt5: 'MT_BRIDGE_URL=https://bridge.tradingbible.app (PROPOSED — not deployed, needs domain/TLS/backend) · MT_BRIDGE_TOKEN = securely-generated server secret in a secrets manager, NEVER in client apps. A custom bridge grants NO MT5 server rights and NO brokerage authorization (needs commercial MT5 arrangements).',
		liquidity: 'Evaluate institutional liquidity, FIX connectivity, broker back-office, risk engines, MT5 broker availability. Start largely externally hedged.',
	},
	product: {
		version: '1.2.0 live (documented scope — not an independent audit).',
		stack: 'React 18 + Vite + Tailwind · Node + Express 5 · Supabase Postgres RLS · Stripe (card and wallet subscription billing) · VPS Ubuntu + PM2 + Nginx + Lets Encrypt.',
		surfaces: 'Terminal Pro · journal · analytics · SI reports/coach (Premium) · signals/indicators · risk tools · backtest/paper · challenges/prop analytics · broker sync · alerts/heatmaps/order-flow · community · academy/webinars · TV · wallet/billing · API/white-label (enterprise, quoted) · TBC page · admin portal · 24-mission Pro-Guide.',
		terminal: 'Proprietary Terminal Pro + future Chart SDK as licensable assets. A charting terminal is NOT an exchange or broker — execution, custody, data redistribution, client accounts need separate agreements + authorization.',
		persistence: 'Auto-save drawings, annotations, watchlists, layouts, journal entries, prop-firm activity across sessions. Broker/prop sync must be permission-based with provider integrations.',
		auth: 'Supabase GoTrue (OTP / magic links / WebAuthn passkeys) + branded Send-Email webhook hook. RBAC, RLS, hardware-backed admin auth, key rotation, audit logs, backups, DR, pen-tests, incident response as we scale.',
	},
	monetization: {
		plans: 'Free account (Academy catalogue/community/paper trading/profile) · TradingBible Premium $19.99/mo or $199/year (all core premium features for one trader). Enterprise API, white-label and desk deployment are quoted separately. Stripe, card required for Premium. 14-day money-back on first Premium subscription.',
		lines: 'Subscriptions + developer licensing + chart widgets + institutional software + ads + education/Academy + affiliates + eligible prop-firm services. Future brokerage commissions/spreads/fees ONLY after legal + regulatory clearance.',
		academy: 'Academy catalogue: 17 learning paths, 76 courses and 347 lessons. Lifetime tuition is separate from Premium: Individual $150, Pro $199 (commercial internal-training licence), Family $299 (up to four learners), Teams $499 (up to ten learners).',
		funded: 'Funded evaluations: 16 products, maximum account $200,000, standard 80% profit split scaling to 90%, 14-day payouts to the TBC credit wallet. First funded payout refunds the entry fee in TBC credits.',
		tractionNote: 'NO verified revenue, profit, valuation, MRR, customer, or growth figures supplied — all pending confirmation, never estimated as achievements. (ARPU ~$19.99 illustrative only.)',
		payouts: 'CFD withdrawals every 14 days to TBC credit wallet (80% standard → 90% scaling; 1-step fixed 90%). First funded payout refunds entry fee in TBC credits.',
	},
	compliance: {
		kyc: 'Passkeys · session management · KYC-gated profiles (frozen after verification) · suspend/close lifecycle · AML/KYC, sanctions screening, SoF, transaction monitoring, withdrawal approvals, reconciliation, complaint handling.',
		segregation: 'Separate operating money / regulatory capital / client funds / crypto assets. Client assets are never company funding.',
		credentials: 'The Delaware certificate and good-standing record are corporate credentials, NOT licenses. The EIN is not yet issued; D-U-N-S is reported only. Brokerage legal structure decided with counsel BEFORE onboarding or deposits.',
		filings: 'U.S.: restructuring + audited financials + Form S-1 + prospectus + SEC review + exchange application + underwriting/pricing. Nigeria: issuer eligibility + SEC registration + NGX admission. The TradingBible group is Delaware-domiciled; a direct NGX Growth listing still requires issuer eligibility and regulatory approval.',
		readiness: 'Cap table · 3-yr projections · audited accounts · licenses · risk disclosures · IP records · material contracts · cybersecurity · litigation · governance · use of proceeds. Cost ranges are not verified; obtain current counsel and provider quotes before budgeting.',
	},
	roadmap: {
		phases: '0 Public launch planned 25 December 2026 → 1 Corporate formation Completed (Delaware file no. 10821679; formed 28 October 2026; good standing 3 November 2026) → 2 IRS EIN Pending (not issued) → 3 D-U-N-S Reported only; verify → 4 Platform verification Requires current audit → 5 Revenue validation Figures pending → 6 Proprietary terminal Expansion roadmap → 7 Brokerage licensing Planned → 8 TBC testnet/mainnet Planned → 9 Institutional financing Future → 10 Restructuring/IPO Long-term.',
		first90: 'Days 1–30: verify records/ownership/tax, appoint counsel, commission licensing + IPO feasibility. Days 31–60: plan/model/capital/architecture + MT5/liquidity RFQs. Days 61–90: jurisdiction shortlist + vendor quotes + prototype scope + funding/governance plan.',
		nextPriorities: 'Verify operational + financial records · meet tax/compliance (Delaware corporate franchise tax; cross-border review) · strengthen proprietary tech · decide which regulated line to pursue first.',
		strategy: 'Regulated brokerage + proprietary tech (licensing/market-data/enterprise), not commissions alone. IPO is a milestone earned via performance, not a launch prerequisite. Blueprint is a working master plan — verify all claims before banks/regulators/investors.',
	},
};

const LEGACY_COMPANY_COPY = /\bLLC\b|limited liability|ON HOLD|not formed|not yet formed|sole company|sole legal entity|formed August 10, 2026|Delaware LLC|membership interests|operating agreement/i;

export function mergeCompanyProfile(stored = {}) {
	const merged = {};
	for (const section of Object.keys(COMPANY_DEFAULTS)) {
		merged[section] = { ...COMPANY_DEFAULTS[section] };
		for (const [key, fallback] of Object.entries(COMPANY_DEFAULTS[section])) {
			const value = stored?.[section]?.[key];
			if (typeof value === 'string' && LEGACY_COMPANY_COPY.test(value)) continue;
			if (value !== undefined && value !== null && value !== '') merged[section][key] = value;
			else merged[section][key] = fallback;
		}
	}
	return merged;
}

export function companyContextText(c) {
	const d = mergeCompanyProfile(c || {});
	const pick = (o) => Object.entries(o || {}).map(([k, v]) => `${k}: ${v}`).join(' | ');
	return [
		`Identity — ${pick(d.identity)}`,
		`Legal — ${pick(d.legal)}`,
		`Holdings — ${pick(d.holdings)}`,
		`Brand — ${pick(d.brand)}`,
		`Contacts — ${pick(d.contacts)}`,
		`Leadership — ${pick(d.leadership)}`,
		`Markets — ${pick(d.markets)}`,
		`Product — ${pick(d.product)}`,
		`Monetization — ${pick(d.monetization)}`,
		`Compliance — ${pick(d.compliance)}`,
		`Roadmap — ${pick(d.roadmap)}`,
	].join('\n');
}

router.get('/company', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/admin_integrations', {
			query: { select: '*', key: 'eq.company:profile', limit: 1 },
		}).catch(() => []);
		const stored = rows?.[0]?.config && typeof rows[0].config === 'object' ? rows[0].config : {};
		const merged = mergeCompanyProfile(stored || {});
		res.json({ defaults: COMPANY_DEFAULTS, profile: merged, stored: Boolean(rows?.[0]), updated: rows?.[0]?.updated || null });
	} catch (err) { next(err); }
});

router.put('/company', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const body = req.body && typeof req.body === 'object' ? req.body : {};
		const config = {};
		for (const k of Object.keys(COMPANY_DEFAULTS)) {
			if (body[k] && typeof body[k] === 'object') config[k] = body[k];
			else config[k] = COMPANY_DEFAULTS[k];
		}
		const existing = await supabaseRest('/rest/v1/admin_integrations', {
			query: { select: 'id', key: 'eq.company:profile', limit: 1 },
		}).catch(() => []);
		let row;
		if (existing?.[0]?.id) {
			const updated = await supabaseRest(`/rest/v1/admin_integrations?id=eq.${encodeURIComponent(existing[0].id)}`, {
				method: 'PATCH', body: { config, enabled: true }, prefer: 'return=representation', query: { select: '*' },
			});
			row = updated?.[0];
		} else {
			const created = await supabaseRest('/rest/v1/admin_integrations', {
				method: 'POST',
				body: { key: 'company:profile', provider: 'admin', config, enabled: true },
				prefer: 'return=representation', query: { select: '*' },
			});
			row = created?.[0];
		}
		res.json({ ok: true, profile: config, updated: row?.updated || null });
	} catch (err) { next(err); }
});

// ── System health ────────────────────────────────────────────────
// Live service checks for the admin dashboard (replaces hardcoded ok).
router.get('/health', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const checks = {
			supabase: false,
			smtp: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
			stripe: Boolean(process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SANDBOX_SECRET_KEY),
			dnb: Boolean(process.env.DNB_CLIENT_ID && process.env.DNB_CLIENT_SECRET),
			alphaVantage: Boolean(process.env.ALPHA_VANTAGE_API_KEY),
			finnhub: Boolean(process.env.FINNHUB_API_KEY),
			market: false,
		};
		try {
			const ping = await supabaseRest('/auth/v1/admin/users', { query: { per_page: 1 } });
			checks.supabase = ping !== undefined;
		} catch { checks.supabase = false; }
		try {
			const ctrl = new AbortController();
			const t = setTimeout(() => ctrl.abort(), 4000);
			const r = await fetch('https://api.binance.com/api/v3/ping', { signal: ctrl.signal }).catch(() => null);
			checks.market = Boolean(r && r.ok);
			clearTimeout(t);
		} catch { checks.market = false; }
		res.json({
			status: checks.supabase ? 'ok' : 'degraded',
			version: API_VERSION,
			uptimeSec: Math.floor((Date.now() - BOOT_TS) / 1000),
			checks,
		});
	} catch (err) { next(err); }
});

// ── Recent API logs (in-memory ring buffer) ──────────────────────
router.get('/logs', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		res.json(logger.recent(req.query?.limit));
	} catch (err) { next(err); }
});

async function getBillingSummary() {
	const stripe = stripeClient();
	if (!stripe) return { configured: false };
	const priceToPlan = {};
	for (const [plan, price] of Object.entries(BILLING_PRICE_MAP())) if (price) priceToPlan[price] = plan;
	let mrrCents = 0;
	let activeCount = 0;
	const byPlan = {};
	let startingAfter;
	for (let page = 0; page < 10; page++) {
		const list = await stripe.subscriptions.list({ status: 'active', limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) });
		for (const sub of list.data || []) {
			activeCount++;
			for (const item of sub.items?.data || []) {
				const plan = priceToPlan[item.price?.id] || sub.metadata?.plan || 'other';
				const amt = (item.price?.unit_amount || 0) * (item.quantity || 1);
				const monthly = item.price?.recurring?.interval === 'year' ? Math.round(amt / 12) : amt;
				mrrCents += monthly;
				byPlan[plan] = (byPlan[plan] || 0) + monthly;
			}
		}
		if (!list.has_more) break;
		startingAfter = list.data?.[list.data.length - 1]?.id;
	}
	return { configured: true, mrr: mrrCents / 100, activeCount, byPlanCents: byPlan, currency: 'usd' };
}

// ── Billing summary from live Stripe data ────────────────────────
function stripeClient() {
	const key = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SANDBOX_SECRET_KEY || '';
	if (!key) return null;
	return new Stripe(key);
}

const BILLING_PRICE_MAP = () => ({
	pro: process.env.STRIPE_PRICE_PRO || '',
	elite: process.env.STRIPE_PRICE_ELITE || '',
	professional: process.env.STRIPE_PRICE_PROFESSIONAL || '',
	teams: process.env.STRIPE_PRICE_TEAMS || '',
});

router.get('/billing/summary', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		res.json(await getBillingSummary());
	} catch (err) { next(err); }
});

// Recent Stripe payments for a user (for admin refunds).
router.get('/billing/payments', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const userId = String(req.query?.userId || '').trim();
		if (!userId) return res.status(400).json({ error: 'userId required' });
		const stripe = stripeClient();
		if (!stripe) return res.status(503).json({ error: 'stripe not configured' });
		const profile = await supabase.getUserById(userId);
		const customerId = profile?.stripeCustomerId;
		if (!customerId) return res.json({ payments: [] });
		const list = await stripe.paymentIntents.list({ customer: customerId, limit: 10 });
		res.json({
			payments: (list.data || []).map((pi) => ({
				id: pi.id, amount: (pi.amount || 0) / 100, currency: pi.currency,
				status: pi.status, created: pi.created ? new Date(pi.created * 1000).toISOString() : null,
			})),
		});
	} catch (err) { next(err); }
});

// Cancel a user's active Stripe subscriptions at period end.
router.post('/billing/cancel', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const userId = String(req.body?.userId || '').trim();
		if (!userId) return res.status(400).json({ error: 'userId required' });
		const stripe = stripeClient();
		if (!stripe) return res.status(503).json({ error: 'stripe not configured' });
		const profile = await supabase.getUserById(userId);
		const customerId = profile?.stripeCustomerId;
		if (!customerId) return res.status(404).json({ error: 'no stripe customer for user' });
		const list = await stripe.subscriptions.list({ customer: customerId, status: 'active', limit: 20 });
		const canceled = [];
		for (const sub of list.data || []) {
			if (!sub.cancel_at_period_end) await stripe.subscriptions.update(sub.id, { cancel_at_period_end: true });
			canceled.push(sub.id);
		}
		res.json({ canceled });
	} catch (err) { next(err); }
});

// Refund a Stripe payment intent / charge.
router.post('/billing/refund', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const pi = String(req.body?.paymentIntentId || '').trim();
		if (!pi) return res.status(400).json({ error: 'paymentIntentId required' });
		const stripe = stripeClient();
		if (!stripe) return res.status(503).json({ error: 'stripe not configured' });
		const amount = Number(req.body?.amount);
		const refund = await stripe.refunds.create({
			payment_intent: pi,
			...(Number.isFinite(amount) && amount > 0 ? { amount: Math.round(amount * 100) } : {}),
		});
		res.json({ id: refund.id, amount: (refund.amount || 0) / 100, status: refund.status });
	} catch (err) { next(err); }
});

// ── D&B financial statements (CSV downloads) ─────────────────────
// Working Balance Sheet + Income Statement from platform records, for internal
// accountant review before any D&B upload (D-U-N-S 14-997-6777 is reported
// only until verified with D&B). D&B accepts csv ≤ 10 MB. These are
// UNaudited working summaries — have the accountant review before submitting.
const DUNS_NUMBER = '14-997-6777';
const COMPANY_LEGAL = 'TradingBible Holdings. Inc.';

function parseStatementPeriod(query) {
	const to = query?.to ? new Date(`${String(query.to).slice(0, 10)}T23:59:59Z`) : new Date();
	const from = query?.from ? new Date(`${String(query.from).slice(0, 10)}T00:00:00Z`) : new Date(Date.UTC(2026, 7, 1));
	if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
		const err = new Error('invalid from/to (use YYYY-MM-DD)');
		err.status = 400;
		throw err;
	}
	return { from, to };
}

function csvCell(v) {
	const s = String(v ?? '');
	return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function sendStatementCsv(res, filename, rows) {
	res.setHeader('Content-Type', 'text/csv; charset=utf-8');
	res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
	res.send(`${rows.map((r) => r.map(csvCell).join(',')).join('\n')}\n`);
}

async function collectLedgerRecords(from, to) {
	const [charges, refunds, bankTxns, billingEvents] = await Promise.all([
		(async () => {
			const stripe = stripeClient();
			if (!stripe) return { gross: 0, count: 0, configured: false };
			let gross = 0, count = 0, startingAfter;
			const gte = Math.floor(from.getTime() / 1000), lte = Math.floor(to.getTime() / 1000);
			for (let page = 0; page < 20; page++) {
				const list = await stripe.charges.list({ created: { gte, lte }, limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) });
				for (const c of list.data || []) {
					if (c.status === 'succeeded' && (c.currency || '').toLowerCase() === 'usd') { gross += (c.amount || 0) / 100; count++; }
				}
				if (!list.has_more) break;
				startingAfter = list.data?.[list.data.length - 1]?.id;
			}
			return { gross, count, configured: true };
		})(),
		(async () => {
			const stripe = stripeClient();
			if (!stripe) return 0;
			let total = 0, startingAfter;
			const gte = Math.floor(from.getTime() / 1000), lte = Math.floor(to.getTime() / 1000);
			for (let page = 0; page < 20; page++) {
				const list = await stripe.refunds.list({ created: { gte, lte }, limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) });
				for (const r of list.data || []) total += (r.amount || 0) / 100;
				if (!list.has_more) break;
				startingAfter = list.data?.[list.data.length - 1]?.id;
			}
			return total;
		})(),
		supabaseRest('/rest/v1/bank_transactions', { query: { select: 'kind,amount,currency,asset,status,created', order: 'created.desc', limit: 5000 } }).catch(() => []),
		supabaseRest('/rest/v1/billing_events', { query: { select: 'eventType,planName,amount,currency,status,occurredAt', order: 'occurredAt.desc', limit: 5000 } }).catch(() => []),
	]);
	const inRange = (d) => { const t = new Date(d).getTime(); return !Number.isNaN(t) && t >= from.getTime() && t <= to.getTime(); };
	const txns = (bankTxns || []).filter((t) => inRange(t.created));
	const events = (billingEvents || []).filter((e) => inRange(e.occurredAt || e.created));
	const usd = (rows) => rows.filter((t) => String(t.currency || 'USD').toUpperCase() === 'USD' && String(t.asset || 'USD').toUpperCase() !== 'TBC');
	const tbc = (rows) => rows.filter((t) => String(t.currency || '').toUpperCase() === 'TBC' || String(t.asset || '').toUpperCase() === 'TBC');
	const sumAbs = (rows) => rows.reduce((n, t) => n + Math.abs(Number(t.amount) || 0), 0);
	const OUTFLOW_KINDS = new Set(['withdraw', 'withdraw_crypto', 'pay', 'transfer_out', 'swap']);
	const usdTx = usd(txns), tbcTx = tbc(txns);
	return {
		stripe: charges, refunds,
		outflowsUsd: sumAbs(usdTx.filter((t) => OUTFLOW_KINDS.has(t.kind))),
		inflowsUsd: sumAbs(usdTx.filter((t) => !OUTFLOW_KINDS.has(t.kind))),
		outflowsTbc: sumAbs(tbcTx.filter((t) => OUTFLOW_KINDS.has(t.kind))),
		pendingUsd: sumAbs(usdTx.filter((t) => ['pending', 'processing'].includes(String(t.status)))),
		txnCount: txns.length, eventCount: events.length,
	};
}

// GET /api/admin/financials/income-statement?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/financials/income-statement', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const { from, to } = parseStatementPeriod(req.query);
		const r = await collectLedgerRecords(from, to);
		const f = (d) => d.toISOString().slice(0, 10);
		const gross = r.stripe.gross, refunds = r.refunds;
		const feesEst = r.stripe.configured ? gross * 0.029 + r.stripe.count * 0.3 : 0;
		const net = gross - refunds - feesEst - r.outflowsUsd + r.inflowsUsd;
		sendStatementCsv(res, `tradingbible-income-statement-${f(from)}-${f(to)}.csv`, [
			['TradingBible Holdings. Inc. — Income Statement (WORKING — UNAUDITED, platform records)'],
			['Legal name note', 'Filed name has a period after Holdings; comma form is intended and a correction is pending'],
			['D-U-N-S', `${DUNS_NUMBER} (reported only; verify with D&B)`],
			['Period', `${f(from)} to ${f(to)}`],
			['Generated (UTC)', new Date().toISOString()],
			[],
			['Section', 'Line', 'Amount (USD)', 'Source / notes'],
			['Revenue', 'Subscription revenue (Stripe succeeded charges)', gross.toFixed(2), r.stripe.configured ? `${r.stripe.count} charges` : 'Stripe not configured — 0'],
			['Revenue', 'Other platform inflows (bank ledger)', r.inflowsUsd.toFixed(2), `${r.txnCount} ledger txns in period`],
			['Revenue', 'TOTAL REVENUE', (gross + r.inflowsUsd).toFixed(2), ''],
			['Deductions', 'Refunds issued', refunds.toFixed(2), 'Stripe refunds'],
			['Deductions', 'Processing fees (ESTIMATE 2.9% + $0.30/txn)', feesEst.toFixed(2), 'Estimate only — confirm in Stripe dashboard'],
			['Expenses', 'Platform outflows paid (withdrawals, payouts, purchases)', r.outflowsUsd.toFixed(2), 'bank ledger, completed + pending'],
			['Expenses', `TBC-denominated outflows (memo, in TBC)`, r.outflowsTbc.toFixed(2), 'Not converted — settle TBC/USD rate with accountant'],
			['Total', 'NET INCOME, platform records (WORKING — UNAUDITED)', net.toFixed(2), 'Have accountant review before D&B upload'],
			[],
			['Disclaimer', 'Working summary from platform records only. Excludes payroll, contractors, infrastructure, marketing, taxes, and non-USD activity. Not audited or reviewed. Not a complete financial statement.'],
		]);
	} catch (err) { next(err); }
});

// GET /api/admin/financials/balance-sheet?asof=YYYY-MM-DD
router.get('/financials/balance-sheet', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const asof = req.query?.asof ? new Date(`${String(req.query.asof).slice(0, 10)}T23:59:59Z`) : new Date();
		if (Number.isNaN(asof.getTime())) { const e = new Error('invalid asof (use YYYY-MM-DD)'); e.status = 400; throw e; }
		const from = new Date(Date.UTC(2026, 7, 1));
		const r = await collectLedgerRecords(from, asof);
		const f = (d) => d.toISOString().slice(0, 10);
		let mrr = 0, subs = 0;
		try {
			const s = await getBillingSummary();
			if (s?.configured) { mrr = Number(s.mrr) || 0; subs = Number(s.activeCount) || 0; }
		} catch { /* MRR stays 0 */ }
		const cash = r.stripe.gross - r.refunds - r.outflowsUsd + r.inflowsUsd;
		const pending = r.pendingUsd;
		const assets = cash + mrr;
		const equity = assets - pending;
		sendStatementCsv(res, `tradingbible-balance-sheet-${f(asof)}.csv`, [
			['TradingBible Holdings. Inc. — Balance Sheet (WORKING — UNAUDITED, platform records)'],
			['Legal name note', 'Filed name has a period after Holdings; comma form is intended and a correction is pending'],
			['D-U-N-S', `${DUNS_NUMBER} (reported only; verify with D&B)`],
			['As of', f(asof)],
			['Generated (UTC)', new Date().toISOString()],
			[],
			['Section', 'Line', 'Amount (USD)', 'Source / notes'],
			['Assets', 'Cash collected, net of refunds and recorded outflows (since 2026-08-01)', cash.toFixed(2), 'Stripe + bank ledger'],
			['Assets', 'Active subscription MRR (receivables proxy, 1 month)', mrr.toFixed(2), `${subs} active subscribers`],
			['Assets', 'TOTAL ASSETS', assets.toFixed(2), ''],
			['Liabilities', 'Pending payouts / withdrawals', pending.toFixed(2), 'bank ledger pending + processing'],
			['Liabilities', 'TOTAL LIABILITIES', pending.toFixed(2), 'Excludes taxes, payables, debt — accountant to add'],
			['Equity', "Owner's equity / retained (plug — accountant to finalize)", equity.toFixed(2), 'Assets minus liabilities'],
			[],
			['Disclaimer', 'Working summary from platform records only. Not audited or reviewed. Excludes bank balances, Stripe unsettled funds, TBC treasury, fixed assets, taxes, and debt. Not a complete financial statement.'],
		]);
	} catch (err) { next(err); }
});

// ── Real integration connectivity tests ──────────────────────────
router.post('/integrations/test', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const kind = String(req.body?.kind || '').toLowerCase();
		if (kind === 'smtp') {
			const host = String(req.body?.host || '').trim();
			const port = Number(req.body?.port) || 587;
			if (!host) return res.status(400).json({ ok: false, error: 'host required' });
			const tx = createTransport({
				host, port, secure: port === 465,
				auth: req.body?.user ? { user: String(req.body.user), pass: String(req.body?.pass || '') } : undefined,
				connectionTimeout: 8000,
			});
			await tx.verify();
			return res.json({ ok: true, detail: 'SMTP handshake verified' });
		}
		if (kind === 'url') {
			const url = String(req.body?.url || '').trim();
			if (!/^https?:\/\//i.test(url)) return res.status(400).json({ ok: false, error: 'http(s) url required' });
			const ctrl = new AbortController();
			const t = setTimeout(() => ctrl.abort(), 8000);
			try {
				const r = await fetch(url, { method: 'GET', signal: ctrl.signal });
				return res.json({ ok: r.ok, detail: `HTTP ${r.status}` });
			} finally { clearTimeout(t); }
		}
		if (kind === 'supabase') {
			const url = String(req.body?.url || '').replace(/\/+$/, '');
			const key = String(req.body?.key || '');
			if (!url || !key) return res.status(400).json({ ok: false, error: 'url + key required' });
			const r = await fetch(`${url}/auth/v1/health`, { headers: { apikey: key } });
			return res.json({ ok: r.ok, detail: `Auth health HTTP ${r.status}` });
		}
		if (kind === 'stripe') {
			const key = String(req.body?.key || '');
			if (!key) return res.status(400).json({ ok: false, error: 'secret key required' });
			const s = new Stripe(key);
			const bal = await s.balance.retrieve();
			return res.json({ ok: true, detail: `balance reachable (${(bal?.available?.[0]?.currency || '').toUpperCase()})` });
		}
		if (kind === 'alpha_vantage') {
			const key = process.env.ALPHA_VANTAGE_API_KEY || '';
			if (!key) return res.json({ ok: false, error: 'ALPHA_VANTAGE_API_KEY not set on server' });
			const ctrl = new AbortController();
			const t = setTimeout(() => ctrl.abort(), 10000);
			try {
				const r = await fetch(`https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=IBM&apikey=${encodeURIComponent(key)}`, { signal: ctrl.signal });
				const j = await r.json().catch(() => ({}));
				const q = j?.['Global Quote']?.['05. price'];
				return res.json(q ? { ok: true, detail: `GLOBAL_QUOTE live (IBM $${q})` } : { ok: false, error: 'no quote returned (rate limit?)' });
			} finally { clearTimeout(t); }
		}
		if (kind === 'finnhub') {
			const key = process.env.FINNHUB_API_KEY || '';
			if (!key) return res.json({ ok: false, error: 'FINNHUB_API_KEY not set on server' });
			const ctrl = new AbortController();
			const t = setTimeout(() => ctrl.abort(), 10000);
			try {
				const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${encodeURIComponent(key)}`, { signal: ctrl.signal });
				const j = await r.json().catch(() => ({}));
				return res.json(j?.c ? { ok: true, detail: `quote live (AAPL $${j.c})` } : { ok: false, error: 'no quote returned' });
			} finally { clearTimeout(t); }
		}
		if (kind === 'binance') {
			const ctrl = new AbortController();
			const t = setTimeout(() => ctrl.abort(), 8000);
			try {
				const r = await fetch('https://api.binance.com/api/v3/ping', { signal: ctrl.signal });
				return res.json(r.ok ? { ok: true, detail: 'public market data reachable (no key needed)' } : { ok: false, error: `HTTP ${r.status}` });
			} finally { clearTimeout(t); }
		}
		return res.status(400).json({ ok: false, error: 'unknown kind (smtp|url|supabase|stripe|alpha_vantage|finnhub|binance)' });
	} catch (err) {
		return res.json({ ok: false, error: String(err?.message || err).slice(0, 200) });
	}
});

// ── Server-side API keys (sha256, verifiable, revocable) ─────────
const sha256 = (v) => createHash('sha256').update(String(v)).digest('hex');

router.get('/api-keys', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/admin_api_keys', { query: { select: '*', order: 'created.desc', limit: 500 } });
		res.json((rows || []).map((r) => ({
			id: r.id, name: r.name, enabled: r.enabled !== false,
			created: r.created, lastUsedAt: r.lastUsedAt || r.lastusedat || null,
			usageCount: r.usageCount ?? r.usagecount ?? 0,
			permissions: r.permissions || [], assignedTo: r.assignedTo || r.assignedto || null,
			expiresAt: r.expiresAt || r.expiresat || null,
			hint: String(r.keyhash || '').slice(0, 6),
		})));
	} catch (err) { next(err); }
});

router.post('/api-keys', supabaseAuth, async (req, res, next) => {
	try {
		const admin = await assertAdmin(req);
		const name = String(req.body?.name || 'Untitled key').trim().slice(0, 60);
		const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.map(String).slice(0, 20) : [];
		const assignedTo = String(req.body?.assignedTo || '').trim().slice(0, 120) || null;
		const expiresAt = req.body?.expiresAt ? new Date(String(req.body.expiresAt)).toISOString() : null;
		const plain = `tb_live_${randomBytes(24).toString('hex')}`;
		const created = await supabaseRest('/rest/v1/admin_api_keys', {
			method: 'POST',
			body: { owner: admin.id, name, keyhash: sha256(plain), enabled: true, permissions, assignedTo, expiresAt, usageCount: 0 },
			prefer: 'return=representation', query: { select: '*' },
		});
		const row = created?.[0] || {};
		res.status(201).json({ id: row.id, name, key: plain, hint: sha256(plain).slice(0, 6) });
	} catch (err) { next(err); }
});

router.post('/api-keys/verify', async (req, res) => {
	try {
		const key = String(req.body?.key || '');
		if (!key) return res.status(400).json({ valid: false });
		const rows = await supabaseRest('/rest/v1/admin_api_keys', {
			query: { select: '*', keyhash: `eq.${sha256(key)}`, limit: 1 },
		});
		const row = rows?.[0];
		if (!row) return res.json({ valid: false, reason: 'unknown' });
		if (row.enabled === false) return res.json({ valid: false, reason: 'revoked' });
		const exp = row.expiresAt || row.expiresat;
		if (exp && new Date(exp).getTime() < Date.now()) return res.json({ valid: false, reason: 'expired' });
		const usage = Number(row.usageCount ?? row.usagecount ?? 0) + 1;
		await supabaseRest(`/rest/v1/admin_api_keys?id=eq.${encodeURIComponent(row.id)}`, {
			method: 'PATCH', body: { lastUsedAt: new Date().toISOString(), usageCount: usage },
		}).catch(() => {});
		res.json({ valid: true, name: row.name, permissions: row.permissions || [] });
	} catch {
		res.status(500).json({ valid: false });
	}
});

router.patch('/api-keys/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const updated = await supabaseRest(`/rest/v1/admin_api_keys?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: { enabled: req.body?.enabled !== false },
			prefer: 'return=representation', query: { select: 'id,enabled' },
		});
		res.json(updated?.[0] || { id: req.params.id });
	} catch (err) { next(err); }
});

router.delete('/api-keys/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		await supabaseRest(`/rest/v1/admin_api_keys?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE' });
		res.status(204).end();
	} catch (err) { next(err); }
});

// ── Jobs board management (postings + applications) ──────────────
router.get('/jobs/postings', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/job_postings', {
			query: { select: '*', order: 'created.desc', limit: 200 },
		});
		res.json(rows || []);
	} catch (err) { next(err); }
});

router.post('/jobs/postings', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const title = String(req.body?.title || '').trim().slice(0, 120);
		if (!title) return res.status(400).json({ error: 'title required' });
		const created = await supabaseRest('/rest/v1/job_postings', {
			method: 'POST',
			body: {
				title,
				department: String(req.body?.department || 'Academy').slice(0, 60),
				employmentType: String(req.body?.employmentType || 'full-time').slice(0, 40),
				location: String(req.body?.location || 'Remote').slice(0, 80),
				description: String(req.body?.description || '').slice(0, 8000),
				requirements: String(req.body?.requirements || '').slice(0, 4000),
				status: req.body?.status === 'closed' ? 'closed' : 'open',
			},
			prefer: 'return=representation', query: { select: '*' },
		});
		res.status(201).json(created?.[0] || {});
	} catch (err) { next(err); }
});

// POST /admin/jobs/seed-company — idempotent company-wide hiring plan.
// Adds only missing role titles; never edits or closes an existing posting.
router.post('/jobs/seed-company', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const existing = await supabaseRest('/rest/v1/job_postings', {
			query: { select: 'id,title', limit: 500 },
		});
		const have = new Set((existing || []).map((row) => String(row.title || '').trim().toLowerCase()));
		const missing = companyJobs.filter((job) => !have.has(String(job.title).trim().toLowerCase()));
		const inserted = [];
		for (const job of missing) {
			try {
				const row = await supabaseRest('/rest/v1/job_postings', {
					method: 'POST',
					body: {
						title: job.title,
						department: job.department,
						employmentType: job.employmentType,
						location: job.location,
						description: job.description,
						requirements: job.requirements,
						status: 'open',
						auto_accept: false,
						hiring: job.hiring,
					},
					prefer: 'return=representation',
					query: { select: 'id,title' },
				});
				inserted.push(row?.[0] || { title: job.title });
			} catch (err) {
				logger.warn('company role seed skipped', job.title, String(err));
			}
		}
		res.status(201).json({ inserted: inserted.length, skipped: missing.length - inserted.length, total: companyJobs.length, rows: inserted });
	} catch (err) { next(err); }
});

router.patch('/jobs/postings/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const patch = {};
		for (const k of ['title', 'department', 'employmentType', 'location', 'description', 'requirements']) {
			if (req.body?.[k] !== undefined) patch[k] = String(req.body[k]).slice(0, 8000);
		}
		if (req.body?.status !== undefined) patch.status = req.body.status === 'closed' ? 'closed' : 'open';
		if (req.body?.auto_accept !== undefined) patch.auto_accept = req.body.auto_accept === true;
		if (req.body?.hiring !== undefined && typeof req.body.hiring === 'object' && req.body.hiring !== null) {
			// Merge over the stored config: partial edits (e.g. just the
			// deadline) must never wipe salary, screening, or trial setups.
			let stored = {};
			try {
				const cur = await supabaseRest(`/rest/v1/job_postings?id=eq.${encodeURIComponent(req.params.id)}`, {
					query: { select: 'hiring', limit: 1 },
				});
				if (cur?.[0]?.hiring && typeof cur[0].hiring === 'object') stored = cur[0].hiring;
			} catch { /* column missing → fresh object; fallback below saves rest */ }
			const merged = { ...stored, ...req.body.hiring };
			const closesRaw = String(merged.closes_at ?? '').trim();
			const closesAt = closesRaw && !Number.isNaN(Date.parse(closesRaw)) ? new Date(closesRaw).toISOString() : null;
			const freqRaw = String(merged.salary_freq || 'monthly').toLowerCase();
			patch.hiring = {
				screening: Array.isArray(merged.screening) ? merged.screening.slice(0, 8).map((q) => ({ q: String(q?.q || q || '').slice(0, 280), required: q?.required !== false })) : [],
				samples_required: merged.samples_required === true,
				trial_task: String(merged.trial_task || '').slice(0, 2000),
				trial_days: Math.max(1, Math.min(90, Number(merged.trial_days) || 14)),
				salary_tbc: Math.max(0, Math.round((Number(merged.salary_tbc) || 0) * 100) / 100),
				salary_freq: ['weekly', 'monthly'].includes(freqRaw) ? freqRaw : 'monthly',
				closes_at: closesAt,
			};
		}
		let updated;
		try {
			updated = await supabaseRest(`/rest/v1/job_postings?id=eq.${encodeURIComponent(req.params.id)}`, {
				method: 'PATCH', body: patch, prefer: 'return=representation', query: { select: '*' },
			});
		} catch (err) {
			// Column added after deploy via Table Editor: if it is still
			// missing, save everything else instead of failing the edit.
			if (/auto_accept|hiring/i.test(String(err))) {
				delete patch.auto_accept;
				delete patch.hiring;
				updated = await supabaseRest(`/rest/v1/job_postings?id=eq.${encodeURIComponent(req.params.id)}`, {
					method: 'PATCH', body: patch, prefer: 'return=representation', query: { select: '*' },
				});
			} else throw err;
		}
		res.json(updated?.[0] || { id: req.params.id });
	} catch (err) { next(err); }
});

// ── POST /admin/jobs/applications/:id/hire — accept + auto-provision ──
// Creates (or upgrades) the login, assigns the staff role, and sends the
// invite email. The temp password is returned ONLY here (admin eyes) — never
// through the public apply flow.
router.post('/jobs/applications/:id/hire', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const apps = await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(req.params.id)}`, {
			query: { select: '*', limit: 1 },
		});
		const app = apps?.[0];
		if (!app) return res.status(404).json({ error: 'application not found' });
		if (app.status === 'hired') return res.json({ hired: true, already: true, email: app.email });
		// ── Compliance-first hiring gate (global workforce policy) ──
		// No one starts work until the lawful hiring structure is confirmed:
		// work country + region, arrangement (direct/EOR/contractor/
		// subsidiary/PEO), localized agreement, IP assignment, payroll
		// readiness, and manager approval. Stored on the application row
		// (best-effort: older DBs without the column still enforce the gate).
		const ARRANGEMENTS = ['direct', 'eor', 'contractor', 'subsidiary', 'peo'];
		const comp = req.body?.compliance && typeof req.body.compliance === 'object' ? req.body.compliance : {};
		const missing = [];
		if (!String(comp.workCountry || '').trim()) missing.push('work country');
		if (!String(comp.workRegion || '').trim()) missing.push('work state/region');
		if (!ARRANGEMENTS.includes(String(comp.arrangement || '').toLowerCase())) missing.push('hiring arrangement (direct, EOR, contractor, subsidiary, or PEO)');
		if (comp.agreementSigned !== true) missing.push('localized employment agreement signed');
		if (comp.ipAssigned !== true) missing.push('IP assignment + confidentiality confirmed');
		if (comp.payrollReady !== true) missing.push('payroll registration / EOR coverage confirmed');
		if (comp.managerApproved !== true) missing.push('manager approval to hire');
		if (missing.length) {
			return res.status(422).json({ error: `compliance gate: confirm ${missing.join('; ')} before hiring`, missing });
		}
		const compliance = {
			workCountry: String(comp.workCountry).trim().slice(0, 80),
			workRegion: String(comp.workRegion).trim().slice(0, 80),
			arrangement: String(comp.arrangement).toLowerCase(),
			agreementSigned: true, ipAssigned: true, payrollReady: true, managerApproved: true,
			note: String(comp.note || '').slice(0, 500),
			confirmedAt: new Date().toISOString(),
		};
		try {
			await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(req.params.id)}`, {
				method: 'PATCH', body: { compliance }, query: { select: 'id' },
			});
		} catch (err) {
			// Older DBs without the compliance column: enforce the gate from
			// the request body and continue. Run APPLY_HIRING_COMPLIANCE.sql
			// once to persist compliance per application.
			if (!/compliance|column/i.test(String(err?.message || err))) throw err;
			logger.warn('hiring compliance column missing, gate enforced from request only');
		}
		// Collection window: how many BSD candidates are in the pool and
		// whether the window is still open (admin may still hire early).
		let poolSize = 0;
		try {
			const pool = await supabaseRest('/rest/v1/job_applications', {
				query: { select: 'id', jobId: `eq.${encodeURIComponent(app.jobId || '')}`, limit: 500 },
			});
			poolSize = (pool || []).length;
		} catch { /* advisory only */ }
		// Posting joined in code (not via FK embed) so hiring works even if
		// the jobId relation was never created in the dashboard.
		let posting = {};
		if (app.jobId) {
			try {
				const posts = await supabaseRest(`/rest/v1/job_postings?id=eq.${encodeURIComponent(app.jobId)}`, {
					query: { select: 'id,title,department,hiring', limit: 1 },
				});
				if (posts?.[0]) posting = posts[0];
			} catch {
				const posts = await supabaseRest(`/rest/v1/job_postings?id=eq.${encodeURIComponent(app.jobId)}`, {
					query: { select: 'id,title,department', limit: 1 },
				}).catch(() => null);
				if (posts?.[0]) posting = posts[0];
			}
		}
		const result = await provisionEmployee({
			name: app.name, email: app.email, posting,
			staffMeta: {
				appId: app.id || req.params.id,
				title: posting?.title || null,
				arrangement: compliance.arrangement,
				workCountry: compliance.workCountry,
				workRegion: compliance.workRegion,
			},
		});
		const updated = await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: { status: 'hired' }, prefer: 'return=representation', query: { select: '*' },
		});
		const closesAt = posting?.hiring && typeof posting.hiring === 'object' ? posting.hiring.closes_at || null : null;
		res.json({
			hired: true,
			email: app.email,
			role: result.role,
			loginCreated: result.created,
			tempPassword: result.tempPassword,
			application: updated?.[0] || { id: req.params.id, status: 'hired' },
			poolSize,
			closesAt,
			windowOpen: closesAt ? Date.now() < Date.parse(closesAt) : false,
		});
	} catch (err) { next(err); }
});

// ── POST /admin/jobs/staff — add a company employee directly ──────────
// The admin does not need a public job application to create an employee.
// This route writes the controlled application record, provisions the login,
// staff role, employee number, ID-card profile, payroll metadata and
// onboarding checklist in one transaction-like sequence. The compliance
// confirmations are still required; the route never invents a signed
// agreement, work authorization or payroll registration.
router.post('/jobs/staff', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const body = req.body && typeof req.body === 'object' ? req.body : {};
		const name = String(body.name || '').trim().slice(0, 120);
		const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
		const title = String(body.title || '').trim().slice(0, 120);
		const department = String(body.department || '').trim().slice(0, 120) || 'Company';
		const workCountry = String(body.workCountry || '').trim().slice(0, 80);
		const workRegion = String(body.workRegion || '').trim().slice(0, 80);
		const arrangement = String(body.arrangement || '').trim().toLowerCase();
		const location = String(body.location || '').trim().slice(0, 120);
		const phone = String(body.phone || '').trim().slice(0, 40);
		const salaryTbc = Math.max(0, Math.round((Number(body.salary_tbc) || 0) * 100) / 100);
		const salaryFreq = ['weekly', 'monthly'].includes(String(body.salary_freq || '').toLowerCase())
			? String(body.salary_freq).toLowerCase()
			: 'monthly';
		const trialDays = Math.max(1, Math.min(90, Number(body.trial_days) || 14));
		const startDate = body.startDate && !Number.isNaN(Date.parse(body.startDate))
			? new Date(body.startDate).toISOString()
			: new Date().toISOString();
		const validArrangements = ['direct', 'eor', 'contractor', 'subsidiary', 'peo'];
		const compliance = body.compliance && typeof body.compliance === 'object' ? body.compliance : {};
		const missing = [];
		if (!name) missing.push('full name');
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) missing.push('valid work email');
		if (!title) missing.push('job title');
		if (!department) missing.push('department');
		if (!workCountry) missing.push('work country');
		if (!workRegion) missing.push('work state/region');
		if (!validArrangements.includes(arrangement)) missing.push('hiring arrangement');
		if (compliance.agreementSigned !== true) missing.push('signed employment agreement');
		if (compliance.ipAssigned !== true) missing.push('IP assignment and confidentiality');
		if (compliance.payrollReady !== true) missing.push('payroll registration or EOR coverage');
		if (compliance.managerApproved !== true) missing.push('manager approval');
		if (missing.length) return res.status(422).json({ error: `compliance gate: confirm ${missing.join('; ')}`, missing });

		const existing = await supabaseRest('/rest/v1/job_applications', {
			query: { select: 'id,email,status', email: `eq.${email}`, status: 'eq.hired', limit: 1 },
		}).catch(() => []);
		if (existing?.[0]) {
			return res.status(409).json({ error: 'An employee with this work email already exists in the company roster.' });
		}

		const now = new Date().toISOString();
		const complianceRecord = {
			workCountry, workRegion, arrangement,
			agreementSigned: true, ipAssigned: true, payrollReady: true, managerApproved: true,
			note: String(compliance.note || '').slice(0, 500),
			confirmedAt: now,
			source: 'direct-admin-appointment',
		};
		const baseApplication = {
			name,
			email,
			phone: phone || null,
			coverLetter: 'Direct company appointment recorded by an administrator. No public job application was submitted.',
			status: 'hired',
		};
		const staffCardSeed = {
			source: 'direct',
			profileSlug: slugifyStaffName(name),
			title,
			department,
			workEmail: email,
			phone: phone || null,
			location: location || null,
			workCountry,
			workRegion,
			arrangement,
			salary_tbc: salaryTbc,
			salary_freq: salaryFreq,
			startDate,
			updatedAt: now,
		};
		let applicationRows;
		try {
			applicationRows = await supabaseRest('/rest/v1/job_applications', {
				method: 'POST',
				body: { ...baseApplication, compliance: complianceRecord, checks: { staffCard: staffCardSeed } },
				prefer: 'return=representation',
				query: { select: '*' },
			});
		} catch (err) {
			// Older projects may not have the checks/compliance columns yet.
			// The employee profile and users.user_settings.staff still carry
			// the complete record; retry with the core application fields.
			if (!/checks|compliance|column/i.test(`${err?.message || err}`)) throw err;
			logger.warn('direct employee: optional application columns missing, retrying core row');
			applicationRows = await supabaseRest('/rest/v1/job_applications', {
				method: 'POST',
				body: baseApplication,
				prefer: 'return=representation',
				query: { select: '*' },
			});
		}
		const application = applicationRows?.[0];
		if (!application?.id) throw new Error('could not create the employee record');

		const onboarding = {
			status: 'in_progress',
			createdAt: now,
			checklist: [
				{ id: 'profile', label: 'Employee profile and ID card', done: true },
				{ id: 'workspace', label: 'Company workspace access', done: true },
				{ id: 'payroll', label: 'Payroll and contract-credit setup', done: salaryTbc > 0 },
				{ id: 'agreement', label: 'Signed employment agreement', done: true },
				{ id: 'ip', label: 'IP assignment and confidentiality', done: true },
				{ id: 'security', label: 'Account security and two-factor authentication', done: false },
			],
		};
		const result = await provisionEmployee({
			name,
			email,
			posting: { title, department, hiring: { trial_days: trialDays, salary_tbc: salaryTbc, salary_freq: salaryFreq } },
			staffMeta: {
				appId: application.id,
				title,
				department,
				workCountry,
				workRegion,
				arrangement,
				phone,
				location,
				salary_tbc: salaryTbc,
				salary_freq: salaryFreq,
				workEmail: email,
				startDate,
				onboarding,
			},
			roleOverride: { role: 'trader', accountType: 'trader' },
		});

		const card = {
			...(result.staff || {}),
			source: 'direct',
			profileSlug: slugifyStaffName(name),
			title,
			department,
			workEmail: email,
			phone: phone || null,
			location: location || null,
			workCountry,
			workRegion,
			arrangement,
			salary_tbc: salaryTbc,
			salary_freq: salaryFreq,
			startDate,
			updatedAt: now,
		};
		await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(application.id)}`, {
			method: 'PATCH',
			body: { checks: { ...(application.checks || {}), staffCard: card } },
			query: { select: 'id' },
		}).catch((err) => logger.warn('direct employee: staff card mirror failed', String(err)));

		res.status(201).json({
			created: true,
			applicationId: application.id,
			employee: {
				id: result.authId,
				name,
				email,
				title,
				department,
				employeeId: result.employeeId,
				startDate,
				salary_tbc: salaryTbc,
				salary_freq: salaryFreq,
				onboarding,
			},
			loginCreated: result.created,
			tempPassword: result.tempPassword,
		});
	} catch (err) { next(err); }
});

// ── Probation review queue ─────────────────────────────────────────
// Every hire starts on probation (trial_ends_at, default 14 days — per
// posting trial_days). Confirm graduates them to full employee.
router.get('/jobs/trials', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/users', {
			query: { select: 'id,email,username,name,role,trial_ends_at', trial_ends_at: 'not.is.null', order: 'trial_ends_at.asc', limit: 200 },
		}).catch((err) => {
			if (/trial_ends_at/i.test(String(err))) return [];
			throw err;
		});
		res.json(rows || []);
	} catch (err) { next(err); }
});

router.post('/jobs/trials/:id/confirm', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const updated = await supabaseRest(`/rest/v1/users?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: { trial_ends_at: null }, prefer: 'return=representation', query: { select: 'id,email' },
		});
		res.json({ confirmed: true, user: updated?.[0] || { id: req.params.id } });
	} catch (err) { next(err); }
});

// ── TBC payroll (staff paid in TBC only) ─────────────────────────────
// Salaries are denominated in TBC (1 TBC = 1 KWD). The admin funds payroll
// from their own TBC balance (convert cash → TBC in the wallet first).
// Employees cash out themselves: TBC → USD convert, then bank withdrawal.
// GET returns the payroll roster (hired applications + posting salaries);
// POST executes one run and reports per-person results (never partial-silent).
router.get('/jobs/payroll', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const apps = await supabaseRest('/rest/v1/job_applications', {
			query: { select: 'id,name,email,status,jobId,created,checks', status: 'eq.hired', order: 'created.asc', limit: 500 },
		}).catch(() => []);
		const ids = [...new Set((apps || []).map((a) => a.jobId).filter(Boolean))];
		let hiringById = {};
		if (ids.length) {
			const posts = await supabaseRest('/rest/v1/job_postings', {
				query: { select: 'id,title,department,hiring', id: `in.(${ids.map((x) => encodeURIComponent(x)).join(',')})`, limit: 200 },
			}).catch(() => null);
			for (const q of posts || []) hiringById[q.id] = { title: q.title, department: q.department || null, hiring: q.hiring && typeof q.hiring === 'object' ? q.hiring : {} };
		}
		// Merge the staff card profile (photo, company email, employee number,
		// department, ...) stored on users.user_settings.staff at hire time or
		// via the ID-card editor. Matched by email; missing profile is fine.
		const emails = [...new Set((apps || []).map((a) => String(a.email || '').trim().toLowerCase()).filter(Boolean))];
		const staffByEmail = {};
		if (emails.length) {
			const users = await supabaseRest('/rest/v1/users', {
				query: { select: 'id,email,name,user_settings', email: `in.(${emails.join(',')})`, limit: 500 },
			}).catch(() => []);
			for (const u of users || []) {
				const s = u.user_settings && typeof u.user_settings === 'object' && u.user_settings.staff && typeof u.user_settings.staff === 'object' ? u.user_settings.staff : {};
				staffByEmail[String(u.email || '').trim().toLowerCase()] = { userId: u.id, profileName: u.name || null, ...s };
			}
		}
		const slugs = staffSlugMap(apps);
		res.json((apps || []).map((a) => {
			const userStaff = staffByEmail[String(a.email || '').trim().toLowerCase()] || {};
			// Newer cards may exist only on the application (staff hired
			// before login provisioning, or an invite never accepted).
			const s = mergeStaffCard(userStaff, staffCardFromApplication(a));
			return {
				id: a.id, appId: a.id,
				name: s.profileName || a.name, email: a.email,
				profileSlug: slugs.get(a.id)?.slug || null,
				// Manual overrides (set in the ID-card editor or by a direct
				// appointment) win over the posting defaults.
				title: s.title || hiringById[a.jobId]?.title || 'Opening',
				salary_tbc: Number(s.salary_tbc) || Number(hiringById[a.jobId]?.hiring?.salary_tbc) || 0,
				salary_freq: s.salary_freq || hiringById[a.jobId]?.hiring?.salary_freq || 'monthly',
				hiredAt: s.hiredAt || a.created || null,
				userId: s.userId || null,
				photoUrl: s.photoUrl || null,
				workEmail: s.workEmail || null,
				employeeId: s.employeeId || null,
				department: s.department || hiringById[a.jobId]?.department || null,
				phone: s.phone || null,
				location: s.location || null,
				bio: s.bio || null,
				skills: Array.isArray(s.skills) ? s.skills : [],
				socials: s.socials && typeof s.socials === 'object' ? s.socials : null,
				emergencyContact: s.emergencyContact && typeof s.emergencyContact === 'object' ? s.emergencyContact : null,
				verified: Boolean(s.verified),
			};
		}));
	} catch (err) { next(err); }
});

router.get('/jobs/payroll/history', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/bank_transactions', {
			query: { select: 'owner,amount,created,reference', kind: 'eq.tbc_receive', reference: 'like.payroll:%', order: 'created.desc', limit: 2000 },
		}).catch(() => []);
		const byOwner = {};
		for (const t of rows || []) {
			const o = byOwner[t.owner] || (byOwner[t.owner] = { owner: t.owner, totalPaidTbc: 0, runs: 0, lastPaidAt: null, periods: [] });
			o.totalPaidTbc += Number(t.amount) || 0;
			o.runs++;
			if (!o.lastPaidAt || String(t.created) > String(o.lastPaidAt)) o.lastPaidAt = t.created;
			const period = String(t.reference || '').replace(/^payroll:/, '');
			if (period && !o.periods.includes(period)) o.periods.push(period);
		}
		res.json(Object.values(byOwner));
	} catch (err) { next(err); }
});

router.post('/jobs/payroll', supabaseAuth, async (req, res, next) => {
	try {
		const admin = await assertAdmin(req);
		const payments = Array.isArray(req.body?.payments) ? req.body.payments : [];
		const clean = payments
			.map((x) => ({ email: String(x?.email || '').trim().toLowerCase(), tbc: Math.round((Number(x?.tbc) || 0) * 100) / 100 }))
			.filter((x) => x.email.includes('@') && x.tbc > 0)
			.slice(0, 200);
		if (!clean.length) return res.status(422).json({ error: 'no valid payments' });
		const total = Math.round(clean.reduce((n, x) => n + x.tbc, 0) * 100) / 100;
		const fund = await balances(admin.id).catch(() => ({ tbc: 0 }));
		if ((fund?.tbc || 0) < total) {
			return res.status(422).json({ error: `insufficient TBC — run needs ${total}, balance has ${Math.round((fund?.tbc || 0) * 100) / 100}. Convert cash → TBC first.` });
		}
		const note = String(req.body?.note || '').slice(0, 60) || new Date().toISOString().slice(0, 7);
		const results = [];
		for (const x of clean) {
			try {
				const peers = await supabaseRest('/rest/v1/users', {
					query: { select: 'id,email', email: `eq.${x.email}`, limit: 1 }, // RAW: URLSearchParams encodes
				}).catch(() => []);
				if (!peers?.[0]) throw new Error('no member with that email');
				await supabaseRest('/rest/v1/bank_transactions', {
					method: 'POST',
					body: { owner: admin.id, kind: 'tbc_send', amount: -x.tbc, currency: 'TBC', status: 'completed', reference: `payroll:${note}`, counterparty: 'member', asset: 'TBC', fiatValue: 0 },
					prefer: 'return=representation',
				});
				await supabaseRest('/rest/v1/bank_transactions', {
					method: 'POST',
					body: { owner: peers[0].id, kind: 'tbc_receive', amount: x.tbc, currency: 'TBC', status: 'completed', reference: `payroll:${note}`, counterparty: 'member', asset: 'TBC', fiatValue: 0 },
					prefer: 'return=representation',
				});
				results.push({ email: x.email, tbc: x.tbc, ok: true });
			} catch (err) { results.push({ email: x.email, tbc: x.tbc, ok: false, error: String(err?.message || err).slice(0, 120) }); }
		}
		res.json({ run: note, total, paid: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, results });
	} catch (err) { next(err); }
});

// ── PATCH /admin/jobs/staff/:id/card — edit ID-card profile fields ─────
// Everything card-specific (photo, company email, employee number,
// department, phone, location, bio, title, skills, socials, emergency
// contact) is mirrored to job_applications.checks.staffCard and, when a
// login exists, users.user_settings.staff; the display name is written to
// job_applications.name + users.name. Read-merged so totp/passkeys/
// suspensions and the hiring metadata written by provisionEmployee always
// survive the edit. `:id` = application id. Staff who have not signed in
// yet can still have a complete card.
router.patch('/jobs/staff/:id/card', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const apps = await supabaseRest('/rest/v1/job_applications', {
			query: { select: 'id,email,checks', id: `eq.${encodeURIComponent(req.params.id)}`, limit: 1 },
		}).catch(() => []);
		const app = apps?.[0];
		if (!app) return res.status(404).json({ error: 'application not found' });
		const users = await supabaseRest('/rest/v1/users', {
			query: { select: 'id,user_settings', email: `eq.${app.email}`, limit: 1 },
		}).catch(() => []);
		// No users row is normal for staff hired before login provisioning (or
		// who never accepted the invite). The card profile is still saved on
		// the application so the admin can finish the credential now.
		const user = users?.[0] || null;
		const base = user?.user_settings && typeof user.user_settings === 'object' ? user.user_settings : {};
		const userStaff = base.staff && typeof base.staff === 'object' ? base.staff : {};
		const cur = mergeStaffCard(userStaff, staffCardFromApplication(app));
		const body = req.body && typeof req.body === 'object' ? req.body : {};
		const next = { ...cur };
		const previousStoredSlug = slugifyStaffName(cur.profileSlug);
		const previousNameSlug = slugifyStaffName(app.name);
		const requestedName = 'name' in body ? String(body.name || '').trim().slice(0, 120) : '';
		// Display name lives on the profile + application rows (used by the
		// payroll roster, the admin portal and the public bio), not settings.
		if (requestedName) {
			if (user) {
				await supabaseRest(`/rest/v1/users?id=eq.${encodeURIComponent(user.id)}`, {
					method: 'PATCH', body: { name: requestedName }, query: { select: 'id' },
				}).catch((err) => logger.warn('staff card: profile name update failed', String(err)));
			}
			await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(app.id)}`, {
				method: 'PATCH', body: { name: requestedName }, query: { select: 'id' },
			}).catch((err) => logger.warn('staff card: application name update failed', String(err)));
		}
		// Keep the public URL human-readable and stable. A rename moves the
		// canonical slug to the new name while retaining the old slug as an
		// alias so printed cards continue to resolve.
		const nextNameSlug = slugifyStaffName(requestedName || app.name);
		if (nextNameSlug) {
			const aliases = new Set();
			for (const value of [
				...(Array.isArray(cur.slugAliases) ? cur.slugAliases : []),
				...(Array.isArray(cur.slugHistory) ? cur.slugHistory : []),
			]) {
				const alias = slugifyStaffName(value);
				if (alias) aliases.add(alias);
			}
			if (previousStoredSlug && previousStoredSlug !== nextNameSlug) aliases.add(previousStoredSlug);
			if (previousNameSlug && previousNameSlug !== nextNameSlug) aliases.add(previousNameSlug);
			aliases.delete(nextNameSlug);
			next.profileSlug = nextNameSlug;
			next.slugAliases = aliases.size ? [...aliases].slice(-12) : null;
		}
		for (const k of ['photoUrl', 'workEmail', 'employeeId', 'department', 'phone', 'location', 'title']) {
			if (!(k in body)) continue;
			const v = body[k];
			if (v === null || v === '') { next[k] = null; continue; }
			// Photos may be pasted URLs or canvas-resized data URLs from the
			// card editor — the resize keeps them well under the cap.
			next[k] = String(v).slice(0, k === 'photoUrl' ? 300000 : 300);
		}
		if ('bio' in body) next.bio = body.bio === null || body.bio === '' ? null : String(body.bio).slice(0, 2000);
		if ('verified' in body) next.verified = Boolean(body.verified);
		if ('skills' in body) {
			const arr = Array.isArray(body.skills) ? body.skills : String(body.skills || '').split(',');
			next.skills = arr.map((x) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 20);
		}
		if ('socials' in body) {
			const soc = body.socials;
			const mapped = soc && typeof soc === 'object'
				? Object.fromEntries(Object.entries(soc).slice(0, 8)
					.map(([kk, vv]) => [String(kk).slice(0, 40), String(vv).trim().slice(0, 300)])
					.filter(([, vv]) => vv))
				: {};
			next.socials = Object.keys(mapped).length ? mapped : null;
		}
		if ('emergencyContact' in body) {
			const ec = body.emergencyContact && typeof body.emergencyContact === 'object' ? body.emergencyContact : {};
			const ecName = String(ec.name || '').trim().slice(0, 80);
			const ecPhone = String(ec.phone || '').trim().slice(0, 40);
			next.emergencyContact = ecName || ecPhone ? { name: ecName, phone: ecPhone } : null;
		}
		next.updatedAt = new Date().toISOString();

		// Per-application copy: works even when there is no users row. This is
		// also what the public profile and payroll roster read as a fallback.
		const appChecks = withStaffCard(app.checks, next);
		try {
			await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(app.id)}`, {
				method: 'PATCH',
				body: { checks: appChecks },
				prefer: 'return=representation',
				query: { select: 'id' },
			});
		} catch (err) {
			// Older project without the checks column: a linked user can still
			// be saved through user_settings.
			logger.warn('staff card: application checks update failed', String(err));
			if (!user) throw err;
		}

		if (user) {
			await supabaseRest(`/rest/v1/users?id=eq.${encodeURIComponent(user.id)}`, {
				method: 'PATCH',
				body: { user_settings: { ...base, staff: next } },
				prefer: 'return=representation',
				query: { select: 'id' },
			}).catch((err) => logger.warn('staff card: profile settings update failed', String(err)));
		}
		res.json({ ok: true, staff: next, linked: Boolean(user) });
	} catch (err) { next(err); }
});

router.delete('/jobs/postings/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		await supabaseRest(`/rest/v1/job_postings?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE' });
		res.status(204).end();
	} catch (err) { next(err); }
});

router.get('/jobs/applications', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const rows = await supabaseRest('/rest/v1/job_applications', {
			query: { select: '*', order: 'created.desc', limit: 500 },
		});
		// Join posting titles in code (FK-embed independent, see hire above).
		const ids = [...new Set((rows || []).map((a) => a.jobId).filter(Boolean))];
		let titleById = {};
		if (ids.length) {
			const posts = await supabaseRest('/rest/v1/job_postings', {
				query: { select: 'id,title', id: `in.(${ids.map((x) => encodeURIComponent(x)).join(',')})`, limit: 500 },
			}).catch(() => null);
			for (const q of posts || []) titleById[q.id] = q.title;
		}
		res.json((rows || []).map((a) => ({ ...a, job_postings: a.jobId && titleById[a.jobId] ? { title: titleById[a.jobId] } : null })));
	} catch (err) { next(err); }
});

router.patch('/jobs/applications/:id', supabaseAuth, async (req, res, next) => {
	try {
		await assertAdmin(req);
		const status = String(req.body?.status || '');
		if (!['new', 'reviewing', 'shortlisted', 'trial_task', 'rejected', 'hired'].includes(status)) {
			return res.status(400).json({ error: 'invalid status' });
		}
		const updated = await supabaseRest(`/rest/v1/job_applications?id=eq.${encodeURIComponent(req.params.id)}`, {
			method: 'PATCH', body: { status }, prefer: 'return=representation', query: { select: '*' },
		});
		res.json(updated?.[0] || { id: req.params.id, status });
	} catch (err) { next(err); }
});

export default router;
