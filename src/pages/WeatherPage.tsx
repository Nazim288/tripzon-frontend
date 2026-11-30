import { Link } from "react-router-dom";
import { WeatherArkhyz } from "../components/WeatherArkhyz";

export function WeatherPage() {
  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="card">
          <h1 style={{ margin: 0, fontSize: 22 }}>Погода в Архызе</h1>
          <p className="help" style={{ marginTop: 8 }}>
            Актуальная погода в курорте Архыз: температура, состояние воздуха и
            ветер. Полезно для планирования отдыха, катания и походов.
          </p>

          {/* Текущая погода */}
          <div style={{ marginTop: 14 }}>
            <WeatherArkhyz hideLink />
          </div>

          {/* Пояснения */}
          <div className="grid grid-2" style={{ marginTop: 16 }}>
            <div className="card">
              <div style={{ fontWeight: 800 }}>🏔 Условия в горах</div>
              <p className="help" style={{ marginTop: 8 }}>
                Погода в горах может отличаться от посёлка: сильнее ветер,
                холоднее температура и возможна быстрая смена условий.
                Рекомендуем проверять погоду перед выходом на маршрут.
              </p>
            </div>

            <div className="card">
              <div style={{ fontWeight: 800 }}>🧥 Что надеть</div>
              <p className="help" style={{ marginTop: 8 }}>
                Даже при ясной погоде берите тёплую куртку, перчатки и защиту от
                ветра. Для катания и походов — многослойная одежда.
              </p>
            </div>
          </div>

          <div className="grid grid-2" style={{ marginTop: 14 }}>
            <div className="card">
              <div style={{ fontWeight: 800 }}>🌬 Ветер</div>
              <p className="help" style={{ marginTop: 8 }}>
                Сильный ветер может влиять на работу подъёмников и комфорт на
                склонах. При порывах рекомендуется уточнять статус трасс.
              </p>
            </div>

            <div className="card">
              <div style={{ fontWeight: 800 }}>⚠️ Безопасность</div>
              <p className="help" style={{ marginTop: 8 }}>
                В плохую погоду избегайте одиночных маршрутов, используйте
                услуги гидов и следите за предупреждениями курорта.
              </p>
            </div>
          </div>

          {/* Навигация */}
          <div
            style={{
              marginTop: 18,
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <Link to="/" className="btn">
              ← На главную
            </Link>
            <Link to="/services" className="btn btn-primary">
              Подобрать услуги
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
