import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Button, Form, Alert, Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';
import { getAssetUrl } from '../../config';

const excerpt = (text, maxLen = 300) => {
    if (!text) return '';
    const t = text.trim();
    return t.length <= maxLen ? t : `${t.slice(0, maxLen)}…`;
};

const NewsPage = observer(() => {
    const { newsStore } = rootStore;
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredNews, setFilteredNews] = useState([]);

    useEffect(() => {
        newsStore.fetchPublishedNews();
    }, [newsStore]);

    useEffect(() => {
        if (searchTerm) {
            const filtered = newsStore.news.filter(news => 
                news.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                news.content.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredNews(filtered);
        } else {
            setFilteredNews(newsStore.news);
        }
    }, [searchTerm, newsStore.news]);

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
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

    return (
        <>
            {newsStore.error && (
                <Alert variant="warning" className="mb-4">
                    {newsStore.error}
                </Alert>
            )}
            <h1 className="text-center mb-5">Новости школы</h1>

            <Row className="mb-4">
                <Col md={6} className="mx-auto">
                    <Form.Group>
                        <Form.Control
                            type="text"
                            placeholder="Поиск новостей..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </Form.Group>
                </Col>
            </Row>

            <Row>
                {filteredNews.length > 0 ? (
                    filteredNews.map(news => {
                        const coverPhoto = news.files?.find(f => f.file_type === 'photo' && f.is_cover) || 
                                          news.files?.find(f => f.file_type === 'photo');
                        const documents = news.files?.filter(f => f.file_type === 'document') || [];

                        return (
                            <Col md={12} key={news.id} className="mb-4">
                                <Card className="shadow-sm hover-effect">
                                    <Row className="g-0">
                                        {coverPhoto && (
                                            <Col md={4}>
                                                <div style={{ height: '250px', backgroundColor: '#f8f9fa', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                                    <Card.Img 
                                                        src={getAssetUrl(coverPhoto.filepath)}
                                                        alt={news.title}
                                                        style={{ 
                                                            maxHeight: '100%', 
                                                            maxWidth: '100%', 
                                                            objectFit: 'contain',
                                                            borderTopRightRadius: 0,
                                                            borderBottomRightRadius: 0
                                                        }}
                                                    />
                                                </div>
                                            </Col>
                                        )}
                                        <Col md={coverPhoto ? 8 : 12}>
                                            <Card.Body className="h-100 d-flex flex-column">
                                                <div className="d-flex justify-content-between align-items-start mb-2">
                                                    <Card.Title as={Link} to={`/news/${news.id}`} className="h4 text-decoration-none">
                                                        {news.title}
                                                    </Card.Title>
                                                    <small className="text-muted">
                                                        {formatDate(news.created_at)}
                                                    </small>
                                                </div>
                                                
                                                <Card.Text className="flex-grow-1">{excerpt(news.content, 300)}</Card.Text>

                                                {documents.length > 0 && (
                                                    <div className="mb-3">
                                                        <small className="text-muted">
                                                            Документы: {documents.length}
                                                        </small>
                                                    </div>
                                                )}

                                                <Button 
                                                    as={Link} 
                                                    to={`/news/${news.id}`} 
                                                    variant="primary"
                                                    className="align-self-start"
                                                >
                                                    Читать полностью
                                                </Button>
                                            </Card.Body>
                                        </Col>
                                    </Row>
                                </Card>
                            </Col>
                        );
                    })
                ) : (
                    <Col>
                        <p className="text-center text-muted py-5">
                            {searchTerm ? 'Новости не найдены' : 'Новостей пока нет'}
                        </p>
                    </Col>
                )}
            </Row>
        </>
    );
});

export default NewsPage;