import React from 'react';
import { Spinner } from 'react-bootstrap';

/**
 * Fallback для React.Suspense при ленивой загрузке страниц.
 */
export default function PageLoader({ className = '', minHeight = '12rem' }) {
    return (
        <div
            className={`d-flex align-items-center justify-content-center py-5 ${className}`.trim()}
            style={{ minHeight }}
            role="status"
            aria-live="polite"
            aria-label="Загрузка страницы"
        >
            <Spinner animation="border" variant="primary" aria-hidden="true" />
        </div>
    );
}
