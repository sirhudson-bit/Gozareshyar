#!/usr/bin/env bash
# استقرار گزارش‌یار روی rep.academyr.ir — یک‌بار کامل
set -euo pipefail

APP_DIR=/var/www/gozareshyar-app
REPO=https://github.com/sirhudson-bit/Gozareshyar.git
PORT=3004
# هیچ رمزی در مخزن نیست: رمز دیتابیس و APP_SECRET از /root/gozareshyar-secrets.env خوانده می‌شوند
SECRETS_FILE=/root/gozareshyar-secrets.env
APP_SECRET=""
DB_PASS=""
if [ -f "$SECRETS_FILE" ]; then
  # shellcheck disable=SC1090
  . "$SECRETS_FILE"
fi

log() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }

log "1/7 clone or update"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR" && git fetch --prune origin && git reset --hard origin/main
else
  mkdir -p "$APP_DIR"
  cd "$APP_DIR" && git clone "$REPO" .
  git checkout main
fi

cd "$APP_DIR/web"

log "2/7 env file"
if [ ! -f .env ]; then
  if [ -z "$APP_SECRET" ] || [ -z "$DB_PASS" ]; then
    echo "ERROR: $SECRETS_FILE missing or incomplete (needs APP_SECRET and DB_PASS)." >&2
    echo "       Create it on the server with: APP_SECRET=\$(openssl rand -hex 32) DB_PASS='...'" >&2
    exit 1
  fi
  cat > .env <<ENV
NODE_ENV=production
APP_URL=https://rep.academyr.ir
APP_SECRET=$APP_SECRET
DATABASE_URL=postgresql://gozareshyar:${DB_PASS}@127.0.0.1:5432/gozareshyar?schema=public
SMS_TRANSPORT=asmx
SMS_USERNAME=
SMS_PASSWORD=
SMS_FROM=50004000
SMS_BASE_URL=https://api.payamak-panel.com/post/Send.asmx
SMS_BODY_ID=
SMS_DEV_MODE=false
AI_URL=https://api.gapgpt.ir/v1
AI_MODEL=gapgpt-deepseek-v4.1-flash
AI_KEY=
AI_TRIAL_DAYS=3
ENV
  chmod 600 .env
  echo "created .env"
else
  echo ".env already present, leaving it alone"
fi

log "3/7 npm ci"
npm ci --no-audit --no-fund

log "4/7 prisma push + generate"
npx prisma db push --skip-generate
npx prisma generate

log "5/7 build"
npm run build

log "6/7 pm2"
pm2 delete gozareshyar >/dev/null 2>&1 || true
pm2 start ecosystem.config.cjs
pm2 save

log "7/7 nginx"
cp deploy/nginx.conf /etc/nginx/sites-available/gozareshyar
ln -sf /etc/nginx/sites-available/gozareshyar /etc/nginx/sites-enabled/gozareshyar
nginx -t
systemctl reload nginx

log "done"
curl -s -o /dev/null -w "local app: %{http_code}\n" http://127.0.0.1:${PORT}/login
curl -s -o /dev/null -w "public:   %{http_code}\n" https://rep.academyr.ir/login
