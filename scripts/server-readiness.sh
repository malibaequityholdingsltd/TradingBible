#!/usr/bin/env bash
# Read-only production host preflight. Run this on the VPS as an authorised
# operator. It does not install, restart, edit, or stop anything.
#
#   bash scripts/server-readiness.sh
#
# The output is evidence for a change review, not proof that a control is
# operating. Never paste /etc/monarx-agent.conf or any .env file into a ticket.

set -u

section() { printf '\n== %s ==\n' "$1"; }
run() { printf '$ %s\n' "$*"; "$@" 2>&1 || printf '[exit %s]\n' "$?"; }

section "Identity and time"
run date -u
run id
run hostnamectl 2>/dev/null || true
run uptime

section "Kernel and resources"
run uname -a
run df -h /
run free -h
run nproc

section "Runtime"
run node -v
run npm -v
run nginx -v
run pm2 status

section "Listening sockets"
run ss -tulpn

section "Firewall"
if command -v ufw >/dev/null 2>&1; then
  printf '$ ufw status verbose\n'
  ufw status verbose 2>&1 || printf '[needs root or ufw inactive]\n'
else
  echo "ufw not installed"
fi

section "Services"
for service in nginx ssh monarx-agent; do
  if systemctl list-unit-files "${service}.service" >/dev/null 2>&1; then
    printf '%s: %s\n' "$service" "$(systemctl is-active "$service" 2>&1 || true)"
  else
    printf '%s: unit not found\n' "$service"
  fi
done

section "Monarx (read-only)"
if command -v monarx-agent >/dev/null 2>&1; then
  run monarx-agent --version
else
  echo "monarx-agent binary not found"
fi
if command -v dpkg-query >/dev/null 2>&1; then
  dpkg-query -W -f='${Package} ${Version} ${Status}\n' 'monarx*' 2>/dev/null || echo "no monarx packages installed"
fi
if [ -e /etc/monarx-agent.conf ]; then
  stat -c '%a %U:%G %n' /etc/monarx-agent.conf 2>/dev/null || ls -l /etc/monarx-agent.conf
  echo "config present; contents intentionally not printed"
else
  echo "/etc/monarx-agent.conf not found"
fi

section "Outbound connectivity"
for url in \
  https://repository.monarx.com/repository/monarx/publickey/monarxpub.gpg \
  https://api-agent.monarx.com \
  https://api.stripe.com/v1/account \
  https://api.coingecko.com/api/v3/ping; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$url" 2>/dev/null || true)
  printf '%s -> %s\n' "$url" "${code:-unreachable}"
done

section "Public TLS and headers"
curl -fsSI --max-time 10 https://tradingbible.app 2>&1 | sed -n '1,20p' || true
printf '\nCertificate:\n'
openssl s_client -connect tradingbible.app:443 -servername tradingbible.app </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates 2>/dev/null || echo "certificate read failed"

section "Application paths"
for path in /var/www/tradingbible /var/www/tradingbible/apps/api /var/www/tradingbible/dist/apps/web; do
  if [ -e "$path" ]; then
    stat -c '%a %U:%G %n' "$path" 2>/dev/null || ls -ld "$path"
  else
    echo "missing: $path"
  fi
done

section "Recent application errors"
if command -v pm2 >/dev/null 2>&1; then
  pm2 describe tradingbible-api 2>&1 | sed -n '1,40p' || true
fi

printf '\nRead-only preflight complete. Review before changing anything.\n'
