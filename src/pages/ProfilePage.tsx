import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import { BookingCompletionActions, bookingStatusLabel, paymentStatusLabel, bookingTime } from "../components/BookingCompletionActions";
import { instructorApi, type InstructorBooking } from "../api/instructorMarketplaceApi";
import { accountApi } from "../api/accountApi";
import { useChatRealtime } from "../api/chatRealtime";
import type {
  AccountProfile,
  AccountProfileUpdateRequest,
  FavoriteResponse,
  FavoriteTargetType,
  OrderResponse,
  OrderStatus,
} from "../api/accountApi";
import { useAuth } from "../auth/AuthProvider";
import avatarDefault from "../images/avatar-default.png";
import "./ProfilePage.css";

type ProfileSection = "overview" | "personal" | "orders" | "favorites" | "instructor" | "security";

type ProfileForm = {
  firstName: string;
  lastName: string;
  middleName: string;
  gender: string;
  birthDate: string;
  location: string;
  locale: string;
};

const favoriteLabels: Record<FavoriteTargetType, string> = {
  ACCOMMODATION: "Жильё",
  INSTRUCTOR: "Инструктор",
  RENTAL_POINT: "Прокат",
  FOOD_PLACE: "Ресторан",
  ACTIVITY: "Активность",
  SKI_SLOPE: "Трасса",
  PLACE: "Место",
  TRANSPORT_SERVICE: "Транспорт",
  EVENT: "Событие",
  INFO_ARTICLE: "Статья",
};

const orderStatusLabels: Record<string, string> = {
  PENDING: "Ожидает обработки",
  PROCESSING: "В работе",
  COMPLETED: "Выполнен",
  CANCELLED: "Отменён",
};

const paymentStatusLabels: Record<string, string> = {
  PENDING: "Ожидает оплаты",
  PAID: "Оплачен",
  FAILED: "Ошибка оплаты",
  REFUNDED: "Возвращён",
  PARTIALLY_REFUNDED: "Частичный возврат",
};

const sectionItems: Array<{ id: ProfileSection; title: string; icon: string }> = [
  { id: "overview", title: "Обзор", icon: "⌂" },
  { id: "personal", title: "Личные данные", icon: "◉" },
  { id: "orders", title: "Мои заказы", icon: "▣" },
  { id: "favorites", title: "Избранное", icon: "♡" },
  { id: "instructor", title: "Стать инструктором", icon: "◆" },
  { id: "security", title: "Безопасность", icon: "◇" },
];

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Произошла ошибка";
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatMoney(value: number, currency = "RUB") {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function getDisplayName(profile: AccountProfile | null) {
  if (!profile) return "Профиль";
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim();
  return name || profile.login;
}

function toProfileForm(profile: AccountProfile): ProfileForm {
  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    middleName: profile.middleName ?? "",
    gender: profile.gender ?? "MALE",
    birthDate: profile.birthDate ?? "",
    location: profile.location ?? "",
    locale: profile.locale ?? "ru-RU",
  };
}

function favoriteLink(item: FavoriteResponse) {
  const resourceMap: Partial<Record<FavoriteTargetType, string>> = {
    ACCOMMODATION: "accommodation",
    INSTRUCTOR: "instructors",
    RENTAL_POINT: "rental-points",
    FOOD_PLACE: "food-places",
    ACTIVITY: "activities",
    SKI_SLOPE: "ski-slopes",
    PLACE: "places",
    TRANSPORT_SERVICE: "transport-services",
    EVENT: "events",
    INFO_ARTICLE: "info-articles",
  };

  if (item.targetType === "ACCOMMODATION") return `/services/accommodation/${item.targetId}`;
  const resource = resourceMap[item.targetType];
  return resource ? `/services/${resource}` : "/services";
}

export function ProfilePage() {
  const { unreadCount: chatUnread } = useChatRealtime();
  const { isAdmin, logout } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [section, setSection] = useState<ProfileSection>(new URLSearchParams(window.location.search).get("tab") === "orders" ? "orders" : "overview");
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [instructorBookings, setInstructorBookings] = useState<InstructorBooking[]>([]);
  useEffect(() => {
    if (section !== "orders") return;
    const refresh = () => instructorApi.myBookings().then(setInstructorBookings).catch(() => undefined);
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, [section]);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [orderFilter, setOrderFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [favoriteFilter, setFavoriteFilter] = useState<"ALL" | FavoriteTargetType>("ALL");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading && section === "orders" && window.location.hash.startsWith("#booking-")) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" });
    }
  }, [loading, section, instructorBookings.length]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [instructorStatus, setInstructorStatus] = useState<string | null>(null);

  const [emailStep, setEmailStep] = useState<"request" | "confirm">("request");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");

  const [phoneStep, setPhoneStep] = useState<"request" | "confirm">("request");
  const [newPhone, setNewPhone] = useState("");
  const [phonePassword, setPhonePassword] = useState("");
  const [phoneCode, setPhoneCode] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    void loadAccount();
  }, []);

  async function loadAccount() {
    setLoading(true);
    setError(null);

    try {
      const [profileData, orderData, favoriteData] = await Promise.all([
        accountApi.getProfile(),
        accountApi.getOrders(),
        accountApi.getFavorites(),
      ]);

      setProfile(profileData);
      setProfileForm(toProfileForm(profileData));
      setOrders(orderData);
      setFavorites(favoriteData);
      try { setInstructorBookings(await instructorApi.myBookings()); } catch { setInstructorBookings([]); }
      try {
        const { instructorApi } = await import("../api/instructorMarketplaceApi");
        const application = await instructorApi.me();
        setInstructorStatus(application?.verificationStatus ?? null);
      } catch { setInstructorStatus(null); }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const filteredOrders = useMemo(
    () => (orderFilter === "ALL" ? orders : orders.filter((order) => order.status === orderFilter)),
    [orders, orderFilter],
  );

  const filteredFavorites = useMemo(
    () => (favoriteFilter === "ALL" ? favorites : favorites.filter((item) => item.targetType === favoriteFilter)),
    [favorites, favoriteFilter],
  );

  const completedOrders = orders.filter((order) => order.status === "COMPLETED").length;
  const activeOrders = orders.filter((order) => order.status === "PENDING" || order.status === "PROCESSING").length;

  async function handleProfileSubmit(event: FormEvent) {
    event.preventDefault();
    if (!profileForm) return;

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const payload: AccountProfileUpdateRequest = {
        firstName: profileForm.firstName,
        lastName: profileForm.lastName,
        middleName: profileForm.middleName,
        gender: profileForm.gender,
        birthDate: profileForm.birthDate || undefined,
        location: profileForm.location,
        locale: profileForm.locale,
      };

      const updated = await accountApi.updateProfile(payload);
      setProfile(updated);
      setProfileForm(toProfileForm(updated));
      setNotice("Личные данные сохранены");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const updated = await accountApi.uploadAvatar(file);
      setProfile(updated);
      setProfileForm(toProfileForm(updated));
      setNotice("Фотография профиля обновлена");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAvatar() {
    setSaving(true);
    setError(null);

    try {
      const updated = await accountApi.deleteAvatar();
      setProfile(updated);
      setProfileForm(toProfileForm(updated));
      setNotice("Фотография удалена");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleEmailRequest(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await accountApi.requestEmailChange(newEmail, emailPassword);
      setEmailStep("confirm");
      setNotice("Код отправлен на новый email");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleEmailConfirm(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const updated = await accountApi.confirmEmailChange(newEmail, emailCode);
      setProfile(updated);
      setProfileForm(toProfileForm(updated));
      setNewEmail("");
      setEmailPassword("");
      setEmailCode("");
      setEmailStep("request");
      setNotice("Email успешно изменён");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handlePhoneRequest(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await accountApi.requestPhoneChange(newPhone, phonePassword);
      setPhoneStep("confirm");
      setNotice("Код подтверждения отправлен");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handlePhoneConfirm(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const updated = await accountApi.confirmPhoneChange(newPhone, phoneCode);
      setProfile(updated);
      setProfileForm(toProfileForm(updated));
      setNewPhone("");
      setPhonePassword("");
      setPhoneCode("");
      setPhoneStep("request");
      setNotice("Номер телефона подтверждён");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await accountApi.changePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice("Пароль успешно изменён");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveFavorite(item: FavoriteResponse) {
    setError(null);

    try {
      await accountApi.removeFavorite(item.targetType, item.targetId);
      setFavorites((current) => current.filter((favorite) => favorite.id !== item.id));
      setNotice("Удалено из избранного");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) {
    return <div className="profile-loading card">Загружаем личный кабинет…</div>;
  }

  if (!profile || !profileForm) {
    return (
      <div className="profile-loading card">
        <h2>Не удалось открыть личный кабинет</h2>
        <p>{error ?? "Профиль не найден"}</p>
        <button type="button" className="btn btn-primary" onClick={() => void loadAccount()}>
          Повторить
        </button>
      </div>
    );
  }

  const avatarSrc = profile.avatarUrl || avatarDefault;

  return (
    <div className="profile-page">
      <header className="profile-page-heading">
        <div>
          <span className="profile-eyebrow">Личный кабинет</span>
          <h1>Добро пожаловать, {profile.firstName || profile.login}</h1>
          <p>Управляйте профилем, контактами, заказами и сохранёнными местами.</p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}><Link className="btn" to="/chats">Сообщения{chatUnread > 0 ? ` (${chatUnread})` : ""}</Link></div>
        </div>
      </header>

      {notice ? <div className="profile-alert profile-alert-success">{notice}</div> : null}
      {error ? <div className="profile-alert profile-alert-error">{error}</div> : null}

      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="profile-sidebar-user">
            <img src={avatarSrc} alt={getDisplayName(profile)} />
            <div>
              <strong>{getDisplayName(profile)}</strong>
              <span>@{profile.login}</span>
            </div>
          </div>

          <nav className="profile-nav" aria-label="Навигация личного кабинета">
            {sectionItems.map((item) => (
              <button
                type="button"
                key={item.id}
                className={section === item.id ? "profile-nav-item is-active" : "profile-nav-item"}
                onClick={() => {
                  setSection(item.id);
                  setError(null);
                  setNotice(null);
                }}
              >
                <span className="profile-nav-icon">{item.icon}</span>
                {item.id === "instructor" && profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? "Кабинет инструктора" : item.title}
                {item.id === "instructor" && instructorStatus && ["REJECTED","VERIFIED","SUSPENDED"].includes(instructorStatus) ? <span className="profile-nav-count">!</span> : null}
                {item.id === "orders" && (orders.length+instructorBookings.length) > 0 ? <span className="profile-nav-count">{orders.length+instructorBookings.length}</span> : null}
                {item.id === "favorites" && favorites.length > 0 ? <span className="profile-nav-count">{favorites.length}</span> : null}
              </button>
            ))}
          </nav>

          <div className="profile-sidebar-footer">
            {isAdmin ? <Link to="/admin" className="profile-side-link">Админ-панель</Link> : null}
            <Link to="/services" className="profile-side-link">Каталог услуг</Link>
            <button type="button" className="profile-logout" onClick={logout}>Выйти из аккаунта</button>
          </div>
        </aside>

        <main className="profile-content">
          {section === "overview" ? (
            <div className="profile-section-stack">
              {profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? (
                <section className="profile-cabinets-bar" aria-label="Мои кабинеты">
                  <Link to="/instructor-account" className="profile-cabinet-link">
                    <span className="profile-cabinet-icon">⌂</span>
                    <span><strong>Кабинет инструктора</strong><small>Заявки, расписание, услуги и чаты</small></span>
                    <span className="profile-cabinet-arrow">→</span>
                  </Link>
                </section>
              ) : null}
              <section className="profile-hero-card">
                <div className="profile-avatar-wrap">
                  <img className="profile-avatar" src={avatarSrc} alt="Фото профиля" />
                  <button type="button" className="profile-avatar-edit" onClick={() => fileInputRef.current?.click()} title="Изменить фото">✎</button>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleAvatarChange} />
                </div>

                <div className="profile-identity">
                  <div className="profile-identity-title">
                    <h2>{getDisplayName(profile)}</h2>
                    <span className="profile-account-status">{profile.status === "ACTIVE" ? "Активный аккаунт" : profile.status || "Аккаунт"}</span>
                  </div>
                  <p>@{profile.login}</p>
                  <div className="profile-verifications">
                    <span className={profile.emailVerified ? "verification-chip is-ok" : "verification-chip"}>✓ Email {profile.emailVerified ? "подтверждён" : "не подтверждён"}</span>
                    <span className={profile.phoneVerified ? "verification-chip is-ok" : "verification-chip"}>✓ Телефон {profile.phoneVerified ? "подтверждён" : "не подтверждён"}</span>
                  </div>
                  <div className="profile-avatar-actions">
                    <button type="button" className="btn btn-primary" disabled={saving} onClick={() => fileInputRef.current?.click()}>Изменить фото</button>
                    {profile.avatarUrl ? <button type="button" className="btn" disabled={saving} onClick={() => void handleDeleteAvatar()}>Удалить</button> : null}
                  </div>
                  <small>JPG, PNG или WEBP, до 5 МБ</small>
                </div>
              </section>

              <section className="profile-stat-grid">
                <button type="button" className="profile-stat-card" onClick={() => setSection("orders")}>
                  <span>Активные заказы</span>
                  <strong>{activeOrders}</strong>
                  <small>Перейти к заказам →</small>
                </button>
                <button type="button" className="profile-stat-card" onClick={() => setSection("orders")}>
                  <span>Выполнено</span>
                  <strong>{completedOrders}</strong>
                  <small>История заказов →</small>
                </button>
                <button type="button" className="profile-stat-card" onClick={() => setSection("favorites")}>
                  <span>В избранном</span>
                  <strong>{favorites.length}</strong>
                  <small>Сохранённые места →</small>
                </button>
              </section>

              <section className="profile-panel">
                <div className="profile-panel-heading">
                  <div>
                    <h2>Контактная информация</h2>
                    <p>Основные данные для связи и уведомлений.</p>
                  </div>
                  <button type="button" className="profile-text-button" onClick={() => setSection("security")}>Управлять</button>
                </div>
                <div className="profile-info-grid">
                  <div className="profile-info-item"><span>Email</span><strong>{profile.email}</strong><small>{profile.emailVerified ? "Подтверждён" : "Требуется подтверждение"}</small></div>
                  <div className="profile-info-item"><span>Телефон</span><strong>{profile.phoneNumber || "Не указан"}</strong><small>{profile.phoneNumber ? (profile.phoneVerified ? "Подтверждён" : "Не подтверждён") : "Добавьте номер"}</small></div>
                  <div className="profile-info-item"><span>Местоположение</span><strong>{profile.location || "Не указано"}</strong><small>Можно изменить в личных данных</small></div>
                  <div className="profile-info-item"><span>Дата регистрации</span><strong>{formatDate(profile.createdAt)}</strong><small>Tripzon</small></div>
                </div>
              </section>
            </div>
          ) : null}

          {section === "personal" ? (
            <section className="profile-panel">
              <div className="profile-panel-heading">
                <div>
                  <span className="profile-section-kicker">Профиль</span>
                  <h2>Личные данные</h2>
                  <p>Эти данные используются в вашем аккаунте и будущих заказах.</p>
                </div>
              </div>

              <form className="profile-form" onSubmit={handleProfileSubmit}>
                <div className="profile-form-grid">
                  <label><span>Имя</span><input value={profileForm.firstName} onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })} /></label>
                  <label><span>Фамилия</span><input value={profileForm.lastName} onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })} /></label>
                  <label><span>Отчество</span><input value={profileForm.middleName} onChange={(e) => setProfileForm({ ...profileForm, middleName: e.target.value })} /></label>
                  <label><span>Пол</span><select value={profileForm.gender} onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}><option value="MALE">Мужской</option><option value="FEMALE">Женский</option></select></label>
                  <label><span>Дата рождения</span><input type="date" value={profileForm.birthDate} onChange={(e) => setProfileForm({ ...profileForm, birthDate: e.target.value })} /></label>
                  <label><span>Местоположение</span><input value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} placeholder="Например, Москва" /></label>
                  <label><span>Язык</span><select value={profileForm.locale} onChange={(e) => setProfileForm({ ...profileForm, locale: e.target.value })}><option value="ru-RU">Русский</option><option value="en-US">English</option></select></label>
                  <label><span>Логин</span><input value={profile.login} disabled /><small>Логин нельзя изменить в профиле</small></label>
                </div>
                <div className="profile-form-footer">
                  <span>Возраст: {profile.age || "—"}</span>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Сохраняем…" : "Сохранить изменения"}</button>
                </div>
              </form>
            </section>
          ) : null}

          {section === "orders" ? (
            <section className="profile-panel">
              <div className="profile-panel-heading profile-panel-heading-row">
                <div><span className="profile-section-kicker">История</span><h2>Мои заказы</h2><p>Все покупки и оплаченные услуги Tripzon.</p></div>
                <span className="profile-total-label">Всего: {orders.length+instructorBookings.length}</span>
              </div>

              {instructorBookings.length > 0 && <div className="order-list instructor-order-list">
                {instructorBookings.map(b => <article id={`booking-${b.id}`} className="order-card instructor-order-card" key={`instructor-${b.id}`}>
                  <div className="order-card-top">
                    <div><h3 className="instructor-order-title">Занятие с инструктором #{b.id}</h3><b>{b.serviceName}</b><p>{bookingTime(b.startAt)} — {bookingTime(b.endAt)}</p></div>
                    <div className="order-statuses"><span className={`status-badge booking-status-${b.status.toLowerCase()}`}>{bookingStatusLabel(b.status)}</span><span className="payment-badge">{paymentStatusLabel(b.paymentStatus)}</span></div>
                  </div>
                  <div className="order-card-details">
                    <div><span>Участников</span><strong>{b.participantsCount}</strong></div>
                    <div><span>Стоимость занятия</span><strong>{formatMoney(b.totalAmount, b.currency)}</strong></div>
                    <div><span>Бронь ({b.bookingFeePercent}%)</span><strong>{formatMoney(b.bookingFeeAmount, b.currency)}</strong></div>
                  </div>
                  <div className="booking-order-actions">
                    {b.status === "PENDING_PAYMENT" && <Link className="btn btn-primary" to={`/instructor-bookings/${b.id}/payment`}>Оплатить бронь</Link>}
                    {b.status === "PENDING_INSTRUCTOR" && <span>Ожидается ответ инструктора</span>}
                    {b.conversationId && <Link className="btn" to={`/chat/${b.conversationId}`}>История переписки</Link>}
                    <BookingCompletionActions booking={b} role="customer" onUpdate={next => setInstructorBookings(old => old.map(item => item.id === next.id ? next : item))}/>
                  </div>
                </article>)}
              </div>}


              <div className="profile-filter-row">
                {(["ALL", "PENDING", "PROCESSING", "COMPLETED", "CANCELLED"] as const).map((status) => (
                  <button key={status} type="button" className={orderFilter === status ? "profile-filter is-active" : "profile-filter"} onClick={() => setOrderFilter(status)}>
                    {status === "ALL" ? "Все" : orderStatusLabels[status]}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="profile-empty"><div className="profile-empty-icon">▣</div><h3>Заказов пока нет</h3><p>Когда вы оформите услугу через Tripzon, она появится здесь.</p><Link to="/services" className="btn btn-primary">Перейти в каталог</Link></div>
              ) : (
                <div className="order-list">
                  {filteredOrders.map((order) => (
                    <article className="order-card" key={order.id}>
                      <div className="order-card-top">
                        <div><span className="order-number">Заказ {order.orderNumber}</span><h3>{order.title}</h3><p>{formatDateTime(order.createdAt)}</p></div>
                        <div className="order-statuses"><span className={`status-badge status-${order.status.toLowerCase()}`}>{orderStatusLabels[order.status] ?? order.status}</span><span className={`payment-badge payment-${order.paymentStatus.toLowerCase()}`}>{paymentStatusLabels[order.paymentStatus] ?? order.paymentStatus}</span></div>
                      </div>
                      <div className="order-card-details">
                        <div><span>Количество</span><strong>{order.quantity}</strong></div>
                        <div><span>Цена</span><strong>{formatMoney(order.unitPrice, order.currency)}</strong></div>
                        <div><span>Итого</span><strong>{formatMoney(order.totalAmount, order.currency)}</strong></div>
                      </div>
                      {order.comment ? <p className="order-comment">{order.comment}</p> : null}
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {section === "favorites" ? (
            <section className="profile-panel">
              <div className="profile-panel-heading profile-panel-heading-row">
                <div><span className="profile-section-kicker">Сохранённое</span><h2>Избранное</h2><p>Места и услуги, к которым вы хотите вернуться.</p></div>
                <span className="profile-total-label">Всего: {favorites.length}</span>
              </div>

              <div className="profile-filter-row">
                <button type="button" className={favoriteFilter === "ALL" ? "profile-filter is-active" : "profile-filter"} onClick={() => setFavoriteFilter("ALL")}>Все</button>
                {Array.from(new Set(favorites.map((item) => item.targetType))).map((type) => (
                  <button key={type} type="button" className={favoriteFilter === type ? "profile-filter is-active" : "profile-filter"} onClick={() => setFavoriteFilter(type)}>{favoriteLabels[type]}</button>
                ))}
              </div>

              {filteredFavorites.length === 0 ? (
                <div className="profile-empty"><div className="profile-empty-icon">♡</div><h3>Здесь пока пусто</h3><p>Отмечайте понравившиеся места и услуги сердечком — они будут храниться здесь.</p><Link to="/services" className="btn btn-primary">Найти интересное</Link></div>
              ) : (
                <div className="favorite-grid">
                  {filteredFavorites.map((item) => (
                    <article className="favorite-card" key={item.id}>
                      <Link to={favoriteLink(item)} className="favorite-image-wrap">
                        <img src={item.imageUrl || avatarDefault} alt={item.name} className={!item.imageUrl ? "is-placeholder" : ""} />
                        <span className="favorite-type">{favoriteLabels[item.targetType]}</span>
                      </Link>
                      <div className="favorite-body"><div><h3>{item.name}</h3><p>Добавлено {formatDate(item.createdAt)}</p></div><button type="button" className="favorite-remove" title="Удалить из избранного" onClick={() => void handleRemoveFavorite(item)}>♥</button></div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {section === "instructor" ? (
            <section className="card profile-card">
              <h2>{profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? "Кабинет инструктора" : "Стать инструктором"}</h2>
              <p className="help">{instructorStatus === "PENDING_VERIFICATION" ? "Заявка отправлена и ожидает проверки администратора." : instructorStatus === "REJECTED" ? "Заявка отклонена. Откройте её, чтобы увидеть причину, исправить данные и отправить повторно." : profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? "Профиль подтверждён. Здесь доступны услуги, расписание и работа с бронированиями." : "Заполните профиль и данные для проверки. Кабинет инструктора появится только после подтверждения администратором."}</p>
              <Link className="btn btn-primary" to="/instructor-account">{profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? "Открыть кабинет инструктора" : instructorStatus ? "Открыть заявку" : "Подать заявку"}</Link>
            </section>
          ) : null}

          {section === "security" ? (
            <div className="profile-section-stack">
              <section className="profile-panel">
                <div className="profile-panel-heading"><div><span className="profile-section-kicker">Контакты</span><h2>Email</h2><p>Текущий адрес: <strong>{profile.email}</strong></p></div><span className={profile.emailVerified ? "verification-chip is-ok" : "verification-chip"}>{profile.emailVerified ? "Подтверждён" : "Не подтверждён"}</span></div>
                {emailStep === "request" ? (
                  <form className="security-form" onSubmit={handleEmailRequest}><label><span>Новый email</span><input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="name@example.com" /></label><label><span>Текущий пароль</span><input type="password" required value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} autoComplete="current-password" /></label><button className="btn btn-primary" disabled={saving}>Отправить код</button></form>
                ) : (
                  <form className="security-form" onSubmit={handleEmailConfirm}><p className="security-hint">Введите 6-значный код, отправленный на <strong>{newEmail}</strong>.</p><label><span>Код подтверждения</span><input inputMode="numeric" maxLength={6} required value={emailCode} onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /></label><div className="security-actions"><button className="btn btn-primary" disabled={saving}>Подтвердить email</button><button type="button" className="btn" onClick={() => setEmailStep("request")}>Назад</button></div></form>
                )}
              </section>

              <section className="profile-panel">
                <div className="profile-panel-heading"><div><span className="profile-section-kicker">Контакты</span><h2>Телефон</h2><p>Текущий номер: <strong>{profile.phoneNumber || "не указан"}</strong></p></div><span className={profile.phoneVerified ? "verification-chip is-ok" : "verification-chip"}>{profile.phoneVerified ? "Подтверждён" : "Не подтверждён"}</span></div>
                {phoneStep === "request" ? (
                  <form className="security-form" onSubmit={handlePhoneRequest}><label><span>Новый номер</span><input required value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+79281234567" /></label><label><span>Текущий пароль</span><input type="password" required value={phonePassword} onChange={(e) => setPhonePassword(e.target.value)} autoComplete="current-password" /></label><button className="btn btn-primary" disabled={saving}>Отправить код</button></form>
                ) : (
                  <form className="security-form" onSubmit={handlePhoneConfirm}><p className="security-hint">Введите код подтверждения для номера <strong>{newPhone}</strong>.</p><label><span>Код подтверждения</span><input inputMode="numeric" maxLength={6} required value={phoneCode} onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /></label><div className="security-actions"><button className="btn btn-primary" disabled={saving}>Подтвердить номер</button><button type="button" className="btn" onClick={() => setPhoneStep("request")}>Назад</button></div></form>
                )}
              </section>

              <section className="profile-panel">
                <div className="profile-panel-heading"><div><span className="profile-section-kicker">Безопасность</span><h2>Изменить пароль</h2><p>Используйте пароль не короче 8 символов, содержащий буквы и цифры.</p></div></div>
                <form className="security-form security-form-password" onSubmit={handlePasswordChange}>
                  <label><span>Текущий пароль</span><input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" /></label>
                  <label><span>Новый пароль</span><input type="password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
                  <label><span>Повторите новый пароль</span><input type="password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></label>
                  <button className="btn btn-primary" disabled={saving}>Изменить пароль</button>
                </form>
              </section>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
