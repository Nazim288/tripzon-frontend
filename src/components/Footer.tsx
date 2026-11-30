import { Link } from "react-router-dom";
import { supportEmail } from "../config/brand";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-col">
          <div className="footer-title">Tripzon</div>
          <div className="footer-text">
            Сервис бронирования отдыха, туров и услуг на курортах.
            Проверенные специалисты, прозрачные условия, поддержка.
          </div>
        </div>

        <div className="footer-col">
          <div className="footer-title">Навигация</div>
          <Link className="footer-link" to="/">
            Главная
          </Link>
          <Link className="footer-link" to="/services">
            Услуги
          </Link>
          <Link className="footer-link" to="/map">
            Карта
          </Link>
          <Link className="footer-link" to="/weather">
            Погода
          </Link>
          <Link className="footer-link" to="/contacts">
            Контакты
          </Link>
        </div>

        <div className="footer-col">
          <div className="footer-title">Контакты</div>
          <div className="footer-text">📍 Архыз, Россия</div>
          {supportEmail && (
            <div className="footer-text">✉ <a href={`mailto:${supportEmail}`}>{supportEmail}</a></div>
          )}
          <div className="footer-text">⏱ Поддержка: 09:00–21:00</div>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} Tripzon — Все права защищены
      </div>
    </footer>
  );
}
