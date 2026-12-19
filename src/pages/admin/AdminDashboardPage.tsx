import { useAdminRequests, type AdminCategory } from "../../api/adminRequests";
import "../../components/Workflow.css";
import { Link } from "react-router-dom";
import { adminResources } from "./resourceConfigs";
import { useAuth } from "../../auth/AuthProvider";

export function AdminDashboardPage() {
  const { hasRole } = useAuth();
  const counts = useAdminRequests(true);
  const indicator = (...categories: AdminCategory[]) => {
    const pending = categories.reduce((sum, key) => sum + (counts[key]?.pending || 0), 0);
    return <span className={pending > 0 ? "tz-admin-count" : "tz-admin-pending"}>На рассмотрении: {pending}</span>;
  };
  return (
    <div className="admin-page">
      <section className="hero">
        <h1>Админка</h1>
        <p>Управление каталогом: жильё, активности, кухня, места, события и справочники.</p>
      </section>

      <section className="card admin-card">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>Разделы</h2>
            <div className="help">Выбери таблицу, которую нужно заполнить или отредактировать.</div>
          </div>
        </div>

        <div className="admin-resource-grid">
          <Link className="admin-resource-card" to="/admin/information-maps"><h3>Информационные карты</h3><p>Схемы склонов, трасс и локаций для выбранного населённого пункта.</p><span>Открыть →</span></Link>
          <Link className="admin-resource-card" to="/admin/resorts"><h3>Курорты</h3><p>Названия и координаты курортов для каталога и карты.</p><span>Открыть →</span></Link>
          {hasRole("SUPER_ADMIN") && (
            <Link className="admin-resource-card" to="/admin/access">
              <h3>Пользователи и права доступа</h3><span className="help">Назначение прав вручную — очереди заявок нет.</span>
              <p>Назначение и отзыв прав администратора.</p>
              <span>Открыть →</span>
            </Link>
          )}
          <Link className="admin-resource-card" to="/admin/support"><h3>Поддержка Tripzon</h3>{indicator("support")}<p>Обращения пользователей, ответы и карточки аккаунтов.</p><span>Открыть →</span></Link>
          <Link className="admin-resource-card" to="/admin/instructor-applications"><h3>Заявки инструкторов</h3>{indicator("applications")}<p>Проверка кандидатов, документов и подтверждение роли инструктора.</p><span>Открыть →</span></Link>
          <Link className="admin-resource-card" to="/admin/instructor-profile-changes"><h3>Изменения инструкторов</h3>{indicator("changes")}<p>Модерация новых фото, имени, стажа, специализации и других публичных данных.</p><span>Открыть →</span></Link>
          <Link className="admin-resource-card" to="/admin/message-templates"><h3>Шаблоны сообщений</h3><p>Тексты автоматических сообщений менеджеров и Tripzon.</p><span>Открыть →</span></Link>
          <Link className="admin-resource-card" to="/admin/instructor-reviews"><h3>Модерация отзывов</h3>{indicator("reviews", "disputes")}<p>Отзывы клиентов и инструкторов по завершённым занятиям.</p><span>Открыть →</span></Link>
          {adminResources.map((resource) => (
            <Link key={resource.key} className="admin-resource-card" to={resource.listPath}>
              <h3>{resource.title}</h3>
              <p>{resource.description}</p>
              <span>Открыть →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
