import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAppStore } from "../lib/state/CharacterStore";
import { useAppLang } from "../lib/shellStrings";
import { GALLERY_STRINGS } from "../lib/extraStrings";
import "../styles/browse-design.css";

export default function Gallery() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const lang = useAppLang();
    const t = GALLERY_STRINGS[lang];
    const images = useAppStore((s) => s.images);
    const removeImage = useAppStore((s) => s.removeImage);
    const [previewImageId, setPreviewImageId] = useState<string | null>(null);
    const [favorites, setFavorites] = useState<Set<string>>(new Set());

    const previewImage = images.find((img) => img.id === previewImageId);
    const previewUri = previewImage?.candidates.find((c) => c.id === previewImage?.selectedCandidateId)?.uri || previewImage?.candidates[0]?.uri || "";

    useEffect(() => {
        const imageId = searchParams.get("image");
        if (imageId) {
            setPreviewImageId(imageId);
        }
    }, [searchParams]);

    const handleDelete = (imageId: string) => {
        removeImage(imageId);
        setPreviewImageId(null);
    };

    const handleFavorite = (imageId: string) => {
        setFavorites((prev) => {
            const next = new Set(prev);
            if (next.has(imageId)) {
                next.delete(imageId);
            } else {
                next.add(imageId);
            }
            return next;
        });
    };

    return (
        <div className="discover-page gallery-page" dir={lang === "ar" ? "rtl" : "ltr"}>
            <section className="discover-hero">
                <div className="discover-header">
                    <h1 className="discover-title">{t.title}</h1>
                    <p className="discover-subtitle">{t.sub}</p>
                </div>
                <div className="gallery-meta">
                    <span>{t.count(images.length)}</span>
                    <button className="gallery-back" onClick={() => navigate("/home")}>
                        {t.back}
                    </button>
                </div>
            </section>

            {images.length === 0 ? (
                <div className="gallery-empty">
                    <div className="gallery-empty-icon" aria-hidden="true"><span className="material-symbols-outlined">photo_library</span></div>
                    <h2>{t.emptyTitle}</h2>
                    <p>{t.emptyBody}</p>
                    <button className="primary" onClick={() => navigate("/characters")}>
                        {t.emptyAction}
                    </button>
                </div>
            ) : (
                <div className="gallery-grid">
                    {images.map((img) => (
                        <div key={img.id} className="gallery-card" onClick={() => setPreviewImageId(img.id)}>
                            <img src={img.candidates[0]?.uri || ""} alt={img.prompt} />
                            <div className="gallery-overlay">
                                <p dir="auto">{img.prompt}</p>
                                <div className="gallery-actions">
                                    <button
                                        className="favorite-btn"
                                        aria-label={favorites.has(img.id) ? t.unfavorite : t.favorite}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleFavorite(img.id);
                                        }}
                                    >
                                        {favorites.has(img.id) ? "★" : "☆"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {previewImageId && (
                <div className="modal-overlay" onClick={() => setPreviewImageId(null)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <button className="close-btn" aria-label={t.close} onClick={() => setPreviewImageId(null)}>
                            ×
                        </button>
                        <img src={previewUri} alt={t.title} />
                        <div className="modal-actions">
                            <button className="primary" onClick={() => handleFavorite(previewImageId)}>
                                {favorites.has(previewImageId) ? t.unfavorite : t.favorite}
                            </button>
                            <button className="danger" onClick={() => handleDelete(previewImageId)}>
                                {t.delete}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
