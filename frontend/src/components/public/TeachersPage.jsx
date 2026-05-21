import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Spinner, Alert } from 'react-bootstrap';
import api from '../../services/api';
import { getAssetUrl } from '../../config';
import teacher1 from '../../assets/teacher1.jpg';
import teacher2 from '../../assets/teacher2.jpg';
import teacher3 from '../../assets/teacher3.jpg';
import teacher4 from '../../assets/teacher4.jpg';
import teacher5 from '../../assets/teacher5.jpg';
import teacher6 from '../../assets/teacher6.jpg';

const FALLBACK_PHOTOS = [teacher4, teacher1, teacher2, teacher5, teacher3, teacher6];

const TeachersPage = () => {
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            setError(null);
            try {
                const { data } = await api.get('/staff/public');
                if (!cancelled) setStaff(Array.isArray(data) ? data : []);
            } catch (e) {
                if (!cancelled) {
                    setError('Не удалось загрузить данные с сервера. Показан локальный список.');
                    setStaff([]);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const localTeachers = [
        {
            full_name: 'Александр Иванович Петров',
            position_title: 'Директор школы',
            subject: 'Учитель физики высшей категории',
            experience_text: '30 лет',
            education: 'МГУ, физический факультет',
        },
        {
            full_name: 'Елена Петровна Смирнова',
            position_title: 'Завуч по УВР',
            subject: 'Учитель русского языка и литературы',
            experience_text: '25 лет',
            education: 'МПГУ, филологический факультет',
        },
        {
            full_name: 'Мария Сергеевна Иванова',
            position_title: 'Завуч по ВР',
            subject: 'Учитель истории и обществознания',
            experience_text: '20 лет',
            education: 'МГУ, исторический факультет',
        },
        {
            full_name: 'Дмитрий Николаевич Сидоров',
            position_title: 'Учитель математики',
            subject: 'Высшая категория',
            experience_text: '15 лет',
            education: 'МФТИ, факультет математики',
        },
        {
            full_name: 'Анна Владимировна Козлова',
            position_title: 'Учитель английского языка',
            subject: 'Первая категория',
            experience_text: '12 лет',
            education: 'МГЛУ, факультет иностранных языков',
        },
        {
            full_name: 'Сергей Павлович Морозов',
            position_title: 'Учитель информатики',
            subject: 'Молодой специалист',
            experience_text: '5 лет',
            education: 'МИРЭА, факультет информатики',
        },
    ];

    const list =
        staff.length > 0
            ? staff.map((row, i) => ({
                  ...row,
                  photoSrc: row.photo_filepath ? getAssetUrl(row.photo_filepath) : FALLBACK_PHOTOS[i % FALLBACK_PHOTOS.length],
              }))
            : localTeachers.map((row, i) => ({
                  ...row,
                  id: `local-${i}`,
                  photoSrc: FALLBACK_PHOTOS[i % FALLBACK_PHOTOS.length],
              }));

    return (
        <>
            <h1 className="text-center mb-5">Педагогический состав</h1>

            {loading && (
                <div className="text-center py-4">
                    <Spinner animation="border" role="status" variant="primary">
                        <span className="visually-hidden">Загрузка...</span>
                    </Spinner>
                </div>
            )}

            {error && !loading && <Alert variant="warning">{error}</Alert>}

            <Row>
                {list.map((teacher, index) => (
                    <Col md={4} key={teacher.id ?? `${teacher.full_name}-${index}`} className="mb-4">
                        <Card className="h-100 shadow-sm text-center overflow-hidden">
                            <Card.Img
                                variant="top"
                                src={teacher.photoSrc}
                                alt={`Портрет: ${teacher.full_name}`}
                                loading="lazy"
                                decoding="async"
                                style={{ height: '260px', objectFit: 'cover' }}
                            />
                            <Card.Body>
                                <Card.Title>{teacher.full_name}</Card.Title>
                                <Card.Subtitle className="mb-2 text-primary">
                                    {teacher.position_title}
                                </Card.Subtitle>
                                <Card.Text className="text-start small">
                                    <strong>Предмет:</strong> {teacher.subject || '—'}
                                    <br />
                                    <strong>Образование:</strong> {teacher.education || '—'}
                                    <br />
                                    <strong>Стаж:</strong> {teacher.experience_text || '—'}
                                </Card.Text>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>

            <section className="bg-light p-4 rounded-3 mt-4">
                <h2 className="h3">Наши достижения</h2>
                <p>Коллектив школы гордится своими педагогами. За последние 5 лет:</p>
                <ul>
                    <li>3 учителя получили звание «Заслуженный учитель РФ»</li>
                    <li>12 педагогов стали победителями профессиональных конкурсов</li>
                    <li>25 учителей повысили квалификацию в ведущих вузах страны</li>
                    <li>Ежегодно наши учителя публикуют научные статьи и методические разработки</li>
                </ul>
            </section>
        </>
    );
};

export default TeachersPage;
