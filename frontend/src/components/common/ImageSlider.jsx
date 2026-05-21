import React, { useState } from 'react';
import { Carousel } from 'react-bootstrap';
import { getAssetUrl } from '../../config';

const slideAlt = (image, galleryLabel, index, total) => {
    const base = galleryLabel ? `${galleryLabel}, фото ${index + 1} из ${total}` : `Фото ${index + 1} из ${total}`;
    if (image?.filename && typeof image.filename === 'string') {
        return `${base} (${image.filename})`;
    }
    return base;
};

const ImageSlider = ({ images, galleryLabel }) => {
    const [index, setIndex] = useState(0);

    const handleSelect = (selectedIndex) => {
        setIndex(selectedIndex);
    };

    if (!images || images.length === 0) {
        return (
            <div
                className="bg-light d-flex align-items-center justify-content-center slider-frame--compact text-muted"
                role="status"
            >
                Нет фотографий
            </div>
        );
    }

    const carouselLabel = galleryLabel ? `Фотографии: ${galleryLabel}` : 'Фотогалерея новости';

    return (
        <Carousel
            activeIndex={index}
            onSelect={handleSelect}
            aria-label={carouselLabel}
            indicators={images.length > 1}
            controls={images.length > 1}
        >
            {images.map((image, idx) => (
                <Carousel.Item key={image.id ?? `${image.filepath}-${idx}`}>
                    <div className="slider-frame">
                        <img
                            className="d-block"
                            src={getAssetUrl(image.filepath)}
                            alt={slideAlt(image, galleryLabel, idx, images.length)}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding="async"
                            style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                        />
                    </div>
                </Carousel.Item>
            ))}
        </Carousel>
    );
};

export default ImageSlider;
