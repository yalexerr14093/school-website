import React from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import schoolPhoto from '../../assets/school.jfif';

const AboutPage = () => {
    const schoolInfo = {
        name: "МБОУ 'Средняя школа №1'",
        founded: 1965,
        students: 850,
        teachers: 45,
        classes: 32,
        motto: "Знания - сила, творчество - успех!",
        description: "Наша школа - это пространство возможностей, где каждый ученик может раскрыть свой потенциал. Мы создаем комфортную образовательную среду, сочетающую традиции и инновации.",
        history: "Школа открыта в 1965 году. За годы работы выпустила более 5000 учеников, 98 из которых окончили школу с золотой медалью. С 2010 года школа является экспериментальной площадкой по внедрению цифровых технологий.",
        features: [
            "Профильное обучение в 10-11 классах",
            "Углубленное изучение математики и английского языка",
            "Современные лаборатории и компьютерные классы",
            "Спортивные секции и творческие кружки",
            "Психологическая поддержка учеников"
        ]
    };

    return (
        <>
            <section className="mb-5">
                <h1 className="text-center mb-4">{schoolInfo.name}</h1>
                <p className="lead text-center mb-5">{schoolInfo.motto}</p>
                
                <Row className="mb-5 align-items-stretch">
                    <Col md={6} className="mb-4 mb-md-0">
                        <div className="rounded-3 overflow-hidden shadow-sm h-100" style={{ minHeight: '280px' }}>
                            <img
                                src={schoolPhoto}
                                alt="Здание и территория школы"
                                className="w-100 h-100"
                                style={{ objectFit: 'cover', minHeight: '320px', maxHeight: '440px', display: 'block' }}
                                width={800}
                                height={530}
                                decoding="async"
                            />
                        </div>
                    </Col>
                    <Col md={6}>
                        <h2>О школе</h2>
                        <p>{schoolInfo.description}</p>
                        <p>{schoolInfo.history}</p>
                    </Col>
                </Row>

                <Row className="mb-5">
                    <Col md={3}>
                        <Card className="text-center p-3 h-100">
                            <i className="bi bi-calendar fs-1 mb-3"></i>
                            <h3>{schoolInfo.founded}</h3>
                            <p>Год основания</p>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="text-center p-3 h-100">
                            <i className="bi bi-people fs-1 mb-3"></i>
                            <h3>{schoolInfo.students}</h3>
                            <p>Учеников</p>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="text-center p-3 h-100">
                            <i className="bi bi-person-badge fs-1 mb-3"></i>
                            <h3>{schoolInfo.teachers}</h3>
                            <p>Учителей</p>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="text-center p-3 h-100">
                            <i className="bi bi-door-open fs-1 mb-3"></i>
                            <h3>{schoolInfo.classes}</h3>
                            <p>Классов</p>
                        </Card>
                    </Col>
                </Row>

                <Row>
                    <Col>
                        <h2 className="mb-4">Наши преимущества</h2>
                        <ul className="list-group">
                            {schoolInfo.features.map((feature, index) => (
                                <li key={index} className="list-group-item">
                                    <i className="bi bi-check-circle-fill text-primary me-2"></i>
                                    {feature}
                                </li>
                            ))}
                        </ul>
                    </Col>
                </Row>
            </section>
        </>
    );
};

export default AboutPage;