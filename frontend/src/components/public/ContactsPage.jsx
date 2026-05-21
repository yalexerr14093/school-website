import React from 'react';
import { Row, Col, Card, ListGroup } from 'react-bootstrap';

const CONTACTS = {
    address: 'г. Москва, ул. Школьная, д. 1',
    phone: '+7 (495) 123-45-67',
    email: 'school1@edu.mos.ru',
    workHours: 'Пн-Пт: 8:00 - 18:00\nСб: 9:00 - 15:00\nВс: выходной',
    reception: 'Кабинет директора: +7 (495) 123-45-68',
    zavuch: 'Кабинет завуча: +7 (495) 123-45-69',
};

/** Условная точка на карте (Москва, район Измайлово) — для демонстрации. */
const MAP_MARKER = { lat: 55.7879, lon: 37.7544 };

function buildOsmEmbedUrl(lat, lon, padding = 0.018) {
    const minLon = lon - padding;
    const minLat = lat - padding * 0.72;
    const maxLon = lon + padding;
    const maxLat = lat + padding * 0.72;
    const bbox = `${minLon},${minLat},${maxLon},${maxLat}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lon}`;
}

const ContactsPage = () => {
    const mapSrc = buildOsmEmbedUrl(MAP_MARKER.lat, MAP_MARKER.lon);

    return (
        <>
            <h1 className="text-center mb-5">Контакты</h1>

            <Row className="mb-5">
                <Col md={6} className="mb-4 mb-md-0">
                    <Card className="h-100">
                        <Card.Body>
                            <Card.Title className="mb-4">Как нас найти</Card.Title>
                            <ListGroup variant="flush">
                                <ListGroup.Item>
                                    <strong>Адрес:</strong> {CONTACTS.address}
                                </ListGroup.Item>
                                <ListGroup.Item>
                                    <strong>Телефон:</strong> {CONTACTS.phone}
                                </ListGroup.Item>
                                <ListGroup.Item>
                                    <strong>Email:</strong> {CONTACTS.email}
                                </ListGroup.Item>
                                <ListGroup.Item>
                                    <strong>Режим работы:</strong>
                                    <br />
                                    {CONTACTS.workHours.split('\n').map((line) => (
                                        <span key={line}>
                                            {line}
                                            <br />
                                        </span>
                                    ))}
                                </ListGroup.Item>
                                <ListGroup.Item>
                                    <strong>Приемная:</strong> {CONTACTS.reception}
                                </ListGroup.Item>
                                <ListGroup.Item>
                                    <strong>Завуч:</strong> {CONTACTS.zavuch}
                                </ListGroup.Item>
                            </ListGroup>
                        </Card.Body>
                    </Card>
                </Col>

                <Col md={6}>
                    <Card className="h-100">
                        <Card.Body>
                            <Card.Title className="mb-4">Схема проезда</Card.Title>
                            <div className="ratio ratio-4x3 rounded-3 overflow-hidden shadow-sm">
                                <iframe
                                    title="Карта: примерное расположение школы в Москве"
                                    src={mapSrc}
                                    className="border-0"
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    allowFullScreen
                                />
                            </div>
                            <p className="mt-3 text-muted small mb-0">
                                Карта OpenStreetMap. Метка условная (демо), координаты:{' '}
                                {MAP_MARKER.lat.toFixed(4)}, {MAP_MARKER.lon.toFixed(4)}.
                            </p>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Row>
                <Col>
                    <Card className="bg-light">
                        <Card.Body>
                            <Card.Title>Как добраться</Card.Title>
                            <Row>
                                <Col md={4}>
                                    <h2 className="h6">На метро:</h2>
                                    <p className="small mb-0">
                                        Станция «Школьная» (выход №3), далее автобус 123 до остановки «Школа»
                                    </p>
                                </Col>
                                <Col md={4}>
                                    <h2 className="h6">На автобусе:</h2>
                                    <p className="small mb-0">
                                        Автобусы № 10, 25, 45 до остановки «Улица Школьная»
                                    </p>
                                </Col>
                                <Col md={4}>
                                    <h2 className="h6">На машине:</h2>
                                    <p className="small mb-0">
                                        По Школьному шоссе, поворот на улицу Образования. Есть парковка
                                    </p>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </>
    );
};

export default ContactsPage;
