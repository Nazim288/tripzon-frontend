/**
 * HomePage.tsx
 *
 * Файл содержит:
 * 1) PromoBanner — верхний “рекламный” слайдер (автопрокрутка + свайп + кнопки/точки + fade)
 * 2) HomePage — основная страница (hero, популярное, доверие, карта, FAQ и т.д.)
 * 3) Небольшие UI-компоненты (карточки, шаги, отзывы, FAQ)
 * 4) ArkhyzMapPreview — превью карты Leaflet
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

import { YandexMap } from "../components/maps/YandexMap";

/* ============================
   📌 Изображения для PROMO слайдов
   (хранятся в src/images — поэтому импортируем)
   ============================ */
import promo1 from "../images/Getty-c.jpg";
import promo2 from "../images/promo2tour.jpg";
import promo3 from "../images/promo.jpg";

/* ============================
   🧩 Типы данных
   ============================ */
type PromoSlide = {
  tag?: string;
  title: string;
  text?: string;
  imageUrl: string; // импортированная картинка (string-url от bundler)
  ctaTo: string; // основной CTA route
  ctaText: string; // текст основной кнопки
  secondaryTo?: string; // вторичная кнопка (опционально)
  secondaryText?: string;
};

type Poi = {
  name: string;
  type: "building" | "sight";
  desc?: string;
  lat: number;
  lng: number;
};

type Track = {
  name: string;
  desc?: string;
  points: [number, number][];
};

/* ============================
   🧠 Хук: безопасный setInterval
   - хранит актуальный callback в ref
   - позволяет отключать интервал (delay=null)
   ============================ */
function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);

  // Обновляем ссылку на callback при каждом рендере
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // Запускаем/останавливаем интервал
  useEffect(() => {
    if (delay === null) return;
    const id = window.setInterval(() => savedCallback.current(), delay);
    return () => window.clearInterval(id);
  }, [delay]);
}

/* ============================
   🎞 PromoBanner — слайдер-промо сверху страницы
   Возможности:
   - авто-смена (каждые 5 секунд)
   - пауза при наведении мыши
   - свайп влево/вправо (pointer events)
   - кнопки ← → + точки
   - fade-эффект при смене фона
   ============================ */
export function PromoBanner() {
  /* --- 1) Данные слайдов (в useMemo, чтобы не пересоздавались каждый рендер) --- */
  const slides: PromoSlide[] = useMemo(
    () => [
      {
        tag: "Каталог",
        title: "Отдых в Архызе",
        text: "Жильё, активности, маршруты, кухня и полезная информация для поездки в горы.",
        imageUrl: promo1,
        ctaTo: "/services",
        ctaText: "Открыть каталог",
        secondaryTo: "Маршрут",
        secondaryText: "Удобное планирование",
      },
      {
        tag: "Жильё",
        title: "Жильё в Архызе",
        text: "Отели, гостевые дома, домики, комнаты и апартаменты рядом с курортом.",
        imageUrl: promo2,
        ctaTo: "/services/accommodation",
        ctaText: "Смотреть жильё",
        secondaryTo: "/services",
        secondaryText: "Все разделы",
      },
      {
        tag: "Карта",
        title: "Ориентируйтесь по курорту",
        text: "Смотрите места, маршруты и ориентиры перед поездкой.",
        imageUrl: promo3,
        ctaTo: "/map",
        ctaText: "Открыть карту",
        secondaryTo: "/services",
        secondaryText: "Каталог",
      },
    ],
    []
  );

  /* --- 2) Состояние слайдера --- */
  const [idx, setIdx] = useState(0); // текущий слайд
  const [prevIdx, setPrevIdx] = useState(0); // предыдущий (нужен для fade)
  const [paused, setPaused] = useState(false); // пауза авто-смены (hover)
  const [isAnimating, setIsAnimating] = useState(false); // идёт fade-анимация (блокируем спам)
  const fadeTimerRef = useRef<number | null>(null); // таймер снятия isAnimating (защита от гонок)

  /* --- 3) Свайп/drag --- */
  const startX = useRef<number | null>(null);
  const deltaX = useRef(0);

  /* --- 4) Навигация: переход на конкретный слайд --- */
  const goTo = (nextIdx: number) => {
    if (nextIdx === idx) return;

    // Если идет анимация — всё равно позволим перейти,
    // но гарантированно очистим предыдущий таймер, чтобы не было "путаницы".
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }

    setIsAnimating(true);
    setPrevIdx(idx);
    setIdx(nextIdx);

    // Снимаем флаг анимации после времени transition (важно: совпадает с CSS)
    fadeTimerRef.current = window.setTimeout(() => {
      setIsAnimating(false);
      fadeTimerRef.current = null;
    }, 260);
  };

  const next = () => goTo((idx + 1) % slides.length);
  const prev = () => goTo((idx - 1 + slides.length) % slides.length);

  /* --- 5) Авто-смена каждые 5 секунд (если не на паузе) --- */
  useInterval(() => next(), paused ? null : 3000);

  /* --- 6) Cleanup: если компонент размонтируется — чистим таймер --- */
  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  /* --- 7) Pointer events: свайп --- */
  const onPointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (startX.current !== null) {
      deltaX.current = e.clientX - startX.current;
    }
  };

  const onPointerUp = () => {
    if (startX.current === null) return;

    // порог, чтобы случайные движения не листали
    if (deltaX.current > 60) prev();
    if (deltaX.current < -60) next();

    startX.current = null;
    deltaX.current = 0;
  };

  /* --- 8) Текущий слайд для текста/кнопок --- */
  const s = slides[idx];

  return (
    <section
      className="promo"
      // свайп
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      // пауза автосмены
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Рекламный баннер"
    >
      {/* ===== Фон (две "прослойки" для fade) =====
          Нижний слой — prevIdx
          Верхний слой — idx (с opacity transition)
      */}
      <div className="promo__bg-wrap" aria-hidden="true">
        <div
          className="promo__bg"
          style={{ backgroundImage: `url("${slides[prevIdx].imageUrl}")` }}
        />
        <div
          className={
            "promo__bg promo__bg--top" + (isAnimating ? " is-fading" : "")
          }
          style={{ backgroundImage: `url("${slides[idx].imageUrl}")` }}
        />
      </div>

      {/* Затемнение (прозрачность регулируется в CSS .promo__overlay) */}
      <div className="promo__overlay" />

      {/* Контент баннера */}
      <div className="promo__content">
        {s.tag ? <div className="promo__tag">{s.tag}</div> : null}
        <h2 className="promo__title">{s.title}</h2>
        {s.text ? <p className="promo__text">{s.text}</p> : null}

        {/* CTA кнопки */}
        <div className="promo__actions">
          <Link to={s.ctaTo} className="btn btn-primary">
            {s.ctaText}
          </Link>

          {s.secondaryTo && s.secondaryText ? (
            <Link to={s.secondaryTo} className="btn">
              {s.secondaryText}
            </Link>
          ) : null}
        </div>

        {/* Управление: ← → и точки */}
        <div className="promo__controls">
          <button
            className="promo__nav"
            onClick={prev}
            type="button"
            aria-label="Предыдущий слайд"
          >
            ←
          </button>

          <div className="promo__dots" role="tablist" aria-label="Слайды">
            {slides.map((_, i) => (
              <button
                key={i}
                className={"promo__dot" + (i === idx ? " is-active" : "")}
                onClick={() => goTo(i)}
                type="button"
                aria-label={`Слайд ${i + 1}`}
                aria-current={i === idx ? "true" : undefined}
              />
            ))}
          </div>

          <button
            className="promo__nav"
            onClick={next}
            type="button"
            aria-label="Следующий слайд"
          >
            →
          </button>
        </div>

        <div className="promo__hint help">
          {paused
            ? "Пауза (курсор над баннером)"
            : "Свайп/кнопки/точки — листай"}
        </div>
      </div>
    </section>
  );
}

/* ============================
   🧭 Leaflet: фикс иконок маркера
   (без этого часто не отображаются маркеры в сборке)
   ============================ */

/* ============================
   🏠 HomePage — основная страница
   Содержит:
   - PromoBanner (слайдер)
   - HERO (текст + CTA)
   - Popular, Trust, MapPreview, HowItWorks, Reviews, CTA, FAQ
   ============================ */
import { useLeftHero } from "../layout/useLeftHero";

export function HomePage() {
  const { token } = useAuth(); // авторизация: чтобы менять кнопку "Профиль/Создать аккаунт"
  const leftHero = useMemo(
    () => (
      <>
        <h1 style={{ marginTop: 0 }}>Tripzon</h1>
        <p className="help" style={{ marginTop: 10, fontSize: 14 }}>
          Бронирование услуг и отдыха в горах: инструкторы, туры, жильё,
          сопровождение.
        </p>

        <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
          <Link to="/services" className="btn btn-primary">
            Выбрать услуги
          </Link>
          <Link to="/map" className="btn">
            Карта →
          </Link>
        </div>
      </>
    ),
    []
  );

  useLeftHero(leftHero);
  return (
    <div className="home-layout">
      {/* LEFT: main content */}
      <div className="home-main">
        {/* Верхний динамический баннер */}
        <PromoBanner />

        {/* HERO — обычный блок с карточкой (без фоновой картинки) */}
        <section className="hero">
          <div className="card">
            <p className="help">Горный курорт • Архыз • сервис бронирования</p>

            <h1>Бронирование услуг и отдыха в горах</h1>

            <p>
              Инструкторы, гиды, туры, жильё и походы с сопровождением — всё в
              одном месте. Быстрое бронирование, прозрачные условия, поддержка.
            </p>

            {/* CTA строка (кнопки + текст) */}
            <div
              style={{
                display: "flex",
                gap: 12,
                marginTop: 18,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <Link to="/services" className="btn btn-primary">
                Выбрать услуги
              </Link>

              {/* Если нет токена — регистрация, иначе профиль */}
              {!token ? (
                <Link to="/register" className="btn">
                  Создать аккаунт
                </Link>
              ) : (
                <Link to="/profile" className="btn">
                  Профиль
                </Link>
              )}

              <span className="help">
                Проверенные специалисты • Реальные отзывы • Поддержка
              </span>
            </div>
          </div>
        </section>

        {/* DATA CATALOG */}
        <section style={{ marginTop: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "end",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 22 }}>Каталог</h2>
              <p className="help" style={{ marginTop: 6 }}>
                Подберите жильё, активности, места и полезные сервисы для поездки.
              </p>
            </div>
            <Link to="/services" className="btn">
              Открыть каталог →
            </Link>
          </div>

          <div className="grid grid-3" style={{ marginTop: 14 }}>
            <PopularCard
              title="Жильё"
              meta="Жильё"
              desc="Отели, домики, комнаты и апартаменты для отдыха в Архызе."
            />
            <PopularCard
              title="Удобное планирование"
              meta="Маршрут"
              desc="Соберите поездку по разделам: жильё, места, активности и контакты."
            />
            <PopularCard
              title="Разделы каталога"
              meta="Архыз"
              desc="Кухня, прокат, транспорт, события, трассы и интересные места."
            />
          </div>
        </section>

        {/* TRUST — почему сервису можно доверять */}
        <section style={{ marginTop: 16 }}>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: 22 }}>
              Почему Tripzon
            </h2>

            <div className="grid grid-3" style={{ marginTop: 14 }}>
              <TrustItem
                title="Проверенные специалисты"
                desc="Инструкторы и гиды с подтверждённым опытом."
              />
              <TrustItem
                title="Прозрачное бронирование"
                desc="Понятные условия, статус заявки и подтверждение."
              />
              <TrustItem
                title="Поддержка"
                desc="Поможем подобрать услугу и решить вопросы по заказу."
              />
            </div>
          </div>
        </section>

        {/* MAP (preview) — интерактивная карта внутри карточки */}
        <section style={{ marginTop: 16 }}>
          <div className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "end",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2 style={{ marginTop: 0, fontSize: 22 }}>Карта Архыза</h2>
                <p className="help" style={{ marginTop: 6 }}>
                  Превью карты (можно двигать). Полная версия — на отдельной
                  вкладке.
                </p>
              </div>

              <Link to="/map" className="btn btn-primary">
                Открыть карту →
              </Link>
            </div>

            <div
              style={{
                height: 320,
                borderRadius: 16,
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.14)",
                marginTop: 12,
              }}
            >
              <ArkhyzMapPreview />
            </div>
          </div>
        </section>

        {/* HOW IT WORKS — шаги */}
        <section style={{ marginTop: 16 }}>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: 22 }}>Как это работает</h2>

            <div className="grid grid-3" style={{ marginTop: 14 }}>
              <Step
                n="1"
                title="Выберите услугу"
                desc="Категория, дата, формат — индивидуально или группой."
              />
              <Step
                n="2"
                title="Оформите бронь"
                desc="Оставьте заявку и получите подтверждение."
              />
              <Step
                n="3"
                title="Наслаждайтесь отдыхом"
                desc="Все детали в личном кабинете."
              />
            </div>
          </div>
        </section>

        {/* REVIEWS */}
        <section style={{ marginTop: 16 }}>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: 22 }}>Отзывы гостей</h2>
            <p className="help" style={{ marginTop: 8 }}>
              Отзывы гостей помогут выбрать подходящие места и услуги.
            </p>
          </div>
        </section>

        {/* FINAL CTA — финальный призыв */}
        <section style={{ marginTop: 16, marginBottom: 8 }}>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: 22 }}>
              Готовы планировать поездку?
            </h2>

            <div style={{ marginTop: 12 }}>
              <Link to="/services" className="btn btn-primary">
                Выбрать услуги
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ — вопросы/ответы */}
        <section style={{ marginTop: 16 }}>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: 22 }}>
              Часто задаваемые вопросы
            </h2>
            <p className="help" style={{ marginTop: 6 }}>
              Ответы на популярные вопросы по бронированию и отдыху в Архызе.
            </p>

            <div className="faq">
              <ToggleFaq
                q="Как работает бронирование?"
                a="Вы выбираете услугу, оставляете заявку, после чего получаете подтверждение. Детали доступны в личном кабинете."
              />
              <ToggleFaq
                q="Нужна ли предоплата?"
                a="Зависит от услуги. В карточке услуги будут указаны условия (предоплата/полная оплата/оплата на месте)."
              />
              <ToggleFaq
                q="Можно ли отменить или перенести бронь?"
                a="Да. Условия отмены и переноса зависят от исполнителя и даты. Мы покажем правила до подтверждения заказа."
              />
              <ToggleFaq
                q="Как связаться с поддержкой?"
                a="Перейдите во вкладку «Контакты». Мы поможем подобрать услугу и решить вопросы по заказу."
              />
              <ToggleFaq
                q="Это реальные специалисты? Есть отзывы?"
                a="Отзывы и рейтинги помогают выбрать подходящую услугу. Мы будем показывать их в карточках услуг."
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================
   🧩 Small helpers (UI-компоненты)
   ============================ */

function ToggleFaq({ q, a }: { q: string; a: string }) {
  return (
    <details className="faq-item">
      <summary>{q}</summary>
      <div className="faq-body">{a}</div>
    </details>
  );
}

function PopularCard({
  title,
  meta,
  desc,
}: {
  title: string;
  meta: string;
  desc: string;
}) {
  return (
    <div className="card">
      <div style={{ fontWeight: 800 }}>{title}</div>
      <div className="help" style={{ marginTop: 6 }}>
        {meta}
      </div>
      <div className="help" style={{ marginTop: 10 }}>
        {desc}
      </div>
      <div style={{ marginTop: 14 }}>
        <Link to="/services" className="btn btn-primary">
          Посмотреть
        </Link>
      </div>
    </div>
  );
}

function TrustItem({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="card">
      <div style={{ fontWeight: 800 }}>{title}</div>
      <div className="help" style={{ marginTop: 8 }}>
        {desc}
      </div>
    </div>
  );
}

function Step({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="card">
      <div className="help">Шаг {n}</div>
      <div style={{ fontWeight: 800, marginTop: 6 }}>{title}</div>
      <div className="help" style={{ marginTop: 8 }}>
        {desc}
      </div>
    </div>
  );
}

/* ============================
   🗺 ArkhyzMapPreview — превью карты
   - содержит POI (markers)
   - содержит трек (polyline)
   ============================ */
function ArkhyzMapPreview() {
  const center: [number, number] = [43.56, 41.28];

  // Точки интереса (пример)
  const pois: Poi[] = [
    {
      name: "Инфоцентр",
      type: "building",
      desc: "Пример точки",
      lat: 43.561,
      lng: 41.284,
    },
    {
      name: "Прокат",
      type: "building",
      desc: "Пример точки",
      lat: 43.559,
      lng: 41.281,
    },
    {
      name: "Смотровая",
      type: "sight",
      desc: "Пример точки",
      lat: 43.566,
      lng: 41.275,
    },
  ];

  // Треки/маршруты (пример)
  const tracks: Track[] = [
    {
      name: "Трасса №1 (пример)",
      desc: "Учебная",
      points: [
        [43.568, 41.275],
        [43.565, 41.278],
        [43.561, 41.282],
      ],
    },
  ];

  return (
    <YandexMap
      center={center}
      zoom={13}
      markers={pois.map((p) => ({
        id: p.name,
        lat: p.lat,
        lng: p.lng,
        title: p.name,
        description: p.desc,
        emoji: p.type === "building" ? "🏢" : "⭐",
      }))}
      lines={tracks.map((t) => ({
        id: t.name,
        points: t.points,
        title: t.name,
        color: "#0f5c4d",
        width: 4,
      }))}
      style={{ height: "100%", width: "100%" }}
    />
  );
}
