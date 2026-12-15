"""
Ordered Supabase migration runner tracking applied files in public.schema_migrations.

Usage:
  DATABASE_URL=postgresql://... python scripts/apply_migrations.py
  python scripts/apply_migrations.py --dry-run
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import sys

MIGRATIONS_DIR = Path(__file__).resolve().parent.parent / "supabase" / "migrations"


def list_migration_files() -> list[Path]:
    return sorted(MIGRATIONS_DIR.glob("[0-9][0-9][0-9]_*.sql"))


def main() -> int:
    parser = argparse.ArgumentParser(description="Apply StockSensei SQL migrations in order.")
    parser.add_argument("--dry-run", action="store_true", help="List ordered migrations without executing.")
    args = parser.parse_args()

    files = list_migration_files()
    if not files:
        print("No migration files found.")
        return 1

    if args.dry_run:
        print("Ordered migrations:")
        for f in files:
            print(f"  - {f.name}")
        return 0

    db_url = os.getenv("DATABASE_URL", "").strip()
    if not db_url:
        print("DATABASE_URL is not set. Apply these files in order via Supabase SQL Editor or pass --dry-run:")
        for f in files:
            print(f"  - {f.name}")
        return 1

    try:
        import psycopg
    except ImportError:
        print("Install psycopg (pip install psycopg[binary]) or apply via Supabase SQL Editor.")
        return 1

    with psycopg.connect(db_url, autocommit=False) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS public.schema_migrations (
                    version TEXT PRIMARY KEY,
                    applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
                );
                """
            )
            cur.execute("SELECT version FROM public.schema_migrations;")
            applied = {row[0] for row in cur.fetchall()}

            for f in files:
                if f.name in applied:
                    print(f"[SKIP] {f.name} (already applied)")
                    continue
                print(f"[APPLY] {f.name} ...")
                sql = f.read_text(encoding="utf-8")
                cur.execute(sql)
                cur.execute("INSERT INTO public.schema_migrations (version) VALUES (%s);", (f.name,))
        conn.commit()
    print("All pending migrations applied cleanly.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
