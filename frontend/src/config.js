/** Базовый URL бэкенда (без завершающего слэша) */
export const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000').replace(
    /\/$/,
    ''
);

/** Базовый путь REST API */
export const API_BASE = `${API_ORIGIN}/api`;

/**
 * @param {string | null | undefined} filepath — путь из БД, напр. uploads/photos/...
 */
export function getAssetUrl(filepath) {
    if (!filepath) return null;
    if (filepath.startsWith('http://') || filepath.startsWith('https://')) return filepath;
    const normalized = String(filepath).replace(/\\/g, '/').replace(/^\//, '');
    return `${API_ORIGIN}/${normalized}`;
}
