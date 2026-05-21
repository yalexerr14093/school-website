import React, { Suspense } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';
import PageLoader from '../common/PageLoader';

const navLinkClass = ({ isActive }) =>
    [
        'nav-link',
        'text-white',
        'd-flex',
        'align-items-center',
        'gap-2',
        'py-2',
        'rounded',
        isActive ? 'bg-light bg-opacity-10 fw-semibold' : '',
    ]
        .filter(Boolean)
        .join(' ');

const AdminLayout = observer(() => {
    const navigate = useNavigate();
    const { authStore } = rootStore;

    const handleLogout = () => {
        authStore.logout();
        navigate('/login');
    };

    return (
        <div className="admin-layout">
            <aside className="admin-sidebar" aria-label="Меню администратора">
                <div className="p-1">
                    <p className="h5 text-center mb-4 fw-semibold m-0">Админ-панель</p>
                    <Nav className="flex-column" as="nav">
                        <NavLink to="/admin" end className={navLinkClass}>
                            <i className="bi bi-speedometer2" aria-hidden="true" />
                            Дашборд
                        </NavLink>
                        <NavLink to="/admin/news/create" className={navLinkClass}>
                            <i className="bi bi-plus-circle" aria-hidden="true" />
                            Создать новость
                        </NavLink>
                        <NavLink to="/" className={(props) => `${navLinkClass(props)} mt-4`}>
                            <i className="bi bi-house-door" aria-hidden="true" />
                            На сайт
                        </NavLink>
                    </Nav>
                </div>
            </aside>

            <div className="admin-content flex-grow-1">
                <Navbar bg="light" className="mb-4 px-3" expand="lg" aria-label="Панель администратора">
                    <Container fluid>
                        <Navbar.Brand className="mb-0 h6">Управление новостями</Navbar.Brand>
                        <Navbar.Toggle aria-controls="admin-top-nav" aria-label="Меню панели" />
                        <Navbar.Collapse id="admin-top-nav" className="justify-content-end">
                            <Navbar.Text className="me-3">
                                Вы вошли как: <strong>{authStore.user?.username || 'admin'}</strong>
                            </Navbar.Text>
                            <Button variant="outline-danger" size="sm" onClick={handleLogout}>
                                Выйти
                            </Button>
                        </Navbar.Collapse>
                    </Container>
                </Navbar>

                <Container fluid>
                    <Suspense fallback={<PageLoader />}>
                        <Outlet />
                    </Suspense>
                </Container>
            </div>
        </div>
    );
});

export default AdminLayout;
