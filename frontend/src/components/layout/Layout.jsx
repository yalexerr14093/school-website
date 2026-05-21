import React, { Suspense } from 'react';
import { Container } from 'react-bootstrap';
import Navbar from './Navbar';
import Footer from './Footer';
import PageLoader from '../common/PageLoader';

const Layout = ({ children }) => {
    return (
        <div className="d-flex flex-column min-vh-100">
            <a href="#main-content" className="skip-link">
                Перейти к содержимому
            </a>
            <Navbar />
            <main id="main-content" className="flex-grow-1" tabIndex={-1}>
                <Container className="py-4">
                    <Suspense fallback={<PageLoader />}>{children}</Suspense>
                </Container>
            </main>
            <Footer />
        </div>
    );
};

export default Layout;