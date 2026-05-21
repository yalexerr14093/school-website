-- Миграция: оставить в схеме public только объекты, которые использует школьный портал.
-- Всё остальное в public удаляется.
--
-- Применение: npm run db:migrate-site-only
-- Перед продакшеном сделайте резервную копию БД.

BEGIN;

-- 1) Материализованные представления
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT matviewname AS name FROM pg_matviews WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP MATERIALIZED VIEW IF EXISTS public.%I CASCADE', r.name);
  END LOOP;
END $$;

-- 2) Обычные представления
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT table_name AS name
    FROM information_schema.views
    WHERE table_schema = 'public'
  LOOP
    EXECUTE format('DROP VIEW IF EXISTS public.%I CASCADE', r.name);
  END LOOP;
END $$;

-- 3) Таблицы, кроме ядра приложения
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tablename AS name
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT IN (
        'users',
        'news',
        'files',
        'roles',
        'user_roles',
        'news_categories',
        'news_category_assignments',
        'staff_members',
        'audit_log'
      )
  LOOP
    EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', r.name);
  END LOOP;
END $$;

-- 4) Внешний ключ files.news_id → news(id) ON DELETE CASCADE (если ещё не задан)
DO $$
BEGIN
  BEGIN
    ALTER TABLE public.files
      ADD CONSTRAINT files_news_id_fkey
      FOREIGN KEY (news_id) REFERENCES public.news (id) ON DELETE CASCADE;
  EXCEPTION
    WHEN duplicate_object THEN
      NULL;
  END;
END $$;

COMMIT;
