-- Эталонная схема школьного портала (PostgreSQL), вариант «профессиональный».
-- Для пустой БД: psql -f schema.sql   или выполните через pgAdmin.
-- Если таблицы уже есть с данными, используйте миграции в db/migrations/.

-- ---------- Пользователи ----------
CREATE TABLE IF NOT EXISTS public.users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    email VARCHAR(255),
    full_name VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON public.users (LOWER(email))
    WHERE email IS NOT NULL AND email <> '';

-- ---------- Роли ----------
CREATE TABLE IF NOT EXISTS public.roles (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS public.user_roles (
    user_id INTEGER NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES public.roles (id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role_id);

-- ---------- Новости ----------
CREATE TABLE IF NOT EXISTS public.news (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    author_id INTEGER REFERENCES public.users (id) ON DELETE SET NULL,
    slug VARCHAR(220) NOT NULL,
    excerpt TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ,
    CONSTRAINT news_status_check CHECK (status IN ('draft', 'published'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_news_slug ON public.news (slug);
CREATE INDEX IF NOT EXISTS idx_news_status_created ON public.news (status, created_at DESC);

-- ---------- Категории новостей ----------
CREATE TABLE IF NOT EXISTS public.news_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.news_category_assignments (
    news_id INTEGER NOT NULL REFERENCES public.news (id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES public.news_categories (id) ON DELETE CASCADE,
    PRIMARY KEY (news_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_nca_category ON public.news_category_assignments (category_id);

-- ---------- Файлы ----------
CREATE TABLE IF NOT EXISTS public.files (
    id SERIAL PRIMARY KEY,
    news_id INTEGER NOT NULL REFERENCES public.news (id) ON DELETE CASCADE,
    filename VARCHAR(512) NOT NULL,
    filepath TEXT NOT NULL,
    mimetype VARCHAR(255),
    file_type VARCHAR(50) NOT NULL,
    is_cover BOOLEAN NOT NULL DEFAULT false,
    uploaded_by INTEGER REFERENCES public.users (id) ON DELETE SET NULL,
    CONSTRAINT files_file_type_check CHECK (file_type IN ('photo', 'document'))
);

CREATE INDEX IF NOT EXISTS idx_files_news_id ON public.files (news_id);

-- ---------- Педагоги (публичная витрина) ----------
CREATE TABLE IF NOT EXISTS public.staff_members (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES public.users (id) ON DELETE SET NULL,
    full_name VARCHAR(255) NOT NULL,
    position_title VARCHAR(255) NOT NULL,
    subject VARCHAR(255),
    experience_text VARCHAR(120),
    education TEXT,
    photo_filepath TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_staff_published_sort ON public.staff_members (is_published, sort_order);

-- ---------- Аудит ----------
CREATE TABLE IF NOT EXISTS public.audit_log (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES public.users (id) ON DELETE SET NULL,
    action VARCHAR(64) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id INTEGER,
    payload JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.audit_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_log (created_at DESC);
