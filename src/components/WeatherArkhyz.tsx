import { fetchWithTimeout } from "../api/client";
import { useResort } from "../api/resort";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type WeatherState = {
  tempC: number | null;
  code: number | null;
  windMs: number | null;
  isLoading: boolean;
  error: string | null;
};

function codeToText(code: number | null) {
  if (code == null) return "—";
  if (code === 0) return "Ясно";
  if ([1, 2, 3].includes(code)) return "Облачно";
  if ([45, 48].includes(code)) return "Туман";
  if ([51, 53, 55, 56, 57].includes(code)) return "Морось";
  if ([61, 63, 65, 66, 67].includes(code)) return "Дождь";
  if ([71, 73, 75, 77].includes(code)) return "Снег";
  if ([80, 81, 82].includes(code)) return "Ливни";
  if ([85, 86].includes(code)) return "Снегопад";
  if ([95, 96, 99].includes(code)) return "Гроза";
  return "Погода";
}

export function WeatherArkhyz({
  hideLink = false,
  compact = false,
}: {
  hideLink?: boolean;
  compact?: boolean;
}) {
  const { resort } = useResort();
  const [st, setSt] = useState<WeatherState>({
    tempC: null,
    code: null,
    windMs: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setSt((s) => ({ ...s, isLoading: true, error: null }));

        const lat = resort.latitude;
        const lon = resort.longitude;

        const url =
          `https://api.open-meteo.com/v1/forecast` +
          `?latitude=${lat}&longitude=${lon}` +
          `&current=temperature_2m,weather_code,wind_speed_10m` +
          `&wind_speed_unit=ms&timezone=Europe/Moscow`;

        const res = await fetchWithTimeout(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();

        if (!cancelled) {
          setSt({
            tempC:
              typeof data?.current?.temperature_2m === "number"
                ? data.current.temperature_2m
                : null,
            code:
              typeof data?.current?.weather_code === "number"
                ? data.current.weather_code
                : null,
            windMs:
              typeof data?.current?.wind_speed_10m === "number"
                ? data.current.wind_speed_10m
                : null,
            isLoading: false,
            error: null,
          });
        }
      } catch (e: any) {
        if (!cancelled) {
          setSt((s) => ({
            ...s,
            isLoading: false,
            error: e?.message ?? "Ошибка загрузки погоды",
          }));
        }
      }
    }

    load();
    const t = setInterval(load, 10 * 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [resort.latitude, resort.longitude]);

  const temp =
    st.tempC == null || st.isLoading || st.error
      ? "—°"
      : `${Math.round(st.tempC)}°`;
  const text = st.isLoading
    ? "Загрузка"
    : st.error
    ? "Погода"
    : codeToText(st.code);

  if (compact) {
    return (
      <Link to="/weather" className="nav-weather" title={`Погода · ${resort.name}`}>
        <span className="nav-weather__icon">🌤</span>
        <span className="nav-weather__temp">{temp}</span>
        <span className="nav-weather__text">{text}</span>
      </Link>
    );
  }

  return (
    <div className="weather-card-content">
      <div>
        <div className="weather-title">🌤 Погода · {resort.name}</div>
        <div className="help weather-desc">
          {st.isLoading
            ? "Загрузка…"
            : st.error
            ? "Ошибка загрузки погоды"
            : `${codeToText(st.code)} • ветер ${
                st.windMs != null ? `${Math.round(st.windMs)} м/с` : "—"
              }`}
        </div>
      </div>

      <div className="weather-temp-block">
        <div className="weather-temp">{temp}C</div>

        {!hideLink && (
          <Link to="/weather" className="btn weather-more-link">
            Подробнее →
          </Link>
        )}
      </div>
    </div>
  );
}
