# Deploying REYS on a home server

REYS runs in its **own VM** on the home server, behind a **Cloudflare Tunnel**. The VM is kept
apart from everything else on the server (including the trading setup), and no router ports
are opened.

```
Internet ──HTTPS──> Cloudflare ──tunnel (outbound from VM)──> cloudflared ──> REYS app ──> SQLite (/data)
```

## 1. Create the VM

| Setting | Value |
| --- | --- |
| OS | Ubuntu Server 24.04 LTS |
| CPU | 2 vCPU, **hard-capped** (e.g. Proxmox `cpulimit=2`, low `cpuunits`) |
| RAM | 2 GB, no ballooning above that |
| Disk | 20 GB |
| Start on boot | Yes, after the trading VM/services |

**Network isolation (important):** put the VM on its own VLAN or bridge. On the host or router
firewall, allow the VM **outbound internet only** and **drop all traffic from the VM to the host
and your LAN** (192.168.x.x, 10.x, 172.16/12). The tunnel only needs outbound port 443/7844.
SSH into the VM from your PC is fine (LAN → VM allowed, VM → LAN blocked).

Inside the VM:

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install unattended-upgrades ufw git
sudo dpkg-reconfigure -plow unattended-upgrades       # automatic security updates
sudo ufw default deny incoming && sudo ufw allow from 192.168.0.0/16 to any port 22 && sudo ufw enable
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER   # log out and back in
```

## 2. Create the Cloudflare Tunnel

1. Add your domain to Cloudflare (free plan is fine).
2. Cloudflare dashboard → **Zero Trust → Networks → Tunnels → Create a tunnel** → *Cloudflared*.
3. Copy the **token** from the install command (the long string after `--token`).
4. **Public hostname:** e.g. `reys.yourdomain.com` → Service **HTTP** → `app:3000`.

## 3. Get the code and configure

```bash
sudo mkdir -p /opt/reys && sudo chown $USER /opt/reys
git clone https://github.com/Reydel-Gutierrez/pitchos.git /opt/reys   # private repo: use a deploy key or token
cd /opt/reys/deploy
cp env.example .env
openssl rand -base64 48            # paste as SESSION_PASSWORD in .env
nano .env                          # also paste TUNNEL_TOKEN
chmod 600 .env
```

## 4. Start it

```bash
cd /opt/reys/deploy
docker compose up -d --build
docker compose logs -f app         # expect "✓ Database migrated" then "Ready"
```

Database migrations run automatically every time the app container starts.

**Create your admin login:**

```bash
docker compose exec app node deploy/create-admin.mjs you@example.com "Your Name" 'a-long-password'
```

Open `https://reys.yourdomain.com/login`. Running the same command again resets that password.

### Optional: bring over your local database instead of starting empty

On your PC, stop `npm run dev`, then copy `data/pitchos.db` to the VM and load it:

```bash
docker compose stop app
docker compose cp ./pitchos.db app:/data/reys.db     # works on a stopped container
docker compose start app
```

Demo logins from the seed (`@pitchos.local`) come with it; delete or change them in **Manage → Users**.

## 5. Backups

`backup.sh` takes a consistent snapshot while the app runs, gzips it into `deploy/backups/`, keeps
14 days, and can copy it to another machine (NAS, PC). Add it to cron:

```bash
crontab -e
# 15 3 * * * REMOTE=backup@nas.lan:/volume1/reys /opt/reys/deploy/backup.sh >> /opt/reys/deploy/backup.log 2>&1
```

Because the VM can't reach your LAN, either allow just that one NAS port, or pull backups from the
NAS side instead (`rsync` from the NAS into the VM's `deploy/backups/`).

**Restore:** `docker compose stop app`, `gunzip` a backup, `docker compose cp reys-....db app:/data/reys.db`,
`docker compose start app`.

## 6. Updating

```bash
cd /opt/reys && git pull && cd deploy && docker compose up -d --build
```

## What the compose file already locks down

- The app port is **not published** on the VM; only `cloudflared` can reach it.
- Containers run read-only, as a non-root user, with all Linux capabilities dropped and `no-new-privileges`.
- Memory, CPU and process limits so a traffic spike can't take down the VM.
- Health check restarts the app if it stops answering.
