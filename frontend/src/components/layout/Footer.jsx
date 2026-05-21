import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';

const Footer = () => {
    return (
        <footer className="bg-dark text-light mt-auto py-4 border-top border-secondary">
            <Container>
                <Row>
                    <Col md={4}>
                        <h2 className="h5">О школе</h2>
                        <p>Муниципальное бюджетное общеобразовательное учреждение "Средняя школа №1"</p>
                    </Col>
                    <Col md={4}>
                        <h2 className="h5">Контакты</h2>
                        <p>Email: school1@edu.mos.ru<br />
                        Тел: +7 (495) 123-45-67<br />
                        Адрес: г. Москва, ул. Школьная, д. 1</p>
                    </Col>
                    <Col md={4}>
                        <h2 className="h5">Режим работы</h2>
                        <p>Пн-Пт: 8:00 - 18:00<br />
                        Сб: 9:00 - 15:00<br />
                        Вс: выходной</p>
                    </Col>
                </Row>
                <Row className="mt-3">
                    <Col className="text-center">
                        <p className="mb-0">&copy; {new Date().getFullYear()} Школьный портал. Все права защищены.</p>
                    </Col>
                </Row>
            </Container>
        </footer>
    );
};

export default Footer;