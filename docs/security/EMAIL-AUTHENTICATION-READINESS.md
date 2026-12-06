# Email authentication readiness

**Status:** partially configured; DKIM public key not found; DMARC is monitor-only.  
**Last checked:** 5 December 2026 (UTC).  
**Domain:** `tradingbible.app`.  
**Verification:** `npm run verify:email-dns` (non-strict) or `npm run verify:email-dns -- --strict`.

## Current public DNS

The read-only check found:

```text
MX      5  mx1.hostinger.com
MX     10  mx2.hostinger.com
SPF       v=spf1 include:_spf.mail.hostinger.com include:_spf.reach.hostinger.com ~all
DMARC     v=DMARC1; p=none
DKIM      no public key found under 20 common selectors
```

The mailbox is hosted by Hostinger and transactional authentication email was previously verified end-to-end. That proves delivery, not a complete DMARC/DKIM alignment policy.

## Why this blocks public signup and commercial email

- **DMARC `p=none`** only monitors. A receiver may still deliver spoofed mail.
- **No discoverable DKIM key** means the domain cannot demonstrate cryptographic signing under the selectors checked. The provider may use a selector not in the common list; confirm it in the Hostinger panel rather than guessing.
- **SPF `~all`** is a soft fail. It becomes `-all` only after every legitimate sender is included.
- **No `rua=`** means there is no aggregate-report feedback loop to justify moving the policy.

Public signup can remain gated for product reasons, but it should not be opened while email authentication is incomplete. Transactional login mail can continue because it is already delivering; the gate is an additional anti-abuse and brand-protection decision.

## Required records

### 1. SPF

Keep one SPF record. After confirming every sender, change the terminal mechanism to hard fail:

```dns
tradingbible.app.  TXT  "v=spf1 include:_spf.mail.hostinger.com include:_spf.reach.hostinger.com -all"
```

Do not add a second `v=spf1` record. Do not remove a provider include until mail from that provider has been migrated.

### 2. DKIM

Hostinger must provide the selector and public key for the domain. Publish the exact TXT value at:

```dns
<selector>._domainkey.tradingbible.app.  TXT  "v=DKIM1; k=rsa; p=<provider-public-key>"
```

Typical Hostinger selectors include `default`, `hostingermail1`, `hostingermail2` or a provider-specific value. The scanner checks common names, but the panel is authoritative. Never generate or paste a private key into DNS or the repository.

After publishing, wait for propagation and run:

```bash
npm run verify:email-dns -- --strict
```

### 3. DMARC

Start in monitor mode **only if** a reporting mailbox exists:

```dns
_dmarc.tradingbible.app.  TXT  "v=DMARC1; p=none; rua=mailto:dmarc@tradingbible.app; adkim=r; aspf=r; fo=1"
```

Review aggregate reports for at least one full sending cycle. Then move to quarantine:

```dns
_dmarc.tradingbible.app.  TXT  "v=DMARC1; p=quarantine; pct=25; rua=mailto:dmarc@tradingbible.app; adkim=r; aspf=r; fo=1"
```

Then increase `pct` to 50, 75 and 100, and finally move to reject:

```dns
_dmarc.tradingbible.app.  TXT  "v=DMARC1; p=reject; rua=mailto:dmarc@tradingbible.app; adkim=r; aspf=r; fo=1"
```

Do not jump straight to `p=reject` without reports. A legitimate sender that is missing from SPF or DKIM will be rejected.

### 4. Reporting mailbox

Create `dmarc@tradingbible.app` (or a dedicated alias) before publishing `rua=`. Decide retention and access control. Reports can contain IP addresses and metadata; treat them as security telemetry, not marketing data.

## Hostinger panel path

The exact UI label can change. Look for:

- **Emails → Email accounts / DNS** for the domain;
- **Email deliverability / Authentication** for SPF and DKIM;
- **DNS zone** for the `_dmarc` TXT record.

If the panel does not expose a DKIM key, open a Hostinger support ticket asking for:

1. the DKIM selector(s) in use;
2. the exact public TXT value(s);
3. whether the domain is on Hostinger’s shared mail infrastructure or an external relay.

Do not ask support to disable SPF or DMARC to “make mail work”.

## Verification checklist

| Check | Pass condition |
|---|---|
| MX | Hostinger MX records present |
| SPF | exactly one `v=spf1`; all legitimate senders included; terminal `-all` |
| DKIM | at least one provider-confirmed selector resolves to a valid `v=DKIM1` record |
| DMARC | valid `v=DMARC1`; `rua=` present; policy progresses to `quarantine` then `reject` |
| Alignment | `adkim=r`/`aspf=r` (relaxed) initially; tighten only with evidence |
| Delivery | login code and password-reset mail arrive in inbox, not spam, for Gmail/Outlook/Apple |
| Reports | aggregate reports arriving and reviewed |
| Public signup | only enabled after the above and an explicit product decision |

## Commands

```bash
# Human-readable report; exits 0 with warnings
npm run verify:email-dns

# Fails on missing MX/SPF/DMARC, p=none, or no discoverable DKIM
npm run verify:email-dns -- --strict

# Raw checks
dig +short TXT tradingbible.app
dig +short TXT _dmarc.tradingbible.app
dig +short MX tradingbible.app
dig +short TXT default._domainkey.tradingbible.app
```

## What not to claim

- Do not say “DMARC enforced” while `p=none`.
- Do not say “DKIM configured” until the provider-confirmed selector resolves and a signed message passes.
- Do not say “public signup is blocked by email” if the remaining reason is a product decision.
- Do not expose the DMARC report mailbox or any private key in public evidence.

## Decision record

| Item | Current |
|---|---|
| MX | Hostinger |
| SPF | present, `~all` |
| DMARC | present, `p=none`, no `rua` |
| DKIM | not found under common selectors |
| DNS provider credentials in repo | none found |
| Can we apply the fix from code? | No; DNS panel or provider support is required |
| Public signup | remains gated; explicit decision needed |
