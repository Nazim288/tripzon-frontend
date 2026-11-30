import { useMemo, useState } from "react";
import { YandexMap } from "../components/maps/YandexMap";

type Poi = {
  id: string;
  name: string;
  type: "building" | "sight";
  desc?: string;
  lat: number;
  lng: number;
};

type TrackDifficulty = "green" | "blue" | "red" | "black";

type Track = {
  id: string;
  name: string;
  difficulty: TrackDifficulty;
  desc?: string;
  points: [number, number][];
};

type Lift = {
  id: string;
  name: string;
  desc?: string;
  points: [number, number][];
};

function difficultyLabel(d: TrackDifficulty) {
  if (d === "green") return "🟢 Лёгкая";
  if (d === "blue") return "🔵 Средняя";
  if (d === "red") return "🔴 Сложная";
  return "⚫ Эксперт";
}

// Цвет линий — можно поменять под твой стиль
function difficultyColor(d: TrackDifficulty) {
  if (d === "green") return "#22c55e";
  if (d === "blue") return "#3b82f6";
  if (d === "red") return "#ef4444";
  return "#111827";
}

export function MapPage() {
  // ⚠️ Координаты пока примерные. Заменишь на реальные точки Архыза.
  const center: [number, number] = [43.56, 41.28];

  // Данные карты
  const pois: Poi[] = [
    {
      id: "b1",
      name: "Кассы / Инфоцентр",
      type: "building",
      desc: "Главная точка сервиса (пример)",
      lat: 43.561,
      lng: 41.284,
    },
    {
      id: "b2",
      name: "Прокат оборудования",
      type: "building",
      desc: "Лыжи/сноуборд/защита (пример)",
      lat: 43.559,
      lng: 41.281,
    },
    {
      id: "s1",
      name: "Смотровая точка",
      type: "sight",
      desc: "Красивый вид на долину (пример)",
      lat: 43.566,
      lng: 41.275,
    },
  ];

  const tracks: Track[] = [
    {
      id: "t1",
      name: "Учебная трасса (пример)",
      difficulty: "green",
      desc: "Подходит новичкам",
      points: [
        [43.568, 41.275],
        [43.565, 41.278],
        [43.561, 41.282],
      ],
    },
    {
      id: "t2",
      name: "Синяя трасса (пример)",
      difficulty: "blue",
      desc: "Средняя сложность",
      points: [
        [43.572, 41.285],
        [43.568, 41.283],
        [43.564, 41.281],
      ],
    },
    {
      id: "t3",
      name: "Красная трасса (пример)",
      difficulty: "red",
      desc: "Для уверенных райдеров",
      points: [
        [43.575, 41.29],
        [43.571, 41.288],
        [43.566, 41.286],
      ],
    },
  ];

  const lifts: Lift[] = [
    {
      id: "l1",
      name: "Подъёмник (пример)",
      desc: "Линия подъёмника",
      points: [
        [43.5605, 41.283],
        [43.568, 41.287],
      ],
    },
  ];

  // Переключатели слоёв
  const [showTracks, setShowTracks] = useState(true);
  const [showLifts, setShowLifts] = useState(true);
  const [showBuildings, setShowBuildings] = useState(true);
  const [showSights, setShowSights] = useState(true);

  // Фильтр по сложности
  const [diff, setDiff] = useState<TrackDifficulty | "all">("all");

  // Fullscreen
  const [isFull, setIsFull] = useState(false);
  const [ping, setPing] = useState(0);

  const filteredTracks = useMemo(() => {
    if (diff === "all") return tracks;
    return tracks.filter((t) => t.difficulty === diff);
  }, [diff, tracks]);

  const buildings = useMemo(
    () => pois.filter((p) => p.type === "building"),
    [pois]
  );
  const sights = useMemo(() => pois.filter((p) => p.type === "sight"), [pois]);

  function toggleFullscreen() {
    const el = document.getElementById("arkhyz-map-shell");
    if (!el) return;

    const doc: any = document;

    if (!doc.fullscreenElement) {
      el.requestFullscreen?.();
      setIsFull(true);
      setTimeout(() => setPing((p) => p + 1), 200);
    } else {
      doc.exitFullscreen?.();
      setIsFull(false);
      setTimeout(() => setPing((p) => p + 1), 200);
    }
  }

  return (
    <div className="container" style={{ paddingTop: 16 }}>
      <div className="card" id="arkhyz-map-shell">
        <div
          style={{
            display: "flex",
            alignItems: "start",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 26 }}>Карта Архыза</h1>
            <p className="help" style={{ marginTop: 6 }}>
              Трассы, подъёмники, здания и достопримечательности.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => setPing((p) => p + 1)}>
              Обновить отрисовку
            </button>
            <button className="btn btn-primary" onClick={toggleFullscreen}>
              {isFull ? "Свернуть" : "На весь экран"}
            </button>
          </div>
        </div>

        {/* Панель управления */}
        <div
          style={{
            marginTop: 12,
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <label className="btn" style={{ gap: 8 }}>
            <input
              type="checkbox"
              checked={showTracks}
              onChange={(e) => setShowTracks(e.target.checked)}
            />
            Трассы
          </label>

          <label className="btn" style={{ gap: 8 }}>
            <input
              type="checkbox"
              checked={showLifts}
              onChange={(e) => setShowLifts(e.target.checked)}
            />
            Подъёмники
          </label>

          <label className="btn" style={{ gap: 8 }}>
            <input
              type="checkbox"
              checked={showBuildings}
              onChange={(e) => setShowBuildings(e.target.checked)}
            />
            Здания
          </label>

          <label className="btn" style={{ gap: 8 }}>
            <input
              type="checkbox"
              checked={showSights}
              onChange={(e) => setShowSights(e.target.checked)}
            />
            Достопримеч.
          </label>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="help">Сложность:</span>
            <select
              className="select"
              style={{ width: 220 }}
              value={diff}
              onChange={(e) => setDiff(e.target.value as any)}
            >
              <option value="all">Все</option>
              <option value="green">🟢 Лёгкие</option>
              <option value="blue">🔵 Средние</option>
              <option value="red">🔴 Сложные</option>
              <option value="black">⚫ Эксперт</option>
            </select>
          </div>
        </div>

        {/* Карта */}
        <div style={{ marginTop: 12 }}>
          <div
            style={{
              height: isFull ? "78vh" : 520,
              width: "100%",
              borderRadius: 16,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.14)",
            }}
          >
            <YandexMap
              center={center}
              zoom={13}
              refreshKey={ping}
              markers={[
                ...(showBuildings ? buildings : []),
                ...(showSights ? sights : []),
              ].map((p) => ({
                id: p.id,
                lat: p.lat,
                lng: p.lng,
                title: p.name,
                description: p.desc,
                emoji: p.type === "building" ? "🏢" : "⭐",
              }))}
              lines={[
                ...(showLifts
                  ? lifts.map((l) => ({
                      id: l.id,
                      points: l.points,
                      color: "#eab308",
                      width: 4,
                      dashed: true,
                      title: l.name,
                    }))
                  : []),
                ...(showTracks
                  ? filteredTracks.map((t) => ({
                      id: t.id,
                      points: t.points,
                      color: difficultyColor(t.difficulty),
                      width: 5,
                      title: `${t.name} — ${difficultyLabel(t.difficulty)}`,
                    }))
                  : []),
              ]}
              style={{ height: "100%", width: "100%" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
