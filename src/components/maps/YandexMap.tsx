import { useEffect, useRef, type CSSProperties } from "react";

export type YandexMapMarker = {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  description?: string;
  emoji?: string;
};

export type YandexMapLine = {
  id: string;
  points: [number, number][];
  color?: string;
  width?: number;
  dashed?: boolean;
  title?: string;
};

type YandexMapProps = {
  center: [number, number]; // [lat, lng]
  zoom?: number;
  markers?: YandexMapMarker[];
  lines?: YandexMapLine[];
  selectedPoint?: [number, number] | null;
  onMapClick?: (lat: number, lng: number) => void;
  className?: string;
  style?: CSSProperties;
  refreshKey?: number;
};

declare global {
  interface Window {
    ymaps3?: any;
    __tripzonYmaps3Promise?: Promise<any>;
  }
}

function loadYandexMaps(): Promise<any> {
  if (window.ymaps3) return Promise.resolve(window.ymaps3);
  if (window.__tripzonYmaps3Promise) return window.__tripzonYmaps3Promise;

  const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY as string | undefined;
  if (!apiKey) {
    return Promise.reject(
      new Error("Не задан VITE_YANDEX_MAPS_API_KEY. Добавьте ключ Яндекс Карт в .env.local."),
    );
  }

  window.__tripzonYmaps3Promise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-tripzon-ymaps3="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.ymaps3));
      existing.addEventListener("error", () => reject(new Error("Не удалось загрузить Яндекс Карты")));
      return;
    }

    const script = document.createElement("script");
    script.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.async = true;
    script.dataset.tripzonYmaps3 = "true";
    script.onload = () => resolve(window.ymaps3);
    script.onerror = () => reject(new Error("Не удалось загрузить Яндекс Карты"));
    document.head.appendChild(script);
  });

  return window.__tripzonYmaps3Promise;
}

function createMarkerElement(marker: YandexMapMarker, selected = false) {
  const root = document.createElement("div");
  root.className = `tripzon-yandex-marker${selected ? " is-selected" : ""}`;
  root.title = [marker.title, marker.description].filter(Boolean).join(" — ");

  const dot = document.createElement("div");
  dot.className = "tripzon-yandex-marker__dot";
  dot.textContent = marker.emoji || "●";
  root.appendChild(dot);

  if (marker.title) {
    const card = document.createElement("div");
    card.className = "tripzon-yandex-marker__card";
    const strong = document.createElement("strong");
    strong.textContent = marker.title;
    card.appendChild(strong);
    if (marker.description) {
      const span = document.createElement("span");
      span.textContent = marker.description;
      card.appendChild(span);
    }
    root.appendChild(card);
    root.addEventListener("click", (event) => {
      event.stopPropagation();
      root.classList.toggle("is-open");
    });
  }

  return root;
}

const EMPTY_MARKERS: YandexMapMarker[] = [];
const EMPTY_LINES: YandexMapLine[] = [];

export function YandexMap({
  center,
  zoom = 13,
  markers = EMPTY_MARKERS,
  lines = EMPTY_LINES,
  selectedPoint = null,
  onMapClick,
  className,
  style,
  refreshKey = 0,
}: YandexMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let destroyed = false;
    let map: any = null;

    async function init() {
      const ymaps3 = await loadYandexMaps();
      await ymaps3.ready;
      if (destroyed || !containerRef.current) return;

      const {
        YMap,
        YMapDefaultSchemeLayer,
        YMapDefaultFeaturesLayer,
        YMapMarker,
        YMapFeature,
        YMapListener,
      } = ymaps3;

      containerRef.current.innerHTML = "";

      map = new YMap(containerRef.current, {
        location: {
          center: [center[1], center[0]],
          zoom,
        },
      });

      map.addChild(new YMapDefaultSchemeLayer());
      map.addChild(new YMapDefaultFeaturesLayer());

      lines.forEach((line) => {
        if (line.points.length < 2) return;
        map.addChild(
          new YMapFeature({
            id: line.id,
            geometry: {
              type: "LineString",
              coordinates: line.points.map(([lat, lng]) => [lng, lat]),
            },
            properties: line.title ? { title: line.title } : undefined,
            style: {
              stroke: [
                {
                  color: line.color || "#0f5c4d",
                  width: line.width || 4,
                  ...(line.dashed ? { dash: [8, 8] } : {}),
                },
              ],
            },
          }),
        );
      });

      markers.forEach((marker) => {
        map.addChild(
          new YMapMarker(
            { coordinates: [marker.lng, marker.lat] },
            createMarkerElement(marker),
          ),
        );
      });

      if (selectedPoint) {
        const [lat, lng] = selectedPoint;
        map.addChild(
          new YMapMarker(
            { coordinates: [lng, lat], zIndex: 1000 },
            createMarkerElement(
              { id: "selected", lat, lng, title: "Выбранная точка", emoji: "●" },
              true,
            ),
          ),
        );
      }

      if (onMapClick) {
        map.addChild(
          new YMapListener({
            layer: "any",
            onClick: (...args: any[]) => {
              const event = args.find(
                (arg) => arg && Array.isArray(arg.coordinates) && arg.coordinates.length >= 2,
              );
              if (!event) return;
              const [lng, lat] = event.coordinates;
              if (typeof lat === "number" && typeof lng === "number") {
                onMapClick(lat, lng);
              }
            },
          }),
        );
      }
    }

    init().catch((error) => {
      if (destroyed || !containerRef.current) return;
      containerRef.current.innerHTML = "";
      const message = document.createElement("div");
      message.className = "tripzon-yandex-map__error";
      message.textContent = error instanceof Error ? error.message : "Не удалось загрузить карту";
      containerRef.current.appendChild(message);
    });

    return () => {
      destroyed = true;
      try {
        map?.destroy?.();
      } catch {
        // nothing
      }
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [center[0], center[1], zoom, markers, lines, selectedPoint?.[0], selectedPoint?.[1], onMapClick, refreshKey]);

  return <div ref={containerRef} className={`tripzon-yandex-map${className ? ` ${className}` : ""}`} style={style} />;
}
