import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';

const AdminNewsCreate = observer(() => {
    const navigate = useNavigate();
    const { adminStore, authStore } = rootStore;

    const [formData, setFormData] = useState({
        title: '',
        content: '',
        status: 'draft'
    });
    const [photos, setPhotos] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [previews, setPreviews] = useState([]);
    const [coverIndex, setCoverIndex] = useState(0); // по умолчанию первое фото

    useEffect(() => {
        if (!authStore.isAuthenticated) navigate('/login');
    }, [authStore.isAuthenticated, navigate]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePhotoChange = (e) => {
        const files = Array.from(e.target.files);
        if (photos.length + files.length > 10) {
            alert(`Можно загрузить не более 10 фотографий. Уже выбрано: ${photos.length}`);
            return;
        }
        setPhotos(prev => [...prev, ...files]);
        const newPreviews = files.map(f => URL.createObjectURL(f));
        setPreviews(prev => [...prev, ...newPreviews]);
    };

    const handleRemovePhoto = (index) => {
        setPhotos(prev => prev.filter((_, i) => i !== index));
        setPreviews(prev => {
            URL.revokeObjectURL(prev[index]);
            return prev.filter((_, i) => i !== index);
        });
        // корректируем coverIndex, если удалили выбранное фото
        if (coverIndex === index) setCoverIndex(0);
        else if (coverIndex > index) setCoverIndex(prev => prev - 1);
    };

    const handleDocumentChange = (e) => {
        const files = Array.from(e.target.files);
        if (documents.length + files.length > 2) {
            alert(`Можно загрузить не более 2 документов. Уже выбрано: ${documents.length}`);
            return;
        }
        setDocuments(prev => [...prev, ...files]);
    };

    const handleRemoveDocument = (index) => {
        setDocuments(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const formDataToSend = new FormData();
        formDataToSend.append('title', formData.title);
        formDataToSend.append('content', formData.content);
        formDataToSend.append('status', formData.status);
        formDataToSend.append('coverIndex', coverIndex); // передаём индекс выбранной обложки

        photos.forEach(photo => formDataToSend.append('photos', photo));
        documents.forEach(doc => formDataToSend.append('documents', doc));

        const success = await adminStore.createNews(formDataToSend);
        if (success) {
            previews.forEach(p => URL.revokeObjectURL(p));
            navigate('/admin');
        }
    };

    return (
        <>
            <Button variant="link" onClick={() => navigate('/admin')} className="mb-3">
                ← Назад к списку
            </Button>

            <Card>
                <Card.Header>
                    <h4 className="mb-0">Создание новой новости</h4>
                </Card.Header>
                <Card.Body>
                    {adminStore.error && <Alert variant="danger">{adminStore.error}</Alert>}

                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3">
                            <Form.Label>Заголовок *</Form.Label>
                            <Form.Control
                                type="text"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                required
                                placeholder="Введите заголовок новости"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Текст новости *</Form.Label>
                            <Form.Control
                                as="textarea"
                                name="content"
                                value={formData.content}
                                onChange={handleChange}
                                required
                                rows={10}
                                placeholder="Введите текст новости"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Статус</Form.Label>
                            <Form.Select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                            >
                                <option value="draft">Черновик</option>
                                <option value="published">Опубликовать</option>
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Фотографии (до 10 шт)</Form.Label>
                            <Form.Control
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                                multiple
                            />
                            <Form.Text className="text-muted">
                                Максимальный размер файла: 5MB
                            </Form.Text>
                            {photos.length > 0 && (
                                <div className="mt-3">
                                    <h6>Выбранные фото (укажите обложку):</h6>
                                    <div className="d-flex flex-wrap gap-3">
                                        {photos.map((photo, idx) => (
                                            <div key={idx} className="position-relative" style={{ width: '120px' }}>
                                                <img
                                                    src={previews[idx]}
                                                    alt={`preview-${idx}`}
                                                    style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '4px' }}
                                                />
                                                <Button
                                                    variant={coverIndex === idx ? 'success' : 'outline-secondary'}
                                                    size="sm"
                                                    className="position-absolute top-0 start-0"
                                                    onClick={() => setCoverIndex(idx)}
                                                    style={{ borderRadius: '50%', width: '24px', height: '24px', padding: 0 }}
                                                >
                                                    {coverIndex === idx ? '✓' : '☆'}
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    className="position-absolute top-0 end-0"
                                                    onClick={() => handleRemovePhoto(idx)}
                                                    style={{ borderRadius: '50%', width: '24px', height: '24px', padding: 0 }}
                                                >
                                                    ✕
                                                </Button>
                                                <div className="text-truncate small mt-1">{photo.name}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Документы (PDF, Word, до 2 шт)</Form.Label>
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={handleDocumentChange}
                                multiple
                            />
                            <Form.Text className="text-muted">
                                Максимальный размер файла: 10MB
                            </Form.Text>
                            {documents.length > 0 && (
                                <div className="mt-2">
                                    {documents.map((doc, idx) => (
                                        <div key={idx} className="d-flex align-items-center justify-content-between bg-light p-2 rounded mt-2">
                                            <span>
                                                <i className="bi bi-file-text me-2"></i>
                                                {doc.name}
                                            </span>
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => handleRemoveDocument(idx)}
                                            >
                                                ✕
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Form.Group>

                        <div className="d-flex gap-2">
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={adminStore.isLoading}
                            >
                                {adminStore.isLoading ? 'Сохранение...' : 'Создать новость'}
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => navigate('/admin')}
                            >
                                Отмена
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </>
    );
});

export default AdminNewsCreate;