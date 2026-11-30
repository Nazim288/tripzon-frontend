import "./AccommodationPhotoViewer.css";
import type { EntityImageDto } from "../../../api/publicImageApi";

type Props = {
  images: EntityImageDto[];
  currentIndex: number;
  title: string;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
};

export function AccommodationPhotoViewer({
  images,
  currentIndex,
  title,
  onClose,
  onChangeIndex,
}: Props) {
  const current = images[currentIndex];

  if (!current) return null;

  function prev() {
    onChangeIndex(currentIndex === 0 ? images.length - 1 : currentIndex - 1);
  }

  function next() {
    onChangeIndex(currentIndex === images.length - 1 ? 0 : currentIndex + 1);
  }

  return (
    <div className="photo-viewer">
      <button className="photo-viewer__close" type="button" onClick={onClose}>
        Закрыть
      </button>

      <button
        className="photo-viewer__nav photo-viewer__nav--left"
        type="button"
        onClick={prev}
      >
        ‹
      </button>

      <img
        className="photo-viewer__image"
        src={current.imageUrl}
        alt={current.altText || title}
      />

      <button
        className="photo-viewer__nav photo-viewer__nav--right"
        type="button"
        onClick={next}
      >
        ›
      </button>

      <div className="photo-viewer__counter">
        {currentIndex + 1} / {images.length}
      </div>
    </div>
  );
}
