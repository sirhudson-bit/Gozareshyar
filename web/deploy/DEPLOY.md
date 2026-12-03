# استقرار گزارش‌یار (نسخه وب) روی سرور

پیش‌نیاز روی سرور: Node 20+، PostgreSQL، pm2، nginx، certbot.

## ۱. آماده‌سازی یک‌باره

```bash
# دیتابیس
bash /root/db-setup.sh          # نقش و دیتابیس gozareshyar را می‌سازد

# کد
mkdir -p /var/www/gozareshyar-app
cd /var/www/gozareshyar-app
git clone https://github.com/sirhudson-bit/Gozareshyar.git .
git checkout main

# متغیرهای محیطی
cp web/.env.example web/.env
nano web/.env                   # APP_SECRET، DATABASE_URL، پیامک و هوش مصنوعی

cd web
npm ci --omit=dev || npm ci
npx prisma migrate deploy       # یا در نبود مهاجرت: npx prisma db push
npm run build
```

## ۲. اجرا با pm2

```bash
cd /var/www/gozareshyar-app/web
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

## ۳. ادمین اولیه

```bash
cd /var/www/gozareshyar-app/web
SEED_ADMIN_PHONE=0912xxxxxxx SEED_ADMIN_PASSWORD='یک-رمز-قوی' npm run db:seed
```

## ۴. nginx و TLS

نمونه در `deploy/nginx.conf` است. بعد از کپی:

```bash
nginx -t && systemctl reload nginx
certbot --nginx -d rep.academyr.ir
```

## ۵. به‌روزرسانی

```bash
cd /var/www/gozareshyar-app && git pull --ff-only
cd web && npm ci && npx prisma migrate deploy && npm run build && pm2 restart gozareshyar
```

## ۶. پشتیبان

```bash
pg_dump -U gozareshyar -h 127.0.0.1 gozareshyar | gzip > /root/backups/gozareshyar-$(date +%F).sql.gz
```

## نصب فعلی (آذر ۱۴۰۵)

| مورد | مقدار |
|---|---|
| مسیر | `/var/www/gozareshyar-app` (سورس) |
| سرویس | pm2 `gozareshyar` → `127.0.0.1:3004` |
| دامنه | `https://rep.academyr.ir` (nginx: `sites-available/gozareshyar`) |
| دیتابیس | PG `gozareshyar` روی `127.0.0.1:5432` |
| ادمین | `09120000000` — رمز در `/root/gozareshyar-admin.txt` |
| پشتیبان | روزانه ۰۲:۳۰ با `/usr/local/bin/gozareshyar-backup.sh` → `/root/backups` |
| نسخه‌ی قبلی | تگ `v1.0-static` در همین ریپو |

نکته: کانفیگ استاتیک قبلی (`sites-enabled/rep.academyr.ir`) برداشته شد؛ محتوای قدیمی در
`/var/www/rep.academyr.ir` دست‌نخورده مانده تا در صورت نیاز برگردد.
