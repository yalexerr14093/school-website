import React, { useEffect, useState } from 'react';
import { Table, Button, Badge, Form, Row, Col, Card } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';

const AdminDashboard = observer(() => {
    const navigate = useNavigate();
    const { adminStore, authStore } = rootStore;
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        // Проверяем авторизацию и токен
        if (!authStore.isAuthenticated) {
            navigate('/login');
            return;
        }
        adminStore.fetchAllNews().catch(() => {
            if (!authStore.isAuthenticated) {
                navigate('/login');
            }
        });
    }, [authStore, adminStore, navigate]);

    const handleDelete = async (id) => {
        await adminStore.deleteNews(id);
    };

    const handleFilterChange = (e) => {
        const newFilter = e.target.value;
        setFilter(newFilter);
        adminStore.setFilter(newFilter);
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusBadge = (status) => {
        return status === 'published' 
            ? <Badge bg="success">Опубликовано</Badge>
            : <Badge bg="warning">Черновик</Badge>;
    };

    const truncate = (s, n = 48) => {
        if (!s) return '';
        const t = s.trim();
        return t.length <= n ? t : `${t.slice(0, n)}…`;
    };

    if (adminStore.isLoading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Загрузка...</span>
                </div>
            </div>
        );
    }

    return (
        <>
            <Row className="mb-4">
                <Col>
                    <h2>Управление новостями</h2>
                </Col>
                <Col xs="auto">
                    <Button as={Link} to="/admin/news/create" variant="success">
                        + Создать новость
                    </Button>
                </Col>
            </Row>

            <Row className="mb-3">
                <Col md={4}>
                    <Form.Select value={filter} onChange={handleFilterChange}>
                        <option value="all">Все новости</option>
                        <option value="published">Опубликованные</option>
                        <option value="draft">Черновики</option>
                    </Form.Select>
                </Col>
                <Col md={8}>
                    <p className="text-muted text-end">
                        Всего новостей: {adminStore.filteredNews.length}
                    </p>
                </Col>
            </Row>

            {adminStore.error && (
                <div className="alert alert-danger">{adminStore.error}</div>
            )}

            <Card>
                <Card.Body>
                    <Table hover responsive>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Заголовок</th>
                                <th>Статус</th>
                                <th>Файлы</th>
                                <th>Дата создания</th>
                                <th>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {adminStore.filteredNews.map(news => (
                                <tr key={news.id}>
                                    <td>{news.id}</td>
                                    <td>
                                        <Link to={`/news/${news.id}`} target="_blank" rel="noreferrer">
                                            {truncate(news.title)}
                                        </Link>
                                    </td>
                                    <td>{getStatusBadge(news.status)}</td>
                                    <td>
                                        {news.files?.length > 0 ? (
                                            <Badge bg="info">
                                                {news.files.filter(f => f.file_type === 'photo').length} фото, {' '}
                                                {news.files.filter(f => f.file_type === 'document').length} док.
                                            </Badge>
                                        ) : 'Нет'}
                                    </td>
                                    <td>{formatDate(news.created_at)}</td>
                                    <td>
                                        <Button
                                            as={Link}
                                            to={`/admin/news/edit/${news.id}`}
                                            variant="primary"
                                            size="sm"
                                            className="me-2"
                                        >
                                            <i className="bi bi-pencil"></i>
                                        </Button>
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={() => handleDelete(news.id)}
                                        >
                                            <i className="bi bi-trash"></i>
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>

                    {adminStore.filteredNews.length === 0 && (
                        <p className="text-center text-muted py-4">
                            Новостей не найдено
                        </p>
                    )}
                </Card.Body>
            </Card>
        </>
    );
});

export default AdminDashboard;