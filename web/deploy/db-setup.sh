#!/usr/bin/env bash
set -euo pipefail
PW='Gy9ar2_StrongPass_2026'
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gozareshyar') THEN
    CREATE ROLE gozareshyar LOGIN PASSWORD '${PW}';
  ELSE
    ALTER ROLE gozareshyar WITH LOGIN PASSWORD '${PW}';
  END IF;
END
\$\$;
SQL
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='gozareshyar'" | grep -q 1; then
  sudo -u postgres createdb -O gozareshyar gozareshyar
fi
sudo -u postgres psql -d gozareshyar -c "GRANT ALL ON SCHEMA public TO gozareshyar;" 
echo "DB READY"
PGPASSWORD="$PW" psql -h 127.0.0.1 -U gozareshyar -d gozareshyar -tAc "select current_user, current_database();"
