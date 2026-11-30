import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  adminImageApi,
  type EntityImageDto,
  type ImageEntityType,
} from "../../api/adminImageApi";
import { ImageCropModal } from "./ImageCropModal";
import "./AdminImage.css";

export type PendingUploadImage = {
  file: File;
  altText: string;
  mainImage: boolean;
};

type Props = {
  entityType: ImageEntityType;
  entityId?: number | string;
  aspect?: number;
  recommendedSize?: string;
  onPendingImagesChange?: (images: PendingUploadImage[]) => void;
};

type PendingImage = {
  id: string;
  originalFile: File;
  croppedFile?: File;
  previewUrl: string;
  croppedPreviewUrl?: string;
};

function imageSrc(url: string) {
  if (url.startsWith("http")) return url;
  return url;
}

export function AdminImageManager({
  entityType,
  entityId,
  aspect = 16 / 9,
  recommendedSize = "1920×1080",
  onPendingImagesChange,
}: Props) {
  const [images, setImages] = useState<EntityImageDto[]>([]);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [activeCropImage, setActiveCropImage] = useState<PendingImage | null>(
    null,
  );

  const [altText, setAltText] = useState("");
  const [mainImage, setMainImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const hasPendingImages = pendingImages.length > 0;

  const uploadHint = useMemo(
    () =>
      `Рекомендуемый размер: ${recommendedSize}. Перед загрузкой можно выбрать область обрезки.`,
    [recommendedSize],
  );

  async function loadImages() {
    if (entityId === undefined || entityId === null) {
      setImages([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await adminImageApi.getImages(entityType, entityId);
      setImages(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить фото");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadImages();
  }, [entityType, entityId]);

  useEffect(() => {
    if (!onPendingImagesChange) return;

    onPendingImagesChange(
      pendingImages.map((image, index) => ({
        file: image.croppedFile ?? image.originalFile,
        altText,
        mainImage: mainImage && index === 0,
      })),
    );
  }, [pendingImages, altText, mainImage, onPendingImagesChange]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    const nextImages = files.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      originalFile: file,
      previewUrl: URL.createObjectURL(file),
    }));

    setPendingImages((prev) => [...prev, ...nextImages]);

    event.target.value = "";
  }

  function removePendingImage(id: string) {
    setPendingImages((prev) => {
      const image = prev.find((item) => item.id === id);

      if (image) {
        URL.revokeObjectURL(image.previewUrl);
        if (image.croppedPreviewUrl)
          URL.revokeObjectURL(image.croppedPreviewUrl);
      }

      return prev.filter((item) => item.id !== id);
    });
  }

  function handleCropDone(file: File) {
    if (!activeCropImage) return;

    const croppedPreviewUrl = URL.createObjectURL(file);

    setPendingImages((prev) =>
      prev.map((image) => {
        if (image.id !== activeCropImage.id) return image;

        if (image.croppedPreviewUrl) {
          URL.revokeObjectURL(image.croppedPreviewUrl);
        }

        return {
          ...image,
          croppedFile: file,
          croppedPreviewUrl,
        };
      }),
    );

    setActiveCropImage(null);
  }

  async function handleUpload() {
    if (entityId === undefined || entityId === null) {
      setError("Сначала сохраните объект");
      return;
    }

    if (pendingImages.length === 0) {
      setError("Выберите хотя бы одно фото");
      return;
    }

    setUploading(true);
    setError("");

    try {
      for (let i = 0; i < pendingImages.length; i += 1) {
        const image = pendingImages[i];
        const fileToUpload = image.croppedFile ?? image.originalFile;

        await adminImageApi.uploadImage({
          entityType,
          entityId,
          file: fileToUpload,
          altText,
          mainImage: mainImage && i === 0,
        });
      }

      pendingImages.forEach((image) => {
        URL.revokeObjectURL(image.previewUrl);
        if (image.croppedPreviewUrl)
          URL.revokeObjectURL(image.croppedPreviewUrl);
      });

      setPendingImages([]);
      setAltText("");
      setMainImage(false);

      await loadImages();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить фото");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id?: number) {
    if (!id) return;

    const confirmed = window.confirm("Удалить это фото?");
    if (!confirmed) return;

    try {
      await adminImageApi.deleteImage(id);
      await loadImages();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось удалить фото");
    }
  }

  async function handleSetMain(image: EntityImageDto) {
    if (!image.id) return;

    try {
      await adminImageApi.changeMainImage(image.id);
      await loadImages();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Не удалось сделать фото главным",
      );
    }
  }

  return (
    <section className="admin-section">
      <h3>Фотографии</h3>

      <div className="admin-image-upload">
        <p className="help">{uploadHint}</p>

        <div className="admin-image-upload__fields">
          <input
            className="input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
          />

          <input
            className="input"
            type="text"
            placeholder="Alt текст / описание фото"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
          />

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={mainImage}
              onChange={(e) => setMainImage(e.target.checked)}
            />
            Сделать первое загруженное фото главным
          </label>
        </div>

        {hasPendingImages ? (
          <div className="admin-image-pending-grid">
            {pendingImages.map((image) => (
              <div className="admin-image-pending-card" key={image.id}>
                <div className="admin-image-pending-card__preview">
                  <img
                    src={image.croppedPreviewUrl ?? image.previewUrl}
                    alt={image.originalFile.name}
                  />
                </div>

                <div className="admin-image-pending-card__body">
                  <div className="help">{image.originalFile.name}</div>

                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setActiveCropImage(image)}
                    >
                      Обрезать
                    </button>

                    <button
                      type="button"
                      className="btn"
                      onClick={() => removePendingImage(image.id)}
                    >
                      Убрать
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {entityId === undefined || entityId === null ? (
          <div className="admin-image-draft-note">
            Выберите и при необходимости обрежьте фотографии сейчас. После нажатия «Сохранить» жильё будет создано, и выбранные фото загрузятся автоматически.
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={uploading}
            onClick={handleUpload}
          >
            {uploading ? "Загрузка..." : "Загрузить фото"}
          </button>
        )}
      </div>

      {error ? <div className="error admin-state">{error}</div> : null}

      {entityId === undefined || entityId === null ? null : loading ? (
        <div className="help">Загрузка фотографий...</div>
      ) : images.length === 0 ? (
        <div className="help">Фотографии пока не добавлены.</div>
      ) : (
        <div className="admin-image-grid">
          {images.map((image) => (
            <div className="admin-image-card" key={image.id}>
              <div className="admin-image-card__preview">
                <img src={imageSrc(image.imageUrl)} alt={image.altText || ""} />
                {image.mainImage ? (
                  <span className="admin-image-card__badge">Главное</span>
                ) : null}
              </div>

              <div className="admin-image-card__body">
                <div className="help">
                  ID: {image.id} · порядок: {image.sortOrder ?? 0}
                </div>

                {image.altText ? (
                  <div className="help">{image.altText}</div>
                ) : null}

                <div className="admin-row-actions">
                  {!image.mainImage ? (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => void handleSetMain(image)}
                    >
                      Сделать главным
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="btn"
                    onClick={() => void handleDelete(image.id)}
                  >
                    Удалить
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeCropImage ? (
        <ImageCropModal
          imageUrl={activeCropImage.previewUrl}
          fileName={activeCropImage.originalFile.name}
          aspect={aspect}
          recommendedSize={recommendedSize}
          onCancel={() => setActiveCropImage(null)}
          onCropDone={handleCropDone}
        />
      ) : null}
    </section>
  );
}
