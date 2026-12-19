import { useEffect, useRef } from "react";
import { FiX } from "react-icons/fi";
import type { InformationMap } from "../../api/informationMaps";

export function MapHtmlViewer({ map, onClose }: { map: InformationMap; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (element.open) element.close();
    };
  }, []);

  return <dialog className="tz-map-viewer" ref={dialog} aria-label={map.title} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="tz-map-viewer-head">
      <h2>{map.title}</h2><button className="btn tz-map-icon" type="button" onClick={onClose} aria-label="Закрыть карту"><FiX/></button>
    </header>
    {map.contentUrl && <iframe className="tz-html-map-frame" title={map.title} src={map.contentUrl} sandbox="allow-scripts" referrerPolicy="no-referrer"/>}
  </dialog>;
}
