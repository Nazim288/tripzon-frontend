import { Link } from "react-router-dom";
import { phoneHref, useContacts } from "../api/contacts";

export function Footer() {
  const { contacts } = useContacts();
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
          <div className="footer-text">📍 Россия</div>
          {contacts?.email && (
            <div className="footer-text">✉ <a href={`mailto:${contacts.email}`}>{contacts.email}</a></div>
          )}
          {contacts?.phone && <div className="footer-text">☎ <a href={phoneHref(contacts.phone)}>{contacts.phone}</a></div>}
          <Link className="footer-link" to="/support">Обратиться в поддержку</Link>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} Tripzon — Все права защищены
      </div>
    </footer>
  );
}
