import React, { useEffect } from 'react';
import { Row, Col, Card, Button, ListGroup, Container } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';
import ImageSlider from '../common/ImageSlider';
import { getAssetUrl } from '../../config';

const truncateTitle = (title, maxLen = 52) => {
    if (!title) return '';
    const t = title.trim();
    return t.length <= maxLen ? t : `${t.slice(0, maxLen)}…`;
};

const NewsDetailPage = observer(() => {
    const { id } = useParams();
    const { newsStore } = rootStore;

    useEffect(() => {
        newsStore.fetchNewsById(id);
        return () => {
            newsStore.clearCurrentNews();
        };
    }, [id, newsStore]);

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleDownload = (file) => {
        const url = getAssetUrl(file.filepath);
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
    };

    if (newsStore.isLoading) {
        return (
            <Container className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Загрузка...</span>
                </div>
            </Container>
        );
    }

    if (!newsStore.currentNews) {
        return (
            <Container className="text-center py-5">
                <h3>Новость не найдена</h3>
                <Button as={Link} to="/news" variant="primary" className="mt-3">
                    Вернуться к новостям
                </Button>
            </Container>
        );
    }

    const news = newsStore.currentNews;
    const photos = news.files?.filter(f => f.file_type === 'photo') || [];
    const documents = news.files?.filter(f => f.file_type === 'document') || [];

    return (
        <>
            <Button as={Link} to="/news" variant="outline-primary" className="mb-4">
                ← Назад к новостям
            </Button>

            <Card className="shadow-sm">
                <Card.Header className="bg-white py-3">
                    <Row>
                        <Col>
                            <h1 className="h3 mb-2">{news.title}</h1>
                            <div className="text-muted">
                                <small>
                                    Опубликовано: {formatDate(news.created_at)}
                                    {news.updated_at !== news.created_at &&
                                        ` (обновлено: ${formatDate(news.updated_at)})`}
                                </small>
                            </div>
                        </Col>
                    </Row>
                </Card.Header>

                <Card.Body>
                    {/* Текст новости сверху */}
                    <div className="news-content mb-4">
                        {news.content.split('\n').map((paragraph, idx) => (
                            <p key={idx}>{paragraph}</p>
                        ))}
                    </div>

                    {/* Галерея под текстом */}
                    {photos.length > 0 && (
                        <div className="mb-4">
                            <ImageSlider images={photos} galleryLabel={news.title} />
                        </div>
                    )}

                    {/* Документы внизу */}
                    {documents.length > 0 && (
                        <div className="mt-4">
                            <h5>Прикрепленные документы:</h5>
                            <ListGroup>
                                {documents.map((doc, idx) => (
                                    <ListGroup.Item
                                        key={idx}
                                        action
                                        onClick={() => handleDownload(doc)}
                                        className="d-flex justify-content-between align-items-center"
                                    >
                                        <span>
                                            <i className="bi bi-file-text me-2"></i>
                                            {doc.filename}
                                        </span>
                                        <small className="text-muted">
                                            {doc.mimetype?.includes('pdf') ? 'PDF' : 'Файл'}
                                        </small>
                                    </ListGroup.Item>
                                ))}
                            </ListGroup>
                        </div>
                    )}
                </Card.Body>
            </Card>

            <section className="mt-5">
                <h4 className="mb-4">Последние новости</h4>
                <Row>
                    {newsStore.news
                        .filter(n => n.id !== news.id)
                        .slice(0, 3)
                        .map(similarNews => (
                            <Col md={4} key={similarNews.id}>
                                <Card className="h-100 shadow-sm">
                                    <Card.Body>
                                        <Card.Title>
                                            <Link to={`/news/${similarNews.id}`} className="text-decoration-none">
                                                {truncateTitle(similarNews.title)}
                                            </Link>
                                        </Card.Title>
                                        <Card.Text className="text-muted small">
                                            {new Date(similarNews.created_at).toLocaleDateString()}
                                        </Card.Text>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))
                    }
                </Row>
            </section>
        </>
    );
});

export default NewsDetailPage;