import React from 'react';
import { Row, Col, Card, Button, Alert, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';
import { getAssetUrl } from '../../config';
import zavuchPhoto from '../../assets/main.jpg';

const excerpt = (text, maxLen = 120) => {
    if (!text) return '';
    const t = text.trim();
    return t.length <= maxLen ? t : `${t.slice(0, maxLen)}…`;
};

const HomePage = observer(() => {
    const { newsStore } = rootStore;

    React.useEffect(() => {
        newsStore.fetchPublishedNews();
    }, [newsStore]);

    const zavuchInfo = {
        name: "Елена Петровна Смирнова",
        position: "Заместитель директора по учебно-воспитательной работе",
        experience: "25 лет педагогического стажа",
        education: "Высшее, МПГУ, 1998",
        quote: "Образование - это не подготовка к жизни, это сама жизнь"
    };

    return (
        <>
            {newsStore.error && (
                <Alert variant="warning" className="mb-4">
                    {newsStore.error}
                </Alert>
            )}

            <section
                className="bg-light py-5 rounded-3 mb-5"
                aria-labelledby="home-hero-heading"
            >
                    <Row className="align-items-center">
                        <Col md={4} className="text-center mb-4 mb-md-0">
                            <div className="rounded-circle overflow-hidden d-inline-block hero-avatar-ring border border-3 border-primary border-opacity-25 shadow-sm">
                                <img
                                    src={zavuchPhoto}
                                    alt={`Портрет: ${zavuchInfo.name}`}
                                    width={500}
                                    height={500}
                                    className="w-100 h-100"
                                    style={{ objectFit: 'cover', display: 'block' }}
                                    decoding="async"
                                />
                            </div>
                        </Col>
                        <Col md={8}>
                            <h1 id="home-hero-heading" className="display-4 mb-3">{zavuchInfo.name}</h1>
                            <p className="h4 text-primary mb-3">{zavuchInfo.position}</p>
                            <p className="lead mb-3">{zavuchInfo.quote}</p>
                            <p><strong>Образование:</strong> {zavuchInfo.education}</p>
                            <p><strong>Стаж:</strong> {zavuchInfo.experience}</p>
                        </Col>
                    </Row>
            </section>

            <section className="mb-5" aria-labelledby="home-news-heading">
                <h2 id="home-news-heading" className="text-center mb-4">
                    Последние новости
                </h2>
                {newsStore.isLoading && newsStore.news.length === 0 ? (
                    <div className="text-center py-5">
                        <Spinner animation="border" role="status" className="text-primary">
                            <span className="visually-hidden">Загрузка...</span>
                        </Spinner>
                    </div>
                ) : null}
                <Row>
                    {newsStore.news.slice(0, 3).map((news) => {
                        // Ищем обложку, если нет – первое фото
                        const coverPhoto =
                            news.files?.find((f) => f.file_type === 'photo' && f.is_cover) ||
                            news.files?.find((f) => f.file_type === 'photo');
                        return (
                            <Col md={4} key={news.id} className="mb-4">
                                <Card className="h-100 shadow-sm hover-effect">
                                    {coverPhoto && (
                                        <div className="news-card-thumb">
                                            <Card.Img
                                                variant="top"
                                                src={getAssetUrl(coverPhoto.filepath)}
                                                alt={news.title}
                                                loading="lazy"
                                                decoding="async"
                                                style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                                            />
                                        </div>
                                    )}
                                    <Card.Body>
                                        <Card.Title>{news.title}</Card.Title>
                                        <Card.Text className="text-muted small">
                                            {new Date(news.created_at).toLocaleDateString()}
                                        </Card.Text>
                                        <Card.Text>{excerpt(news.content, 100)}</Card.Text>
                                        <Button 
                                            as={Link} 
                                            to={`/news/${news.id}`} 
                                            variant="primary"
                                        >
                                            Читать далее
                                        </Button>
                                    </Card.Body>
                                </Card>
                            </Col>
                        );
                    })}
                </Row>
                <div className="text-center mt-3">
                    <Button as={Link} to="/news" variant="outline-primary">
                        Все новости
                    </Button>
                </div>
            </section>

            <section className="bg-primary text-white py-5 rounded-3" aria-labelledby="home-quicklinks-heading">
                    <h2 id="home-quicklinks-heading" className="text-center mb-4 h3">
                        Быстрые ссылки
                    </h2>
                    <Row>
                        <Col md={3} className="text-center mb-3">
                            <div className="p-3">
                                <i className="bi bi-building fs-1 mb-3 d-block" aria-hidden="true" />
                                <h3 className="h5">О школе</h3>
                                <Button variant="light" size="sm" as={Link} to="/about">
                                    Подробнее
                                </Button>
                            </div>
                        </Col>
                        <Col md={3} className="text-center mb-3">
                            <div className="p-3">
                                <i className="bi bi-people fs-1 mb-3 d-block" aria-hidden="true" />
                                <h3 className="h5">Педагоги</h3>
                                <Button variant="light" size="sm" as={Link} to="/teachers">
                                    Состав
                                </Button>
                            </div>
                        </Col>
                        <Col md={3} className="text-center mb-3">
                            <div className="p-3">
                                <i className="bi bi-newspaper fs-1 mb-3 d-block" aria-hidden="true" />
                                <h3 className="h5">Новости</h3>
                                <Button variant="light" size="sm" as={Link} to="/news">
                                    Читать
                                </Button>
                            </div>
                        </Col>
                        <Col md={3} className="text-center mb-3">
                            <div className="p-3">
                                <i className="bi bi-envelope fs-1 mb-3 d-block" aria-hidden="true" />
                                <h3 className="h5">Контакты</h3>
                                <Button variant="light" size="sm" as={Link} to="/contacts">
                                    Найти нас
                                </Button>
                            </div>
                        </Col>
                    </Row>
            </section>
        </>
    );
});

export default HomePage;