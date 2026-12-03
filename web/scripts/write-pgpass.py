import re, os

env = open("/var/www/gozareshyar-app/web/.env", encoding="utf-8").read()
m = re.search(r"^DATABASE_URL=postgresql://([^:]+):([^@]+)@([^/]+)/(\w+)", env, re.M)
if not m:
    raise SystemExit("DATABASE_URL not found")
user, password, hostport, db = m.groups()
host, _, port = hostport.partition(":")
line = f"{host}:{port or 5432}:{db}:{user}:{password}\n"
with open("/root/.pgpass", "w", encoding="utf-8") as fh:
    fh.write(line)
os.chmod("/root/.pgpass", 0o600)
print("pgpass written for", user, "db", db)
