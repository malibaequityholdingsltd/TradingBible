# Monarx readiness

**Status:** Vendor-dependent; not installed.  
**Last researched:** 5 December 2026 (UTC).  
**Scope:** server-level malware detection for the production VPS. This is not a replacement for application security, WAF rules, backups, monitoring or independent testing.

## Current state

Prior read-only host checks recorded:

- Ubuntu **26.10**, kernel **7.3.0-9-generic**;
- 7.7 GiB RAM and 87 GiB free disk at the time of the check;
- no Monarx service, process, package or `/etc/monarx-agent.conf`;
- no Monarx installer or agent credential in the repository or environment.

No installation, restart, file quarantine or firewall change has been performed. The platform must not describe Monarx as installed, connected or protecting production.

## What Monarx is — and is not

Monarx has two relevant pieces:

1. **Agent** — a Linux package that scans files, processes and cron activity and talks to the Monarx cloud. It requires root access and an agent credential.
2. **Protect** — a PHP runtime extension (RASP) for PHP web applications. It is loaded into PHP and can block malicious PHP behaviour.

TradingBible's public application is React/Vite plus Node/Express. It has **no PHP application runtime**. Therefore:

- the Agent may still provide on-disk malware detection for `/var/www/tradingbible`, uploads, cron and suspicious processes;
- the Protect PHP extension does **not** protect the Node API or the React SPA;
- ThreatShield/SmartWAF claims must be validated by the vendor for a Node/Nginx origin before any reliance or public claim.

The vendor's current installation documentation is at:

- <https://support.monarx.com/en/articles/10874528-monarx-installation>
- <https://support.monarx.com/en/articles/10874051-protect-overview-and-installation>
- <https://support.monarx.com/en/articles/14668836-can-i-install-monarx-on-my-website>
- <https://support.monarx.com/en/articles/10902809-unattended-agent-installation>

## Compatibility question to resolve in writing

The vendor's package table lists Ubuntu 16–26, while a separate support article says only Ubuntu LTS versions are supported. The host is Ubuntu 26.10, which is not an LTS release.

Before installation, obtain written vendor confirmation that:

1. Ubuntu 26.10 is supported (or approve a move to an LTS release);
2. Agent Detect mode is supported on a Node/Express + Nginx host with no PHP;
3. the expected scan roots can include `/var/www/tradingbible` and any upload directory outside it;
4. the Agent does not require a PHP restart on this host;
5. the Agent's egress destinations and data-processing terms are acceptable;
6. the credential, retention and support model is documented.

If the vendor cannot support the host, do not install it. Use a supported LTS base image or choose a different endpoint-security control rather than forcing an unsupported agent.

## Prerequisites

- A Monarx account and a dedicated **Agent Credential** (`client_id`, `client_secret`).
- Root SSH access through the approved private administration path.
- Outbound HTTPS (443) to `repository.monarx.com` and `api-agent.monarx.com`.
- A static `host_id` in the config, for example `tradingbible-prod-01`.
- `user_base` configured for the actual application path, not only the default `/home/` and `/var/www/` if uploads live elsewhere.
- A maintenance window. Installation may restart the web server/PHP on standard hosts; on this Node host, verify whether any restart is needed.
- A fresh application/database backup and a recorded rollback owner.

**Credentials handling:** place the credential only in `/etc/monarx-agent.conf`, owned by `root:root`, mode `600`. Never commit it, paste it into chat, print it in logs or include it in evidence. Use the vendor console or API to rotate it after any exposure.

## Installation sequence (not authorised yet)

Run only after written approval and a maintenance window. Start with **Detect** mode, not automatic quarantine or deletion.

```bash
# 1. Preflight (read-only)
bash scripts/server-readiness.sh

# 2. Confirm the host and package repositories
lsb_release -a
uname -r
curl -fsSI https://repository.monarx.com/repository/monarx/publickey/monarxpub.gpg | head

# 3. Install the vendor repository and key using the exact commands from the
#    current Monarx Ubuntu instructions for this release.
#    Do not substitute a package from an unofficial mirror.

# 4. Place the vendor-issued config at /etc/monarx-agent.conf
sudo install -m 600 -o root -g root /path/to/vendor/monarx-agent.conf /etc/monarx-agent.conf
sudo stat -c '%a %U:%G %n' /etc/monarx-agent.conf

# 5. Install the Agent. The vendor documents monarx-agent-autodetect as the
#    Agent package and monarx-protect-autodetect as the PHP bundle. On a Node
#    host, confirm the agent-only package with the vendor before installing.
sudo apt-get update
sudo apt-get install monarx-agent-autodetect

# 6. Verify service and registration without printing the config
systemctl status monarx-agent --no-pager
sudo journalctl -u monarx-agent -n 80 --no-pager
```

If the vendor confirms the PHP extension is unnecessary, prefer the agent-only package. Do not load a PHP extension into a runtime that does not exist.

## Acceptance evidence

Record all of the following in the security evidence store:

- package name/version and repository URL;
- `/etc/monarx-agent.conf` permissions only (never contents);
- `systemctl is-active monarx-agent` and a short journal excerpt with no secrets;
- Monarx console shows the expected `host_id` as connected;
- first scan completed, with counts and any findings reviewed by a human;
- CPU/RAM/disk baseline before and after;
- Nginx, PM2 and `/api/health` still healthy after installation;
- no unexpected quarantine, deletion or blocked request;
- rollback owner, time and command recorded;
- vendor confirmation of Ubuntu 26.10 and Node-host support.

## Rollback

If the agent causes instability, stop and disable it first. Preserve logs before removal.

```bash
sudo systemctl stop monarx-agent
sudo systemctl disable monarx-agent
sudo journalctl -u monarx-agent -n 200 --no-pager > /root/monarx-rollback-$(date -u +%Y%m%dT%H%M%SZ).log
sudo apt-get remove --purge monarx-agent-autodetect monarx-protect monarx-protect-autodetect
# Remove the vendor repository/key only after confirming the package source.
sudo systemctl restart nginx
pm2 restart tradingbible-api
```

Active Protection can quarantine or delete files. That is why the first rollout must be Detect-only. Do not enable automatic remediation until a restore has been tested and the team has agreed what may be quarantined.

## What we may say publicly

**Allowed after verification:** “Monarx Agent is installed in detect-only mode on the production host; findings are reviewed by an operator.”

**Not allowed until separately verified:** “Monarx protects the application”, “ThreatShield blocks attacks on TradingBible”, “WAF is live”, “PHP RASP is active”, “endpoint detection is certified”, or any claim that the agent replaces the Node/API controls, Cloudflare controls or independent testing.

## Decision record

| Question | Current answer |
|---|---|
| Installed? | No |
| Vendor account/credential? | No credential in the repository or environment |
| Host supported? | Unconfirmed for Ubuntu 26.10 (non-LTS) |
| Protect PHP extension relevant? | No PHP runtime in the application |
| Agent-only detection possible? | Vendor must confirm package and scope |
| Authorised maintenance window? | Not recorded |
| Public claim permitted? | No |
