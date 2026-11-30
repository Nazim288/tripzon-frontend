import { supportEmail } from "../config/brand";

export function ContactsPage() {
  return (
    <>
      <section className="hero">
        <div className="card">
          <h1>Контакты</h1>
          <p>
            Свяжитесь с нами по любым вопросам, связанным с бронированием услуг
            и работой сервиса Tripzon
          </p>
        </div>
      </section>

      <section style={{ marginTop: 16 }}>
        <div className="grid grid-2">
          {/* Контакты */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Контактная информация</h3>

            <p className="help">📍 Курорт Архыз, Карачаево-Черкесия</p>
            {supportEmail && (
              <p className="help">📧 Email: <a href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
            )}
            <p className="help">
              📞 Телефон: <b>+7 (900) 000-00-00</b>
            </p>

            <p className="help" style={{ marginTop: 10 }}>
              Время работы поддержки: ежедневно с 09:00 до 21:00
            </p>
          </div>

          {/* Форма */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Написать нам</h3>

            <form style={{ marginTop: 12 }}>
              <div className="field">
                <label>Имя</label>
                <input className="input" placeholder="Ваше имя" />
              </div>

              <div className="field">
                <label>Email</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@email.ru"
                />
              </div>

              <div className="field">
                <label>Сообщение</label>
                <textarea
                  className="input"
                  rows={4}
                  placeholder="Опишите ваш вопрос"
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 6 }}
              >
                Отправить сообщение
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
