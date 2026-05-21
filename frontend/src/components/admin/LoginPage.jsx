import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';

const LoginPage = observer(() => {
    const navigate = useNavigate();
    const { authStore } = rootStore;
    
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        rememberMe: false
    });

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const success = await authStore.login(
            formData.username,
            formData.password,
            formData.rememberMe
        );

        if (success) {
            navigate('/admin');
        }
    };

    return (
        <Container
            className="d-flex align-items-center justify-content-center py-4"
            style={{ minHeight: '100vh' }}
        >
            <Row className="w-100">
                <Col md={6} lg={4} className="mx-auto">
                    <Card className="shadow-lg border-0">
                        <Card.Body className="p-5">
                            <div className="text-center mb-4">
                                <h1 className="h4 mb-2">Вход в админ-панель</h1>
                                <p className="text-muted small mb-0">Только для администратора</p>
                            </div>

                            {authStore.error && (
                                <Alert variant="danger" className="py-2">
                                    {authStore.error}
                                </Alert>
                            )}

                            <Form onSubmit={handleSubmit} noValidate>
                                <Form.Group className="mb-3" controlId="login-username">
                                    <Form.Label>Имя пользователя</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="username"
                                        autoComplete="username"
                                        value={formData.username}
                                        onChange={handleChange}
                                        placeholder="Введите логин"
                                        required
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3" controlId="login-password">
                                    <Form.Label>Пароль</Form.Label>
                                    <Form.Control
                                        type="password"
                                        name="password"
                                        autoComplete="current-password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Введите пароль"
                                        required
                                    />
                                </Form.Group>

                                <Form.Group className="mb-4">
                                    <Form.Check
                                        type="checkbox"
                                        name="rememberMe"
                                        label="Запомнить меня"
                                        checked={formData.rememberMe}
                                        onChange={handleChange}
                                    />
                                </Form.Group>

                                <Button
                                    type="submit"
                                    variant="primary"
                                    className="w-100 py-2"
                                    disabled={authStore.isLoading}
                                >
                                    {authStore.isLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                                            Вход...
                                        </>
                                    ) : (
                                        'Войти'
                                    )}
                                </Button>
                            </Form>

                            <div className="text-center mt-3">
                                <Button 
                                    variant="link" 
                                    size="sm" 
                                    onClick={() => navigate('/')}
                                >
                                    ← Вернуться на сайт
                                </Button>
                            </div>

                            {import.meta.env.DEV && (
                                <>
                                    <hr className="my-4" />
                                    <div className="text-muted small text-center">
                                        <p className="mb-1">Демо-доступ:</p>
                                        <p className="mb-0">Логин: admin</p>
                                        <p className="mb-0">Пароль: admin123</p>
                                    </div>
                                </>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
});

export default LoginPage;