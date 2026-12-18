#!/usr/bin/env bash
set -euo pipefail

# Bootstrap Ubuntu 24.04 LTS Cloud VM for ATHAR AI | أثر
export DEBIAN_FRONTEND=noninteractive

echo "[1/6] Configuring 2 GB swap safety net..."
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "[2/6] Installing Docker Engine, Compose plugin, UFW, and Python3..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg lsb-release ufw git python3
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
systemctl enable --now docker

echo "[3/6] Configuring UFW host firewall (SSH 22, HTTP 80, HTTPS 443 only)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "[4/6] Preparing persistent data directories..."
mkdir -p /opt/athar-data/db /opt/athar-data/uploads /opt/athar-data/backups /opt/athar-ai
chmod 750 /opt/athar-data /opt/athar-data/db /opt/athar-data/backups

echo "[5/6] Installing systemd unit for automatic startup after VM reboot..."
cat >/etc/systemd/system/athar-ai.service <<'EOF'
[Unit]
Description=ATHAR AI Production Stack (FastAPI + Next.js + Caddy HTTPS)
Requires=docker.service
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/athar-ai
ExecStart=/usr/bin/docker compose --env-file /opt/athar-ai/deploy/.env.prod -f /opt/athar-ai/deploy/docker-compose.prod.yml up -d
ExecStop=/usr/bin/docker compose --env-file /opt/athar-ai/deploy/.env.prod -f /opt/athar-ai/deploy/docker-compose.prod.yml down
TimeoutStartSec=300

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable athar-ai.service

echo "[6/6] Installing daily 03:00 UTC online SQLite backup cron..."
cat >/etc/cron.d/athar-ai-backup <<'EOF'
0 3 * * * root /opt/athar-ai/deploy/backup_db.sh >> /var/log/athar-ai-backup.log 2>&1
EOF
chmod 644 /etc/cron.d/athar-ai-backup

echo "VM_BOOTSTRAP_COMPLETE"
