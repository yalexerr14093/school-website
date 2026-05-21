import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';

import Layout from './components/layout/Layout';
import PageLoader from './components/common/PageLoader';

import rootStore from './stores';

const HomePage = lazy(() => import('./components/public/HomePage'));
const AboutPage = lazy(() => import('./components/public/AboutPage'));
const TeachersPage = lazy(() => import('./components/public/TeachersPage'));
const ContactsPage = lazy(() => import('./components/public/ContactsPage'));
const NewsPage = lazy(() => import('./components/public/NewsPage'));
const NewsDetailPage = lazy(() => import('./components/public/NewsDetailPage'));
const LoginPage = lazy(() => import('./components/admin/LoginPage'));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const AdminNewsCreate = lazy(() => import('./components/admin/AdminNewsCreate'));
const AdminNewsEdit = lazy(() => import('./components/admin/AdminNewsEdit'));

const ProtectedRoute = ({ children }) => {
    if (!rootStore.authStore.isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    return children;
};

const App = observer(() => {
    return (
        <Router>
            <Routes>
                <Route
                    path="/"
                    element={
                        <Layout>
                            <HomePage />
                        </Layout>
                    }
                />
                <Route
                    path="/about"
                    element={
                        <Layout>
                            <AboutPage />
                        </Layout>
                    }
                />
                <Route
                    path="/teachers"
                    element={
                        <Layout>
                            <TeachersPage />
                        </Layout>
                    }
                />
                <Route
                    path="/contacts"
                    element={
                        <Layout>
                            <ContactsPage />
                        </Layout>
                    }
                />
                <Route
                    path="/news"
                    element={
                        <Layout>
                            <NewsPage />
                        </Layout>
                    }
                />
                <Route
                    path="/news/:id"
                    element={
                        <Layout>
                            <NewsDetailPage />
                        </Layout>
                    }
                />
                <Route
                    path="/login"
                    element={
                        <Suspense fallback={<PageLoader className="min-vh-100" minHeight="100vh" />}>
                            <LoginPage />
                        </Suspense>
                    }
                />

                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute>
                            <Suspense fallback={<PageLoader className="min-vh-100" minHeight="100vh" />}>
                                <AdminLayout />
                            </Suspense>
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<AdminDashboard />} />
                    <Route path="news/create" element={<AdminNewsCreate />} />
                    <Route path="news/edit/:id" element={<AdminNewsEdit />} />
                </Route>
            </Routes>
        </Router>
    );
});

export default App;
