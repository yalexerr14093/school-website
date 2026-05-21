import React, { useState, useEffect, useCallback } from 'react';
import { Form, Button, Card, Alert, Row, Col, Badge } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import rootStore from '../../stores';
import api from '../../services/api';

const AdminNewsEdit = observer(() => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { adminStore, authStore } = rootStore;

    const [formData, setFormData] = useState({
        title: '',
        content: '',
        status: 'draft'
    });

    const [existingFiles, setExistingFiles] = useState([]);
    const [newPhotos, setNewPhotos] = useState([]);
    const [newDocuments, setNewDocuments] = useState([]);
    const [newPreviews, setNewPreviews] = useState([]);
    const [coverIndex, setCoverIndex] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);

    const loadNews = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const { data: news } = await api.get(`/news/admin/item/${id}`);
            setFormData({
                title: news.title,
                content: news.content,
                status: news.status
            });
            setExistingFiles(news.files || []);
        } catch {
            setLoadError('Новость не найдена или нет доступа');
            setFormData({ title: '', content: '', status: 'draft' });
            setExistingFiles([]);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (!authStore.isAuthenticated) {
            navigate('/login');
            return;
        }
        loadNews();
    }, [authStore.isAuthenticated, navigate, loadNews]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleNewPhotoChange = (e) => {
        const files = Array.from(e.target.files);
        if (newPhotos.length + files.length > 10) {
            alert(`Можно загрузить не более 10 новых фотографий. Уже выбрано: ${newPhotos.length}`);
            return;
        }
        setNewPhotos(prev => [...prev, ...files]);
        const newPreviewsArray = files.map(f => URL.createObjectURL(f));
        setNewPreviews(prev => [...prev, ...newPreviewsArray]);
    };

    const handleRemoveNewPhoto = (index) => {
        setNewPhotos(prev => prev.filter((_, i) => i !== index));
        setNewPreviews(prev => {
            URL.revokeObjectURL(prev[index]);
            return prev.filter((_, i) => i !== index);
        });
        if (coverIndex === index) setCoverIndex(null);
        else if (coverIndex > index) setCoverIndex(prev => prev - 1);
    };

    const handleNewDocumentChange = (e) => {
        const files = Array.from(e.target.files);
        if (newDocuments.length + files.length > 2) {
            alert(`Можно загрузить не более 2 новых документов. Уже выбрано: ${newDocuments.length}`);
            return;
        }
        setNewDocuments(prev => [...prev, ...files]);
    };

    const handleRemoveNewDocument = (index) => {
        setNewDocuments(prev => prev.filter((_, i) => i !== index));
    };

    const handleRemoveExistingFile = async (fileId) => {
        if (window.confirm('Удалить этот файл?')) {
            const success = await adminStore.deleteFile(fileId);
            if (success) {
                setExistingFiles(prev => prev.filter(f => f.id !== fileId));
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const formDataToSend = new FormData();
        formDataToSend.append('title', formData.title);
        formDataToSend.append('content', formData.content);
        formDataToSend.append('status', formData.status);
        // Если выбрана обложка среди новых фото, передаём её индекс, иначе null (бэкенд сбросит старые обложки)
        formDataToSend.append('coverIndex', coverIndex !== null ? coverIndex : '');

        newPhotos.forEach(photo => formDataToSend.append('photos', photo));
        newDocuments.forEach(doc => formDataToSend.append('documents', doc));

        const success = await adminStore.updateNews(id, formDataToSend);
        if (success) {
            newPreviews.forEach(p => URL.revokeObjectURL(p));
            navigate('/admin');
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Загрузка...</span>
                </div>
            </div>
        );
    }

    if (loadError) {
        return <Alert variant="danger">{loadError}</Alert>;
    }

    return (
        <>
            <Button variant="link" onClick={() => navigate('/admin')} className="mb-3">
                ← Назад к списку
            </Button>

            <Card>
                <Card.Header>
                    <h4 className="mb-0">Редактирование новости</h4>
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
                                <option value="published">Опубликовано</option>
                            </Form.Select>
                        </Form.Group>

                        {/* Существующие файлы */}
                        {existingFiles.length > 0 && (
                            <div className="mb-3">
                                <Form.Label>Текущие файлы</Form.Label>
                                <div className="border p-3 rounded">
                                    <Row>
                                        {existingFiles.map(file => (
                                            <Col md={6} key={file.id} className="mb-2">
                                                <div className="d-flex justify-content-between align-items-center bg-light p-2 rounded">
                                                    <span>
                                                        {file.file_type === 'photo' ? (
                                                            <i className="bi bi-image me-2"></i>
                                                        ) : (
                                                            <i className="bi bi-file-text me-2"></i>
                                                        )}
                                                        {file.filename}
                                                        {file.is_cover && <Badge bg="success" className="ms-2">обложка</Badge>}
                                                    </span>
                                                    <Button
                                                        variant="danger"
                                                        size="sm"
                                                        onClick={() => handleRemoveExistingFile(file.id)}
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                    </Button>
                                                </div>
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                            </div>
                        )}

                        {/* Новые фото */}
                        <Form.Group className="mb-3">
                            <Form.Label>Добавить новые фотографии (до 10 шт)</Form.Label>
                            <Form.Control
                                type="file"
                                accept="image/*"
                                onChange={handleNewPhotoChange}
                                multiple
                            />
                            {newPhotos.length > 0 && (
                                <div className="mt-3">
                                    <h6>Новые фото (выберите обложку из новых):</h6>
                                    <div className="d-flex flex-wrap gap-3">
                                        {newPhotos.map((photo, idx) => (
                                            <div key={idx} className="position-relative" style={{ width: '120px' }}>
                                                <img
                                                    src={newPreviews[idx]}
                                                    alt={`new-${idx}`}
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
                                                    onClick={() => handleRemoveNewPhoto(idx)}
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

                        {/* Новые документы */}
                        <Form.Group className="mb-3">
                            <Form.Label>Добавить новые документы</Form.Label>
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={handleNewDocumentChange}
                                multiple
                            />
                            {newDocuments.map((doc, idx) => (
                                <div key={idx} className="d-flex align-items-center justify-content-between bg-light p-2 rounded mt-2">
                                    <span><i className="bi bi-file-text me-2"></i>{doc.name}</span>
                                    <Button variant="danger" size="sm" onClick={() => handleRemoveNewDocument(idx)}>✕</Button>
                                </div>
                            ))}
                        </Form.Group>

                        <div className="d-flex gap-2">
                            <Button type="submit" variant="primary" disabled={adminStore.isLoading}>
                                {adminStore.isLoading ? 'Сохранение...' : 'Сохранить изменения'}
                            </Button>
                            <Button variant="secondary" onClick={() => navigate('/admin')}>
                                Отмена
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </>
    );
});

export default AdminNewsEdit;