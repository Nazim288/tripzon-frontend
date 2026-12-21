import { useRef } from "react";
import { FiX, FiZoomIn } from "react-icons/fi";
import "./PhotoPreview.css";

export function PhotoPreview({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
    const dialog = useRef<HTMLDialogElement>(null);

    return <>
        <button type="button" className={`tz-photo-trigger ${className}`} aria-label={`Увеличить: ${alt}`} onClick={() => dialog.current?.showModal()}>
            <img src={src} alt={alt}/>
            <span className="tz-photo-zoom" aria-hidden="true"><FiZoomIn/></span>
        </button>
        <dialog ref={dialog} className="tz-photo-dialog" aria-label={alt} onClick={event => {
            if (event.target === event.currentTarget) dialog.current?.close();
        }}>
            <button type="button" className="tz-photo-close" aria-label="Закрыть фото" onClick={() => dialog.current?.close()}><FiX/></button>
            <img src={src} alt={alt}/>
        </dialog>
    </>;
}
