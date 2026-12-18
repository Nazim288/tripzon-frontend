import { Link } from "react-router-dom";
import { publicServiceResources } from "./services/publicServiceResources";
import "./ServicesPage.css";

export function ServicesPage() {
  return <div className="services-page">
    <section className="services-hero services-hero--compact">
      <div className="services-hero__content"><h1>Услуги и отдых</h1><p>Выберите подходящий раздел.</p></div>
    </section>
    <div className="services-layout">
      <aside className="services-sidebar" aria-label="Навигация по услугам">
        <h2>Все услуги</h2>
        <nav className="services-sidebar__links" aria-label="Разделы каталога">
          {publicServiceResources.map(resource => <Link key={resource.route} to={`/services/${resource.route}`}>{resource.title}<span aria-hidden="true">›</span></Link>)}
        </nav>
      </aside>
      <section className="services-catalog">
        <div className="services-card-grid">
          {publicServiceResources.map(resource => <article key={resource.route} className="service-catalog-card">
            <Link to={`/services/${resource.route}`} className="service-catalog-card__media" aria-label={`Открыть ${resource.title}`}><img src={resource.image} alt={resource.imageAlt} loading="lazy"/></Link>
            <div className="service-catalog-card__body"><h3><Link to={`/services/${resource.route}`}>{resource.title}</Link></h3><p>{resource.description}</p>
              <div className="service-catalog-card__meta">{resource.highlights.map(highlight => <span key={highlight}>{highlight}</span>)}</div>
              <div className="service-catalog-card__footer"><Link to={`/services/${resource.route}`} className="service-catalog-card__link">Смотреть варианты <span aria-hidden="true">→</span></Link></div>
            </div>
          </article>)}
        </div>
      </section>
    </div>
  </div>;
}
