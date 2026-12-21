import "../components/Workflow.css";
import { NotificationSettingsPanel } from "../components/NotificationSettingsPanel";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MdMeetingRoom } from "react-icons/md";
import { FiBell, FiBriefcase, FiChevronRight, FiHelpCircle, FiVolume2, FiVolumeX, FiHeart, FiMapPin, FiCalendar, FiCheck, FiAlertCircle, FiUser, FiCamera, FiMessageCircle, FiShield, FiClipboard, FiFileText, FiSettings } from "react-icons/fi";
import { BookingCompletionActions, bookingStatusLabel, paymentStatusLabel, bookingTime } from "../components/BookingCompletionActions";
import { instructorApi } from "../api/instructorMarketplaceApi";
import { accountApi } from "../api/accountApi";
import { authApi } from "../api/authApi";
import { useHistoryPage } from "../components/useHistoryPage";
import { BookingFilters, Pagination, useListPagination } from "../components/ListControls";
import { useChatRealtime } from "../api/chatRealtime";
import type {
  AccountProfile,
  AccountProfileUpdateRequest,
  FavoriteResponse,
  FavoriteTargetType,
} from "../api/accountApi";
import { useAuth } from "../auth/AuthProvider";
import avatarDefault from "../images/avatar-default.png";
import { ChatList } from "./chat/ChatsPage";
import { ChatConversation } from "./chat/ChatPage";
import { PhotoPreview } from "../components/PhotoPreview";
import "./ProfilePage.css";

type ProfileSection = "overview" | "messages" | "personal" | "orders" | "favorites" | "instructor" | "security" | "notifications" | "settings";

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

const sectionItems = [
  { id: "overview", title: "Мой профиль", Icon: FiUser },
  { id: "messages", title: "Сообщения", Icon: FiMessageCircle },
  { id: "personal", title: "Личные данные", Icon: FiFileText },
  { id: "orders", title: "Мои заказы", Icon: FiClipboard },
  { id: "favorites", title: "Избранное", Icon: FiHeart },
  { id: "instructor", title: "Партнёрство", Icon: FiBriefcase },
  { id: "settings", title: "Настройки", Icon: FiSettings },
  { id: "security", title: "Безопасность", Icon: FiShield },
] as const;

function profileSection(search: string): ProfileSection {
  const tab = new URLSearchParams(search).get("tab");
  return tab === "notifications" || sectionItems.some(item => item.id === tab) ? tab as ProfileSection : "overview";
}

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
  return name || "Пользователь";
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

  if (item.targetType === "INSTRUCTOR") return `/services/instructors/${item.targetId}`;
  if (item.targetType === "ACCOMMODATION") return `/services/accommodation/${item.targetId}`;
  const resource = resourceMap[item.targetType];
  return resource ? `/services/${resource}?item=${item.targetId}` : "/services";
}

export function ProfilePage() {
  const { soundEnabled, toggleSound, unreadCount } = useChatRealtime();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin, logout } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const section = profileSection(location.search);
  const selectedChat = Number(new URLSearchParams(location.search).get("chat"));
  function setSection(next: ProfileSection) {
    navigate(next === "overview" ? "/profile" : `/profile?tab=${next}`);
  }
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [favoritesError, setFavoritesError] = useState<string | null>(null);
  const accountRequest = useRef<AbortController | null>(null);
  const favoritesRequest = useRef<AbortController | null>(null);
  const [orderFilter, setOrderFilter] = useState<string>(() => new URLSearchParams(location.search).get("filter") === "COMPLETION" ? "COMPLETION" : "ALL");
  const [orderType, setOrderType] = useState("INSTRUCTOR");
  const [favoriteFilter, setFavoriteFilter] = useState<"ALL" | FavoriteTargetType>("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [securityAction, setSecurityAction] = useState<"email" | "phone" | "password" | "verify-email" | "verify-phone" | null>(null);
  const [smsAvailable, setSmsAvailable] = useState<boolean | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [instructorStatus, setInstructorStatus] = useState<string | null>(null);
  const [instructorStatusLoading, setInstructorStatusLoading] = useState(true);
  const [instructorStatusError, setInstructorStatusError] = useState(false);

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
    return () => accountRequest.current?.abort();
  }, []);

  async function loadAccount() {
    accountRequest.current?.abort();
    const controller = new AbortController();
    accountRequest.current = controller;
    setLoading(true);
    setError(null);

    try {
      const data = await accountApi.getProfile(controller.signal);
      if (controller.signal.aborted) return;
      setProfile(data);
      setProfileForm(toProfileForm(data));
    } catch (err) {
      if (!controller.signal.aborted) setError(getErrorMessage(err));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  async function loadFavorites() {
    favoritesRequest.current?.abort();
    const controller = new AbortController();
    favoritesRequest.current = controller;
    setFavoritesLoading(true);
    setFavoritesError(null);
    try {
      const data = await accountApi.getFavorites(undefined, controller.signal);
      if (!controller.signal.aborted) setFavorites(data);
    } catch (err) {
      if (!controller.signal.aborted) setFavoritesError(getErrorMessage(err));
    } finally {
      if (!controller.signal.aborted) setFavoritesLoading(false);
    }
  }

  const profileId = profile?.id;
  useEffect(() => {
    if (profileId == null) return;
    const controller = new AbortController();
    const { signal } = controller;

    void loadFavorites();
    setSmsAvailable(null);
    void accountApi.phoneVerificationAvailable(signal)
      .then(value => { if (!signal.aborted) setSmsAvailable(value); })
      .catch(() => { if (!signal.aborted) setSmsAvailable(false); });

    setInstructorStatusLoading(true);
    setInstructorStatusError(false);
    void instructorApi.me(signal)
      .then(application => { if (!signal.aborted) setInstructorStatus(application?.verificationStatus ?? null); })
      .catch(() => {
        if (!signal.aborted) {
          setInstructorStatus(null);
          setInstructorStatusError(true);
        }
      })
      .finally(() => { if (!signal.aborted) setInstructorStatusLoading(false); });

    return () => {
      controller.abort();
      favoritesRequest.current?.abort();
    };
  }, [profileId]);

  const [requestedOrderPage, setRequestedOrderPage] = useState(0);
  const [targetBooking, setTargetBooking] = useState(() => Number(window.location.hash.match(/^#booking-(\d+)$/)?.[1]) || undefined);
  const targetScrolled = useRef(false);
  const history = useHistoryPage(false, profileId != null, orderFilter, requestedOrderPage, targetBooking, orderType, section === "orders");
  const orderPage = history.data;
  useEffect(() => {
    const id = Number(location.hash.match(/^#booking-(\d+)$/)?.[1]) || undefined;
    if (id) { setOrderType("INSTRUCTOR"); setOrderFilter("ALL"); setTargetBooking(id); targetScrolled.current = false; }
    else if (new URLSearchParams(location.search).get("filter") === "COMPLETION") { setOrderType("INSTRUCTOR"); setOrderFilter("COMPLETION"); setTargetBooking(undefined); setRequestedOrderPage(0); }
    else { setTargetBooking(undefined); targetScrolled.current = false; }
  }, [location.hash, location.search]);
  const setOrderPage = (page: number) => { setTargetBooking(undefined); setRequestedOrderPage(page); };
  useEffect(() => {
    if (section === "orders" && targetBooking && !targetScrolled.current && !history.loading) {
      const target = document.getElementById(`booking-${targetBooking}`);
      if (target) { target.scrollIntoView({ block: "center" }); targetScrolled.current = true; }
    }
  }, [section, targetBooking, orderPage, history.loading]);

  const filteredFavorites = useMemo(
    () => (favoriteFilter === "ALL" ? favorites : favorites.filter((item) => item.targetType === favoriteFilter)),
    [favorites, favoriteFilter],
  );
  const favoritePage = useListPagination(filteredFavorites, favoriteFilter, 20);

  function resetSecurityForms() {
    setEmailStep("request");
    setNewEmail("");
    setEmailPassword("");
    setEmailCode("");
    setPhoneStep("request");
    setNewPhone("");
    setPhonePassword("");
    setPhoneCode("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  function selectSecurityAction(action: typeof securityAction) {
    resetSecurityForms();
    setError(null);
    setNotice(null);
    setSecurityAction(action);
    if (action === "verify-phone") setNewPhone(profile?.phoneNumber ?? "");
  }

  function openContactVerification(action: "verify-email" | "verify-phone" | "phone") {
    setSection("security");
    selectSecurityAction(action);
  }

  useEffect(() => {
    if (section !== "security") {
      setSecurityAction(null);
      resetSecurityForms();
    }
    if (section !== "overview") setAvatarPickerOpen(false);
  }, [section]);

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
      window.dispatchEvent(new Event("tripzon:profile-updated"));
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
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice(null);
      setError("Выберите изображение JPG, PNG или WEBP размером до 5 МБ.");
      return;
    }

    setAvatarPickerOpen(false);
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const updated = await accountApi.uploadAvatar(file);
      setProfile(updated);
      window.dispatchEvent(new Event("tripzon:profile-updated"));
      setProfileForm(toProfileForm(updated));
      setNotice("Фотография профиля обновлена");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAvatar() {
    if (saving || !window.confirm("Удалить фотографию профиля?")) return;
    setSaving(true);
    setNotice(null);
    setError(null);

    try {
      const updated = await accountApi.deleteAvatar();
      setProfile(updated);
      window.dispatchEvent(new Event("tripzon:profile-updated"));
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
      setEmailPassword("");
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
      window.dispatchEvent(new Event("tripzon:profile-updated"));
      setProfileForm(toProfileForm(updated));
      setNewEmail("");
      setEmailPassword("");
      setEmailCode("");
      setEmailStep("request");
      setSecurityAction(null);
      setNotice("Email успешно изменён");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleCurrentEmailRequest() {
    if (!profile || profile.emailVerified) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await authApi.resendConfirmationCode({ email: profile.email });
      setEmailCode("");
      setEmailStep("confirm");
      setNotice("Код отправлен на ваш email");
    } catch (err) {
      if (typeof err === "object" && err !== null && "retryAfter" in err) setEmailStep("confirm");
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleCurrentEmailConfirm(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await authApi.confirmEmail({ email: profile.email, code: emailCode });
      const updated = await accountApi.getProfile();
      setProfile(updated);
      setProfileForm(toProfileForm(updated));
      window.dispatchEvent(new Event("tripzon:profile-updated"));
      resetSecurityForms();
      setSecurityAction(null);
      setNotice("Email подтверждён");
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
      setPhonePassword("");
      setPhoneStep("confirm");
      setNotice("Код подтверждения отправлен по SMS");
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
      window.dispatchEvent(new Event("tripzon:profile-updated"));
      setProfileForm(toProfileForm(updated));
      setNewPhone("");
      setPhonePassword("");
      setPhoneCode("");
      setPhoneStep("request");
      setSecurityAction(null);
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
      setSecurityAction(null);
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
        <h1>Личный кабинет</h1>
      </header>

      {notice ? <div className="profile-alert profile-alert-success">{notice}</div> : null}
      {error ? <div className="profile-alert profile-alert-error">{error}</div> : null}

      <div className="profile-layout">
        <aside className="profile-sidebar">
          <nav className="profile-nav" aria-label="Навигация личного кабинета">
            {sectionItems.map((item) => {
              const id = item.id;
              return (
              <button
                type="button"
                key={item.id}
                className={section === item.id || item.id === "settings" && section === "notifications" ? "profile-nav-item is-active" : "profile-nav-item"}
                onClick={() => {
                  setSection(id);
                  setError(null);
                  setNotice(null);
                }}
              >
                <item.Icon className="profile-nav-icon" aria-hidden="true"/>
                <span className="profile-nav-label">{item.title}</span>
                {item.id === "messages" && unreadCount > 0 && <span className="chat-global-badge profile-message-count" aria-label={`Непрочитанных сообщений: ${unreadCount}`}>{unreadCount > 99 ? "99+" : unreadCount}</span>}
                {item.id === "instructor" && instructorStatus && ["REJECTED","SUSPENDED"].includes(instructorStatus) ? <span className="profile-nav-count">!</span> : null}
                {item.id === "orders" && (orderPage.counts.TOTAL_ALL_TYPES || 0) > 0 && <span className="profile-nav-count">{orderPage.counts.TOTAL_ALL_TYPES}</span>}
                {item.id === "favorites" && favorites.length > 0 ? <span className="profile-nav-count">{favorites.length}</span> : null}
              </button>
            ); })}
            {profile.roles?.some(r => r.replace(/^ROLE_/, "") === "INSTRUCTOR") && <Link to="/instructor-account" className="profile-nav-item profile-nav-cabinet"><MdMeetingRoom size={20}/> Кабинет инструктора <FiChevronRight className="profile-nav-arrow" size={15}/></Link>}
          </nav>

          <div className="profile-sidebar-footer">
            {isAdmin ? <Link to="/admin" className="profile-side-link">Админ-панель</Link> : null}
            <Link to="/services" className="profile-side-link">Каталог услуг</Link><Link to="/support" className="profile-side-link">Поддержка Tripzon</Link>
            <button type="button" className="profile-logout" onClick={logout}>Выйти из аккаунта</button>
          </div>
        </aside>

        <main className="profile-content">
          {section === "overview" ? (
            <div className="profile-section-stack">
              <section className="profile-hero-card">
                <div className="profile-avatar-wrap">
                  {profile.avatarUrl ? <PhotoPreview className="profile-avatar" src={avatarSrc} alt="Фото профиля"/> : <img className="profile-avatar" src={avatarSrc} alt="Фото профиля"/>}
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleAvatarChange} />
                  <div className="profile-avatar-actions">
                    <button type="button" className="btn btn-primary" disabled={saving} aria-expanded={avatarPickerOpen} onClick={() => setAvatarPickerOpen(v => !v)}><FiCamera size={14}/> Изменить фото</button>
                    {profile.avatarUrl ? <button type="button" className="profile-avatar-remove" disabled={saving} onClick={() => void handleDeleteAvatar()}>Удалить фото</button> : null}
                  </div>
                  {avatarPickerOpen && <div className="profile-avatar-picker"><small>JPG, PNG или WEBP, до 5 МБ</small><button type="button" className="btn" disabled={saving} onClick={() => fileInputRef.current?.click()}>Выбрать файл</button></div>}
                </div>
                <div className="profile-identity">
                  <div className="profile-identity-title"><h2>{getDisplayName(profile)}</h2></div>
                  <div className="profile-verifications">
                    <span className={`verification-chip ${profile.status === "ACTIVE" ? "is-ok" : ""}`}><FiUser size={14}/>{profile.status === "ACTIVE" ? "Активный аккаунт" : profile.status || "Аккаунт"}</span>
                  </div>
                  <dl className="profile-identity-details">
                    <div><FiMapPin size={16}/><div><dt>Город</dt><dd>{profile.location || "Не указан"}</dd></div></div>
                    <div><FiCalendar size={16}/><div><dt>Дата регистрации</dt><dd>{formatDate(profile.createdAt)}</dd></div></div>
                  </dl>
                </div>
                <button type="button" className="profile-hero-favorites" onClick={() => setSection("favorites")}>
                  <span><FiHeart size={20}/> Избранное</span>
                  <strong>{favoritesLoading || favoritesError ? "—" : favorites.length}</strong>
                  <small>Места и услуги <FiChevronRight size={14}/></small>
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
                  <div className="profile-info-item">
                    <span>Email</span>
                    <strong>{profile.email}</strong>
                    <span className={`profile-contact-status ${profile.emailVerified ? "is-verified" : "is-unverified"}`}>
                      {profile.emailVerified ? <FiCheck size={15}/> : <FiAlertCircle size={15}/>}
                      {profile.emailVerified ? "Email подтверждён" : "Email не подтверждён"}
                    </span>
                    {!profile.emailVerified && <button type="button" className="btn profile-contact-action" onClick={() => openContactVerification("verify-email")}>Подтвердить email</button>}
                  </div>
                  <div className="profile-info-item">
                    <span>Телефон</span>
                    <strong>{profile.phoneNumber || "Не указан"}</strong>
                    <span className={`profile-contact-status ${profile.phoneNumber && profile.phoneVerified ? "is-verified" : "is-unverified"}`}>
                      {profile.phoneNumber && profile.phoneVerified ? <FiCheck size={15}/> : <FiAlertCircle size={15}/>}
                      {profile.phoneNumber ? (profile.phoneVerified ? "Телефон подтверждён" : "Телефон не подтверждён") : "Добавьте номер телефона"}
                    </span>
                    {(!profile.phoneNumber || !profile.phoneVerified) && <><button type="button" className="btn profile-contact-action" disabled={smsAvailable !== true} onClick={() => openContactVerification(profile.phoneNumber ? "verify-phone" : "phone")}>{profile.phoneNumber ? "Подтвердить телефон" : "Добавить номер"}</button>{smsAvailable !== true && <small className="profile-sms-hint">{smsAvailable === null ? "Проверяем доступность SMS…" : "SMS-подтверждение пока недоступно."}</small>}</>}
                  </div>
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
                  <label><span>Город</span><input value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} placeholder="Например, Москва" /></label>
                  <label><span>Язык</span><select value={profileForm.locale} onChange={(e) => setProfileForm({ ...profileForm, locale: e.target.value })}><option value="ru-RU">Русский</option><option value="en-US">English</option></select></label>
                  
                </div>
                <div className="profile-form-footer">
                  <span>Возраст: {profile.age || "—"}</span>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Сохраняем…" : "Сохранить изменения"}</button>
                </div>
              </form>
            </section>
          ) : null}

          {section === "messages" && <section className="profile-panel profile-messages-panel">
              <div className="profile-panel-heading"><h2>Сообщения</h2></div>
              {Number.isSafeInteger(selectedChat) && selectedChat > 0 ? <ChatConversation key={selectedChat} cid={selectedChat} embedded/> : <ChatList embedded/>}
          </section>}

          {section === "orders" ? (
            <section className="profile-panel">
              <div className="profile-panel-heading profile-panel-heading-row">
                <div><span className="profile-section-kicker">История</span><h2>Мои заказы</h2><p>Все заявки, бронирования и покупки Tripzon.</p></div>
                <span className="profile-total-label">В разделе: {orderPage.counts.ALL || 0}</span>
              </div>

              <div className="profile-order-filters">
                <label>Тип услуги<select className="input" value={orderType} onChange={event => { setOrderType(event.target.value); setOrderFilter("ALL"); setOrderPage(0); }}>
                  {[["INSTRUCTOR", "Инструкторы"], ["ACCOMMODATION", "Жильё"], ["ACTIVITY", "Активности"], ["OTHER", "Другие услуги"]].map(([value, label]) => <option key={value} value={value}>{label} ({orderPage.counts[`TYPE_${value}`] || 0})</option>)}
                </select></label>
                <BookingFilters select general={orderType !== "INSTRUCTOR"} value={orderFilter} onChange={value => { setOrderFilter(value); setOrderPage(0); }}/>
              </div>
              {history.error && <p className="im-error" role="alert">{history.error}</p>}
              {history.loading ? <p>Загрузка заказов…</p> : !orderPage.items.length ? <div className="profile-empty"><h3>Заказов по этому фильтру нет</h3><Link to="/services" className="btn">Перейти в каталог</Link></div> : <div className="order-list">
                {orderPage.items.map(item => {
                  if (item.kind === "booking") { const b = item.booking; return <article id={`booking-${b.id}`} className={`order-card instructor-order-card tz-booking-${b.status.toLowerCase()}`} key={`instructor-${b.id}`}>
                  <div className="order-card-top">
                    <div><h3 className="instructor-order-title"><Link to={`/services/instructors/${b.instructorId}`}>{b.instructorName || `Инструктор #${b.instructorId}`}</Link></h3><b>{b.serviceName} · заявка #{b.id}</b><p>{bookingTime(b.startAt)} — {bookingTime(b.endAt)}</p></div>
                    <div className="order-statuses"><span className={`status-badge booking-status-${b.status.toLowerCase()}`}>{bookingStatusLabel(b.status)}</span><span className="payment-badge">{paymentStatusLabel(b.paymentStatus)}</span></div>{b.cancellationReason && <p className="help">Причина отмены: {b.cancellationReason}</p>}
                  </div>
                  <div className="order-card-details">
                    <div><span>Участников</span><strong>{b.participantsCount}</strong></div>
                    <div><span>Стоимость занятия</span><strong>{formatMoney(b.totalAmount, b.currency)}</strong></div>
                    <div><span>Бронь ({b.bookingFeePercent}%)</span><strong>{formatMoney(b.bookingFeeAmount, b.currency)}</strong></div>
                  </div>
                  <div className="booking-order-actions">
                    {b.status === "PENDING_PAYMENT" && <Link className="btn btn-primary" to={`/instructor-bookings/${b.id}/payment`}>Оплатить бронь</Link>}
                    {b.status === "PENDING_INSTRUCTOR" && <span>Ожидается ответ инструктора</span>}
                    {b.conversationId && <Link className="btn" to={`/profile?tab=messages&chat=${b.conversationId}`} state={{ returnTo: `/profile?tab=orders#booking-${b.id}` }}>История переписки</Link>}
                    <BookingCompletionActions booking={b} role="customer" onUpdate={() => void history.refresh()}/>
                  </div>
                </article>; }
                  const order = item.order; return <article className="order-card" key={`order-${order.id}`}>
                      <div className="order-card-top">
                        <div><span className="order-number">Заказ {order.orderNumber}</span><h3>{order.targetId != null && order.targetType === "ACCOMMODATION" ? <Link to={`/services/accommodation/${order.targetId}`}>{order.title}</Link> : order.targetId != null && order.targetType === "INSTRUCTOR" ? <Link to={`/services/instructors/${order.targetId}`}>{order.title}</Link> : order.targetId != null && order.targetType === "ACTIVITY" ? <Link to={`/services/activities?item=${order.targetId}`}>{order.title}</Link> : order.title}</h3><p>{formatDateTime(order.createdAt)}</p></div>
                        <div className="order-statuses"><span className={`status-badge status-${order.status.toLowerCase()}`}>{orderStatusLabels[order.status] ?? order.status}</span><span className={`payment-badge payment-${order.paymentStatus.toLowerCase()}`}>{paymentStatusLabels[order.paymentStatus] ?? order.paymentStatus}</span></div>
                      </div>
                      <div className="order-card-details">
                        <div><span>Количество</span><strong>{order.quantity}</strong></div>
                        <div><span>Цена</span><strong>{formatMoney(order.unitPrice, order.currency)}</strong></div>
                        <div><span>Итого</span><strong>{formatMoney(order.totalAmount, order.currency)}</strong></div>
                      </div>
                      {order.comment ? <p className="order-comment">{order.comment}</p> : null}
                    </article>;
                })}
              </div>}
              <Pagination current={orderPage.page} total={orderPage.totalPages} setPage={setOrderPage}/>
            </section>
          ) : null}

          {section === "favorites" ? (
            <section className="profile-panel">
              <div className="profile-panel-heading profile-panel-heading-row">
                <div><span className="profile-section-kicker">Сохранённое</span><h2>Избранное</h2><p>Места и услуги, к которым вы хотите вернуться.</p></div>
                <span className="profile-total-label">Всего: {favoritesLoading || favoritesError ? "—" : favorites.length}</span>
              </div>

              <div className="profile-filter-row">
                <button type="button" className={favoriteFilter === "ALL" ? "profile-filter is-active" : "profile-filter"} onClick={() => setFavoriteFilter("ALL")}>Все</button>
                {Array.from(new Set(favorites.map((item) => item.targetType))).map((type) => (
                  <button key={type} type="button" className={favoriteFilter === type ? "profile-filter is-active" : "profile-filter"} onClick={() => setFavoriteFilter(type)}>{favoriteLabels[type]}</button>
                ))}
              </div>

              {favoritesLoading ? <p role="status">Загружаем избранное…</p> : favoritesError ? (
                <div className="profile-empty">
                  <p role="alert">{favoritesError}</p>
                  <button type="button" className="btn btn-primary" onClick={() => void loadFavorites()}>Повторить</button>
                </div>
              ) : filteredFavorites.length === 0 ? (
                <div className="profile-empty"><div className="profile-empty-icon">♡</div><h3>Здесь пока пусто</h3><p>Отмечайте понравившиеся места и услуги сердечком — они будут храниться здесь.</p><Link to="/services" className="btn btn-primary">Найти интересное</Link></div>
              ) : (
                <div className="favorite-grid">
                  {favoritePage.items.map((item) => (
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
              {!favoritesLoading && !favoritesError && <Pagination current={favoritePage.current} total={favoritePage.total} setPage={favoritePage.setPage}/>}
            </section>
          ) : null}

          {section === "settings" && <section className="profile-panel tz-settings-panel">
            <div className="profile-panel-heading"><div><h2>Настройки</h2><p>Управляйте уведомлениями и возможностями вашего аккаунта.</p></div></div>
            <button type="button" className="tz-settings-row" onClick={() => setSection("notifications")}><FiBell size={22}/><span><b>Уведомления</b><small>Выберите, какие события получать на почту.</small></span><FiChevronRight/></button>
            <label className="tz-settings-row">{soundEnabled ? <FiVolume2 size={22}/> : <FiVolumeX size={22}/>}<span><b>Звуковые уведомления</b><small>{soundEnabled ? "Звук включён" : "Звук отключён"}</small></span><input type="checkbox" role="switch" aria-label="Звуковые уведомления" checked={soundEnabled} onChange={toggleSound}/></label>

            <Link className="tz-settings-row" to="/support"><FiHelpCircle size={22}/><span><b>Поддержка Tripzon</b><small>Помощь и обратная связь.</small></span><FiChevronRight/></Link>
          </section>}
          {section === "instructor" ? (
            <section className="card profile-card">
              <h2>Партнёрство с Tripzon</h2><p>Предоставляйте свои услуги, находите новых клиентов и развивайте своё дело вместе с Tripzon.</p><div className="tz-connect-card"><h3>Инструктор</h3>
              <p className="help">{instructorStatusLoading ? "Проверяем статус кабинета инструктора…" : instructorStatusError ? "Не удалось проверить статус. Откройте кабинет инструктора, чтобы продолжить." : instructorStatus === "PENDING_VERIFICATION" ? "Заявка отправлена и ожидает проверки администратора." : instructorStatus === "REJECTED" ? "Заявка отклонена. Откройте её, чтобы увидеть причину, исправить данные и отправить повторно." : profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? "Профиль подтверждён. Здесь доступны услуги, расписание и работа с бронированиями." : "Заполните профиль и данные для проверки. Кабинет инструктора появится только после подтверждения администратором."}</p>
              <Link className="btn btn-primary" to="/instructor-account">{profile.roles?.some((r) => r.replace(/^ROLE_/, "") === "INSTRUCTOR") ? "Открыть кабинет инструктора" : instructorStatusLoading || instructorStatusError ? "Открыть кабинет инструктора" : instructorStatus ? "Открыть заявку" : "Подать заявку"}</Link></div><div className="tz-connect-card"><h3>Владелец жилья</h3><p>Размещение жилья и управление бронированиями. Подключение кабинета пока недоступно.</p></div><div className="tz-connect-card"><h3>Прокат снаряжения</h3><p>Размещение предложений по прокату и управление заказами. Подключение планируется.</p></div><div className="tz-connect-card"><h3>Экскурсии и активности</h3><p>Публикация программ и управление заявками участников. Подключение планируется.</p></div><div className="tz-connect-card"><h3>Трансфер</h3><p>Предложения перевозок и управление заказами. Подключение планируется.</p></div><div className="tz-connect-card"><h3>Заведения питания</h3><p>Размещение кафе и ресторанов, описание услуг для гостей. Подключение пока недоступно.</p></div><div className="tz-connect-card"><h3>Организатор мероприятий</h3><p>Публикация мероприятий и работа с участниками. Подключение пока недоступно.</p></div><div className="tz-connect-card"><h3>Нужна помощь?</h3><p>Уточните условия подключения в службе поддержки Tripzon.</p><Link className="btn" to="/support">Обратиться в поддержку</Link></div>
            </section>
          ) : null}

          {section === "notifications" && <div className="profile-section-stack"><button type="button" className="btn tz-settings-back" onClick={() => setSection("settings")}>← Настройки</button><NotificationSettingsPanel/></div>}
          {section === "security" ? (
            <div className="profile-section-stack">
              <section className="profile-panel">
                <div className="profile-panel-heading"><div><span className="profile-section-kicker">Контакты</span><h2>Email</h2><p>Текущий адрес: <strong>{profile.email}</strong></p></div><span className={profile.emailVerified ? "verification-chip is-ok" : "verification-chip"}>{profile.emailVerified ? "Подтверждён" : "Не подтверждён"}</span></div>
                {securityAction === "verify-email" ? (
                  <div className="profile-contact-verification">
                    <p className="security-hint">Подтвердите текущий адрес <strong>{profile.email}</strong>. Менять его не требуется.</p>
                    {emailStep === "confirm" && <form className="security-form" onSubmit={handleCurrentEmailConfirm}><label><span>Код подтверждения</span><input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={emailCode} onChange={e => setEmailCode(e.target.value.replace(/\D/g, ""))} placeholder="000000"/></label><div className="security-actions"><button className="btn btn-primary" disabled={saving || emailCode.length !== 6}>Подтвердить email</button></div></form>}
                    <div className="security-actions"><button type="button" className="btn" disabled={saving} onClick={() => void handleCurrentEmailRequest()}>{emailStep === "confirm" ? "Отправить код повторно" : "Отправить код"}</button><button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction(null)}>Отмена</button></div>
                  </div>
                ) : securityAction !== "email" ? <div className="security-actions">{!profile.emailVerified && <button type="button" className="btn btn-primary" disabled={saving} onClick={() => selectSecurityAction("verify-email")}>Подтвердить email</button>}<button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction("email")}>Изменить email</button></div> : emailStep === "request" ? (
                  <form className="security-form" name="change-account-email" autoComplete="off" onSubmit={handleEmailRequest}>
                    <label><span>Новый email</span><input name="replacement-email" type="email" autoComplete="off" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="name@example.com" /></label>
                    <label><span>Текущий пароль</span><input name="email-change-current-password" type="password" required value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} autoComplete="current-password" /></label>
                    <div className="security-actions"><button className="btn btn-primary" disabled={saving}>Отправить код</button><button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction(null)}>Отмена</button></div>
                  </form>
                ) : (
                  <form className="security-form" autoComplete="off" onSubmit={handleEmailConfirm}><p className="security-hint">Введите 6-значный код, отправленный на <strong>{newEmail}</strong>.</p><label><span>Код подтверждения</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={emailCode} onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /></label><div className="security-actions"><button className="btn btn-primary" disabled={saving}>Подтвердить email</button><button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction(null)}>Отмена</button></div></form>
                )}
              </section>
              <section className="profile-panel">
                <div className="profile-panel-heading"><div><span className="profile-section-kicker">Контакты</span><h2>Телефон</h2><p>Текущий номер: <strong>{profile.phoneNumber || "не указан"}</strong></p></div><span className={profile.phoneVerified ? "verification-chip is-ok" : "verification-chip"}>{profile.phoneVerified ? "Подтверждён" : "Не подтверждён"}</span></div>
                {smsAvailable !== true ? <p className="security-hint">{smsAvailable === null ? "Проверяем доступность SMS…" : "SMS-подтверждение и изменение номера пока недоступны. Обратитесь в поддержку Tripzon."}</p> : securityAction !== "phone" && securityAction !== "verify-phone" ? <div className="security-actions">{profile.phoneNumber && !profile.phoneVerified && <button type="button" className="btn btn-primary" disabled={saving} onClick={() => selectSecurityAction("verify-phone")}>Подтвердить телефон</button>}<button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction("phone")}>{profile.phoneNumber ? "Изменить номер" : "Добавить номер"}</button></div> : phoneStep === "request" ? (
                  <form className="security-form" name="change-account-phone" autoComplete="off" onSubmit={handlePhoneRequest}>
                    <label><span>{securityAction === "verify-phone" ? "Текущий номер" : "Новый номер"}</span><input name="replacement-phone" type="tel" autoComplete="off" required readOnly={securityAction === "verify-phone"} value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+79281234567" /></label>
                    <label><span>Текущий пароль</span><input name="phone-change-current-password" type="password" required value={phonePassword} onChange={(e) => setPhonePassword(e.target.value)} autoComplete="current-password" /></label>
                    <div className="security-actions"><button className="btn btn-primary" disabled={saving}>Отправить код</button><button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction(null)}>Отмена</button></div>
                  </form>
                ) : (
                  <form className="security-form" autoComplete="off" onSubmit={handlePhoneConfirm}><p className="security-hint">Введите код подтверждения для номера <strong>{newPhone}</strong>.</p><label><span>Код подтверждения</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={phoneCode} onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /></label><div className="security-actions"><button className="btn btn-primary" disabled={saving || phoneCode.length !== 6}>Подтвердить номер</button><button type="button" className="btn" disabled={saving} onClick={() => { setPhoneStep("request"); setPhoneCode(""); setNotice(null); setError(null); }}>Запросить новый код</button><button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction(null)}>Отмена</button></div></form>
                )}
              </section>
              <section className="profile-panel">
                <div className="profile-panel-heading"><div><span className="profile-section-kicker">Безопасность</span><h2>Изменить пароль</h2><p>Используйте пароль не короче 8 символов, содержащий буквы и цифры.</p></div></div>
                {securityAction !== "password" ? <button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction("password")}>Изменить пароль</button> : (
                  <form className="security-form security-form-password" name="change-account-password" onSubmit={handlePasswordChange}>
                    <label><span>Текущий пароль</span><input name="password-change-current" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" /></label>
                    <label><span>Новый пароль</span><input name="password-change-new" type="password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
                    <label><span>Повторите новый пароль</span><input name="password-change-confirm" type="password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></label>
                    <div className="security-actions"><button className="btn btn-primary" disabled={saving}>Изменить пароль</button><button type="button" className="btn" disabled={saving} onClick={() => selectSecurityAction(null)}>Отмена</button></div>
                  </form>
                )}
              </section>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
