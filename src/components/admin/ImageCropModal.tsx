import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import "./ImageCropModal.css";
import { getCroppedImageFile } from "./cropImage";

type Props = {
  imageUrl: string;
  fileName: string;
  aspect?: number;
  recommendedSize?: string;
  onCancel: () => void;
  onCropDone: (file: File) => void;
};

export function ImageCropModal({
  imageUrl,
  fileName,
  aspect = 16 / 9,
  recommendedSize = "1920×1080",
  onCancel,
  onCropDone,
}: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!croppedAreaPixels) {
      return;
    }

    setSaving(true);

    try {
      const file = await getCroppedImageFile(
        imageUrl,
        croppedAreaPixels,
        fileName,
      );

      onCropDone(file);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="crop-modal-backdrop">
      <div className="crop-modal">
        <div className="crop-modal__header">
          <div>
            <h3>Обрезка фото</h3>
            <p>
              Выберите область для красивого отображения. Рекомендуемый размер:{" "}
              {recommendedSize}.
            </p>
          </div>

          <button type="button" className="btn" onClick={onCancel}>
            Закрыть
          </button>
        </div>

        <div className="crop-modal__area">
          <Cropper
            image={imageUrl}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_: Area, croppedPixels: Area) => {
              setCroppedAreaPixels(croppedPixels);
            }}
          />
        </div>

        <div className="crop-modal__controls">
          <label>
            Масштаб
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>

          <div className="crop-modal__actions">
            <button type="button" className="btn" onClick={onCancel}>
              Отмена
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={saving || !croppedAreaPixels}
              onClick={handleSave}
            >
              {saving ? "Подготовка..." : "Сохранить обрезку"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
