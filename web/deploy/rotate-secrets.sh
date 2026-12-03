#!/usr/bin/env bash
# چرخش رمز دیتابیس پس از عمومی‌شدن ریپو + رمز قوی برای ادمین
set -euo pipefail
APP_DIR=/var/www/gozareshyar-app/web
cd "$APP_DIR"

NEW_DB_PASS=$(openssl rand -hex 20)
echo "rotating db password..."
sudo -u postgres psql -v ON_ERROR_STOP=1 -c "ALTER ROLE gozareshyar WITH LOGIN PASSWORD '${NEW_DB_PASS}';"

# به‌روزرسانی DATABASE_URL در .env بدون چاپ رمز
python3 - "$NEW_DB_PASS" <<'PY'
import re, sys
pw = sys.argv[1]
path = ".env"
data = open(path, encoding="utf-8").read()
data = re.sub(r"^DATABASE_URL=.*$", f"DATABASE_URL=postgresql://gozareshyar:{pw}@127.0.0.1:5432/gozareshyar?schema=public", data, flags=re.M)
open(path, "w", encoding="utf-8").write(data)
print("DATABASE_URL updated")
PY

chmod 600 .env

# رمز قوی ادمین
NEW_ADMIN_PASS=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-20)
SEED_ADMIN_PHONE=09120000000 SEED_ADMIN_PASSWORD="$NEW_ADMIN_PASS" npx tsx prisma/seed.ts >/dev/null

echo "ADMIN_PASSWORD=$NEW_ADMIN_PASS" > /root/gozareshyar-admin.txt
chmod 600 /root/gozareshyar-admin.txt

pm2 restart gozareshyar --silent
sleep 4
curl -s -o /dev/null -w "app after rotate: %{http_code}\n" http://127.0.0.1:3004/login
echo "admin password saved in /root/gozareshyar-admin.txt"
