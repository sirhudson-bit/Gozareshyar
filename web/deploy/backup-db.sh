#!/usr/bin/env bash
# پشتیبان روزانه‌ی دیتابیس گزارش‌یار + هرس قدیمی‌ها
set -euo pipefail
BACKUP_DIR=/root/backups
mkdir -p "$BACKUP_DIR"
STAMP=$(date +%F-%H%M)
pg_dump -h 127.0.0.1 -U gozareshyar gozareshyar | gzip > "$BACKUP_DIR/gozareshyar-$STAMP.sql.gz"
find "$BACKUP_DIR" -name 'gozareshyar-*.sql.gz' -mtime +14 -delete
ls -lh "$BACKUP_DIR/gozareshyar-$STAMP.sql.gz" | awk '{print "backup:", $9, $5}'
