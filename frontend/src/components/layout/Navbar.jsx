import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, Nav, Navbar as BootstrapNavbar, Button } from 'react-bootstrap';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';

const Navbar = observer(() => {
    const navigate = useNavigate();
    const { authStore } = rootStore;

    const handleLogout = () => {
        authStore.logout();
        navigate('/');
    };

    return (
        <BootstrapNavbar
            bg="dark"
            variant="dark"
            expand="lg"
            sticky="top"
            aria-label="Главная навигация"
        >
            <Container>
                <BootstrapNavbar.Brand as={Link} to="/">
                    Школьный портал
                </BootstrapNavbar.Brand>
                <BootstrapNavbar.Toggle aria-controls="site-nav-collapse" aria-label="Открыть меню" />
                <BootstrapNavbar.Collapse id="site-nav-collapse">
                    <Nav className="me-auto">
                        <Nav.Link as={Link} to="/">Главная</Nav.Link>
                        <Nav.Link as={Link} to="/about">О школе</Nav.Link>
                        <Nav.Link as={Link} to="/teachers">Педагоги</Nav.Link>
                        <Nav.Link as={Link} to="/news">Новости</Nav.Link>
                        <Nav.Link as={Link} to="/contacts">Контакты</Nav.Link>
                    </Nav>
                    <Nav aria-label="Аккаунт и вход">
                        {authStore.isAuthenticated ? (
                            <>
                                <Nav.Link as={Link} to="/admin">
                                    Админ-панель
                                </Nav.Link>
                                <Button 
                                    variant="outline-light" 
                                    size="sm" 
                                    onClick={handleLogout}
                                >
                                    Выйти
                                </Button>
                            </>
                        ) : (
                            <Nav.Link as={Link} to="/login">
                                Вход для администратора
                            </Nav.Link>
                        )}
                    </Nav>
                </BootstrapNavbar.Collapse>
            </Container>
        </BootstrapNavbar>
    );
});

export default Navbar;