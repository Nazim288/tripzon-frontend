import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { FiMinus, FiPlus, FiRotateCcw, FiX } from "react-icons/fi";
import type { InformationMap } from "../../api/informationMaps";

type Point = { x: number; y: number };
type Size = { width: number; height: number };
type Pose = Point & { zoom: number };
const initialPose: Pose = { x: 0, y: 0, zoom: 1 };
const zeroSize: Size = { width: 0, height: 0 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function fitMapImage(natural: Size, viewport: Size): Size {
  if (!natural.width || !natural.height || !viewport.width || !viewport.height) return zeroSize;
  const scale = Math.min(viewport.width / natural.width, viewport.height / natural.height);
  return { width: natural.width * scale, height: natural.height * scale };
}

export function clampMapPose(pose: Pose, fitted: Size, viewport: Size): Pose {
  const zoom = Math.max(1, Math.min(8, pose.zoom));
  const maxX = Math.max(0, (fitted.width * zoom - viewport.width) / 2);
  const maxY = Math.max(0, (fitted.height * zoom - viewport.height) / 2);
  return { zoom, x: Math.max(-maxX, Math.min(maxX, pose.x)), y: Math.max(-maxY, Math.min(maxY, pose.y)) };
}

export function zoomMapPose(pose: Pose, zoom: number, anchor: Point): Pose {
  const nextZoom = Math.max(1, Math.min(8, zoom));
  const ratio = nextZoom / pose.zoom;
  return { zoom: nextZoom, x: anchor.x - (anchor.x - pose.x) * ratio, y: anchor.y - (anchor.y - pose.y) * ratio };
}

export function MapImageViewer({ map, onClose }: { map: InformationMap; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const [pose, setPose] = useState(initialPose);
  const [natural, setNatural] = useState(zeroSize);
  const [size, setSize] = useState(zeroSize);
  const [failed, setFailed] = useState(false);
  const fitted = fitMapImage(natural, size);
  const bounded = clampMapPose(pose, fitted, size);
  const geometry = useRef({ fitted, size });
  geometry.current = { fitted, size };

  useEffect(() => {
    const element = dialog.current;
    const frame = viewport.current;
    if (!element || !frame) return;
    if (!element.open) element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const measure = () => setSize({ width: frame.clientWidth, height: frame.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => {
      observer.disconnect();
      document.body.style.overflow = previousOverflow;
      if (element.open) element.close();
    };
  }, []);

  useEffect(() => {
    const frame = viewport.current;
    if (!frame) return;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const bounds = frame!.getBoundingClientRect();
      const anchor = { x: event.clientX - bounds.left - bounds.width / 2, y: event.clientY - bounds.top - bounds.height / 2 };
      setPose(previous => clampMapPose(zoomMapPose(previous, previous.zoom * Math.exp(-event.deltaY * .002), anchor), geometry.current.fitted, geometry.current.size));
    }
    frame.addEventListener("wheel", wheel, { passive: false });
    return () => frame.removeEventListener("wheel", wheel);
  }, []);

  function update(action: (previous: Pose) => Pose) {
    setPose(previous => clampMapPose(action(clampMapPose(previous, fitted, size)), fitted, size));
  }

  function changeZoom(multiplier: number) {
    update(previous => zoomMapPose(previous, previous.zoom * multiplier, { x: 0, y: 0 }));
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const old = pointers.current.get(event.pointerId);
    if (!old) return;
    const before = Array.from(pointers.current.values());
    const next = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, next);
    const after = Array.from(pointers.current.values());
    if (before.length === 1) {
      update(previous => ({ ...previous, x: previous.x + next.x - old.x, y: previous.y + next.y - old.y }));
    } else if (before.length === 2) {
      const first = midpoint(before[0], before[1]);
      const second = midpoint(after[0], after[1]);
      const ratio = distance(after[0], after[1]) / Math.max(1, distance(before[0], before[1]));
      const rect = event.currentTarget.getBoundingClientRect();
      const anchor = { x: first.x - rect.left - rect.width / 2, y: first.y - rect.top - rect.height / 2 };
      update(previous => {
        const zoomed = zoomMapPose(previous, previous.zoom * ratio, anchor);
        return { ...zoomed, x: zoomed.x + second.x - first.x, y: zoomed.y + second.y - first.y };
      });
    }
  }

  function stop(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    const offsets: Record<string, Point> = { ArrowLeft: { x: 60, y: 0 }, ArrowRight: { x: -60, y: 0 }, ArrowUp: { x: 0, y: 60 }, ArrowDown: { x: 0, y: -60 } };
    if (event.key === "+" || event.key === "=") { event.preventDefault(); changeZoom(1.35); }
    else if (event.key === "-") { event.preventDefault(); changeZoom(1 / 1.35); }
    else if (event.key === "0") { event.preventDefault(); setPose(initialPose); }
    else if (offsets[event.key]) { event.preventDefault(); const offset = offsets[event.key]; update(previous => ({ ...previous, x: previous.x + offset.x, y: previous.y + offset.y })); }
  }

  return <dialog className="tz-map-viewer" ref={dialog} aria-label={map.title} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="tz-map-viewer-head">
      <h2>{map.title}</h2><button className="btn tz-map-icon" type="button" onClick={onClose} aria-label="Закрыть карту"><FiX/></button>
    </header>
    <div className="tz-image-map-viewport" ref={viewport} tabIndex={0} aria-label="Карта: перетаскивайте для перемещения, используйте плюс и минус для масштаба"
      onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onKeyDown={key}>
      {failed ? <p role="alert">Не удалось загрузить изображение карты.</p> : <>
        {!natural.width && <p className="tz-map-loading">Загрузка карты…</p>}
        <img src={map.imageUrl || undefined} alt={map.title} draggable={false} onLoad={event => setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} onError={() => setFailed(true)}
          style={{ width: fitted.width * bounded.zoom, height: fitted.height * bounded.zoom, left: size.width / 2 + bounded.x, top: size.height / 2 + bounded.y, visibility: natural.width ? "visible" : "hidden" }}/>
      </>}
    </div>
    <footer className="tz-map-viewer-controls">
      <button className="btn tz-map-icon" type="button" disabled={failed || bounded.zoom <= 1} aria-label="Уменьшить" onClick={() => changeZoom(1 / 1.35)}><FiMinus/></button>
      <span>{Math.round(bounded.zoom * 100)}%</span>
      <button className="btn tz-map-icon" type="button" disabled={failed || bounded.zoom >= 8} aria-label="Увеличить" onClick={() => changeZoom(1.35)}><FiPlus/></button>
      <button className="btn tz-map-icon" type="button" onClick={() => setPose(initialPose)} aria-label="Сбросить масштаб"><FiRotateCcw/></button>
      <small>Два пальца — масштаб. Перетаскивание — перемещение.</small>
    </footer>
  </dialog>;
}
