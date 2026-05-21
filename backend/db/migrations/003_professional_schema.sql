-- Профессиональная схема школьного портала: роли, авторство новостей, категории, педагоги, аудит.
-- Идемпотентна для повторного запуска (IF NOT EXISTS / ON CONFLICT).
-- Запуск: npm run db:migrate-professional

BEGIN;

-- ---------- Роли ----------
CREATE TABLE IF NOT EXISTS public.roles (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(50)  NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    description TEXT
);

INSERT INTO public.roles (code, name, description) VALUES
    ('admin', 'Администратор', 'Полный доступ к админ-панели и настройкам'),
    ('editor', 'Редактор новостей', 'Создание и публикация новостей')
ON CONFLICT (code) DO NOTHING;

-- ---------- Связь пользователей и ролей ----------
CREATE TABLE IF NOT EXISTS public.user_roles (
    user_id    INTEGER NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
    role_id    INTEGER NOT NULL REFERENCES public.roles (id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role_id);

-- ---------- Расширение users ----------
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS full_name VARCHAR(255);
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON public.users (LOWER(email)) WHERE email IS NOT NULL AND email <> '';

-- ---------- Категории новостей ----------
CREATE TABLE IF NOT EXISTS public.news_categories (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(160) NOT NULL,
    slug       VARCHAR(160) NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO public.news_categories (name, slug, sort_order)
VALUES ('Общие новости', 'general', 0)
ON CONFLICT (slug) DO NOTHING;

-- ---------- Связь новостей и категорий (M:N) ----------
CREATE TABLE IF NOT EXISTS public.news_category_assignments (
    news_id     INTEGER NOT NULL REFERENCES public.news (id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES public.news_categories (id) ON DELETE CASCADE,
    PRIMARY KEY (news_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_nca_category ON public.news_category_assignments (category_id);

-- ---------- Расширение news ----------
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS author_id INTEGER REFERENCES public.users (id) ON DELETE SET NULL;
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS slug VARCHAR(220);
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS excerpt TEXT;
ALTER TABLE public.news ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_news_slug ON public.news (slug) WHERE slug IS NOT NULL;

-- Ограничение статуса (если ещё нет и данные допускают проверку)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'news_status_check'
    ) THEN
        ALTER TABLE public.news
            ADD CONSTRAINT news_status_check
            CHECK (status IN ('draft', 'published'));
    END IF;
EXCEPTION
    WHEN check_violation THEN
        RAISE NOTICE 'news_status_check пропущен: в таблице news есть статусы вне draft/published';
    WHEN duplicate_object THEN NULL;
END $$;

-- ---------- Расширение files ----------
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS uploaded_by INTEGER REFERENCES public.users (id) ON DELETE SET NULL;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_file_type_check') THEN
        ALTER TABLE public.files
            ADD CONSTRAINT files_file_type_check
            CHECK (file_type IN ('photo', 'document'));
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- FK files → news (если ещё нет)
DO $$
BEGIN
    BEGIN
        ALTER TABLE public.files
            ADD CONSTRAINT files_news_id_fkey
            FOREIGN KEY (news_id) REFERENCES public.news (id) ON DELETE CASCADE;
    EXCEPTION
        WHEN duplicate_object THEN NULL;
    END;
END $$;

-- ---------- Педагогический состав (публичная витрина) ----------
CREATE TABLE IF NOT EXISTS public.staff_members (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES public.users (id) ON DELETE SET NULL,
    full_name       VARCHAR(255) NOT NULL,
    position_title  VARCHAR(255) NOT NULL,
    subject         VARCHAR(255),
    experience_text VARCHAR(120),
    education       TEXT,
    photo_filepath  TEXT,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    is_published    BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_staff_published_sort ON public.staff_members (is_published, sort_order);

-- ---------- Журнал действий админки ----------
CREATE TABLE IF NOT EXISTS public.audit_log (
    id          BIGSERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES public.users (id) ON DELETE SET NULL,
    action      VARCHAR(64) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id   INTEGER,
    payload     JSONB,
    ip_address  INET,
    user_agent  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.audit_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_log (created_at DESC);

-- ---------- Данные: роли для admin ----------
INSERT INTO public.user_roles (user_id, role_id)
SELECT u.id, r.id
FROM public.users u
CROSS JOIN public.roles r
WHERE r.code = 'admin' AND LOWER(u.username) = 'admin'
ON CONFLICT DO NOTHING;

-- ---------- Данные: автор новостей ----------
UPDATE public.news n
SET author_id = sub.uid
FROM (
    SELECT u.id AS uid
    FROM public.users u
    JOIN public.user_roles ur ON ur.user_id = u.id
    JOIN public.roles r ON r.id = ur.role_id
    WHERE r.code = 'admin'
    ORDER BY u.id
    LIMIT 1
) sub
WHERE n.author_id IS NULL;

-- ---------- Slug и published_at ----------
UPDATE public.news SET slug = 'news-' || id::text WHERE slug IS NULL OR TRIM(slug) = '';

UPDATE public.news
SET published_at = created_at
WHERE status = 'published' AND published_at IS NULL;

-- NOT NULL slug после бэкапа (пустая таблица — допустимо)
ALTER TABLE public.news ALTER COLUMN slug SET NOT NULL;

DROP INDEX IF EXISTS idx_news_slug;
CREATE UNIQUE INDEX IF NOT EXISTS idx_news_slug ON public.news (slug);

-- ---------- Категория «Общие» для всех существующих новостей ----------
INSERT INTO public.news_category_assignments (news_id, category_id)
SELECT n.id, c.id
FROM public.news n
CROSS JOIN public.news_categories c
WHERE c.slug = 'general'
ON CONFLICT DO NOTHING;

-- ---------- Демо-педагоги (только если таблица пуста) ----------
INSERT INTO public.staff_members (
    full_name, position_title, subject, experience_text, education, sort_order, is_published
)
SELECT v.full_name, v.position_title, v.subject, v.experience_text, v.education, v.sort_order, true
FROM (VALUES
    (1, 'Александр Иванович Петров', 'Директор школы', 'Учитель физики высшей категории', '30 лет', 'МГУ, физический факультет'),
    (2, 'Елена Петровна Смирнова', 'Завуч по УВР', 'Учитель русского языка и литературы', '25 лет', 'МПГУ, филологический факультет'),
    (3, 'Мария Сергеевна Иванова', 'Завуч по ВР', 'Учитель истории и обществознания', '20 лет', 'МГУ, исторический факультет'),
    (4, 'Дмитрий Николаевич Сидоров', 'Учитель математики', 'Высшая категория', '15 лет', 'МФТИ, факультет математики'),
    (5, 'Анна Владимировна Козлова', 'Учитель английского языка', 'Первая категория', '12 лет', 'МГЛУ, факультет иностранных языков'),
    (6, 'Сергей Павлович Морозов', 'Учитель информатики', 'Молодой специалист', '5 лет', 'МИРЭА, факультет информатики')
) AS v(sort_order, full_name, position_title, subject, experience_text, education)
WHERE NOT EXISTS (SELECT 1 FROM public.staff_members sm);

COMMIT;
