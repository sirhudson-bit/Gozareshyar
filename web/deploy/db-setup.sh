#!/usr/bin/env bash
# ساخت نقش و دیتابیس گزارش‌یار. رمز را از متغیر محیطی بگیر، هرگز داخل فایل ننویس:
#   DB_PASS='...' bash db-setup.sh
set -euo pipefail

if [ -z "${DB_PASS:-}" ]; then
  echo "DB_PASS تنظیم نشده است. نمونه: DB_PASS=\"\$(openssl rand -hex 16)\" bash db-setup.sh" >&2
  exit 1
fi

DB_USER="${DB_USER:-gozareshyar}"
DB_NAME="${DB_NAME:-gozareshyar}"
PW="$DB_PASS"
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE ${DB_USER} LOGIN PASSWORD '${PW}';
  ELSE
    ALTER ROLE ${DB_USER} WITH LOGIN PASSWORD '${PW}';
  END IF;
END
\$\$;
SQL
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
  sudo -u postgres createdb -O "${DB_USER}" "${DB_NAME}"
fi
sudo -u postgres psql -d "${DB_NAME}" -c "GRANT ALL ON SCHEMA public TO ${DB_USER};" 
echo "DB READY"
PGPASSWORD="$PW" psql -h 127.0.0.1 -U "${DB_USER}" -d "${DB_NAME}" -tAc "select current_user, current_database();"

