import { FiMail, FiMessageCircle, FiPhone } from "react-icons/fi";
import { Link } from "react-router-dom";
import { phoneHref, useContacts } from "../api/contacts";
import "./ContactsPage.css";

export function ContactsPage() {
  const { contacts, loading, error, reload } = useContacts();
  return <div className="tz-contacts">
    <section className="card">
      <h1>Контакты</h1>
      <p>Служба поддержки Tripzon поможет вам с бронированием, работой личного кабинета и другими вопросами о сервисе.</p>
    </section>
    {error && <div className="card tz-contacts-error" role="alert">
      <span>Не удалось загрузить контактные данные. Вы можете обратиться в поддержку через личный кабинет.</span>
      <button type="button" className="btn" onClick={reload}>Повторить</button>
    </div>}
    <div className="tz-contact-grid">
      <section className="card tz-contact-card">
        <FiMessageCircle aria-hidden="true"/>
        <h2>Поддержка Tripzon</h2>
        <p>Создайте обращение в личном кабинете. История переписки и ответы сотрудников будут доступны в вашем аккаунте.</p>
        <Link className="btn btn-primary" to="/support">Обратиться в поддержку</Link>
      </section>
      <section className="card tz-contact-card">
        <FiMail aria-hidden="true"/>
        <h2>Электронная почта</h2>
        <p>Напишите нам по электронной почте, если вам удобен этот способ связи.</p>
        {contacts?.email ? <><a className="tz-contact-value" href={`mailto:${contacts.email}`}>{contacts.email}</a><a className="btn btn-primary" href={`mailto:${contacts.email}`}>Написать на почту</a></> : <p className="help">{loading ? "Загрузка…" : "Адрес электронной почты пока не указан."}</p>}
      </section>
      <section className="card tz-contact-card">
        <FiPhone aria-hidden="true"/>
        <h2>Телефон</h2>
        <p>Свяжитесь со службой поддержки по телефону.</p>
        {contacts?.phone ? <><a className="tz-contact-value" href={phoneHref(contacts.phone)}>{contacts.phone}</a><a className="btn btn-primary" href={phoneHref(contacts.phone)}>Позвонить</a></> : <p className="help">{loading ? "Загрузка…" : "Телефон поддержки пока не указан."}</p>}
      </section>
    </div>
  </div>;
}
