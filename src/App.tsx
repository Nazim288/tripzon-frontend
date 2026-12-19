import React, { useState } from "react";
import { Routes, Route } from "react-router-dom";

import { HomePage } from "./pages/HomePage";
import { ServicesPage } from "./pages/ServicesPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ConfirmEmailPage } from "./pages/ConfirmEmailPage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { Navbar } from "./components/Navbar";
import { ContactsPage } from "./pages/ContactsPage";
import { MapPage } from "./pages/MapPage";
import { WeatherPage } from "./pages/WeatherPage";
import { Footer } from "./components/Footer";
import { CatalogResourcePage } from "./pages/services/CatalogResourcePage";
import { AdminInformationMapsPage } from "./pages/admin/AdminInformationMapsPage";
import { AdminResortsPage } from "./pages/admin/AdminResortsPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminAccessPage } from "./pages/admin/AdminAccessPage";
import { AdminPersonPage } from "./pages/admin/AdminPersonPage";
import { InstructorApplicationsPage } from "./pages/admin/InstructorApplicationsPage";
import { InstructorApplicationPage } from "./pages/admin/InstructorApplicationPage";
import { InstructorProfileChangesPage } from "./pages/admin/InstructorProfileChangesPage";
import { AdminResourceListPage } from "./pages/admin/AdminResourceListPage";
import { AdminResourceFormPage } from "./pages/admin/AdminResourceFormPage";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { AccommodationDetailPage } from "./pages/services/accommondation/AccommodationDetailPage";
import { AccommodationCatalogPage } from "./pages/services/accommondation/AccommodationCatalogPage";
import { AccommodationBookingPage } from "./pages/services/accommondation/AccommodationBookingPage";
import { InstructorCatalogPage } from "./pages/services/instructors/InstructorCatalogPage";
import { InstructorDetailPage } from "./pages/services/instructors/InstructorDetailPage";
import { InstructorPaymentPage } from "./pages/services/instructors/InstructorPaymentPage";
import { InstructorAccountPage } from "./pages/InstructorAccountPage";
import { ChatsPage } from "./pages/chat/ChatsPage";
import { ChatPage } from "./pages/chat/ChatPage";
import { InstructorReviewsPage } from "./pages/admin/InstructorReviewsPage";
import { SupportPanel } from "./components/SupportPanel";
import { MessageTemplatesPage } from "./pages/admin/MessageTemplatesPage";


export const LeftHeroContext = React.createContext<
  React.Dispatch<React.SetStateAction<React.ReactNode>>
>(() => null);

function App() {
  const [, setLeftHero] = useState<React.ReactNode>(null);

  return (
    <LeftHeroContext.Provider value={setLeftHero}>
      <div className="app-shell">
        <div className="bg-hero" />
        <div className="bg-overlay" />

        <Navbar />

        <div className="layout">
          <main className={"container layout-main"}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<ServicesPage />} />

              <Route
                path="/services/accommodation"
                element={<AccommodationCatalogPage />}
              />
              <Route path="/services/instructors" element={<InstructorCatalogPage />} />
              <Route path="/services/instructors/:id" element={<InstructorDetailPage />} />
              <Route
                path="/instructor-bookings/:id/payment"
                element={<ProtectedRoute><InstructorPaymentPage /></ProtectedRoute>}
              />
              <Route
                path="/instructor-account"
                element={<ProtectedRoute><InstructorAccountPage /></ProtectedRoute>}
              />
              <Route path="/support" element={<ProtectedRoute><SupportPanel /></ProtectedRoute>} />
              <Route path="/admin/information-maps" element={<ProtectedRoute requiredRole="ADMIN"><AdminInformationMapsPage /></ProtectedRoute>} />
              <Route path="/admin/resorts" element={<ProtectedRoute requiredRole="ADMIN"><AdminResortsPage /></ProtectedRoute>} />
              <Route path="/admin/support" element={<ProtectedRoute requiredRole="ADMIN"><SupportPanel admin /></ProtectedRoute>} />
              <Route path="/admin/users/:personId" element={<ProtectedRoute requiredRole="ADMIN"><AdminPersonPage /></ProtectedRoute>} />
              <Route path="/chats" element={<ProtectedRoute><ChatsPage /></ProtectedRoute>} />
              <Route path="/chat/:id" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
              <Route
                path="/services/:resourceKey"
                element={<CatalogResourcePage />}
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="ADMIN">
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/access"
                element={
                  <ProtectedRoute requiredRole="SUPER_ADMIN">
                    <AdminAccessPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/admin/instructor-applications" element={<ProtectedRoute requiredRole="ADMIN"><InstructorApplicationsPage /></ProtectedRoute>} />
              <Route path="/admin/instructor-applications/:id" element={<ProtectedRoute requiredRole="ADMIN"><InstructorApplicationPage /></ProtectedRoute>} />
              <Route path="/admin/instructor-profile-changes" element={<ProtectedRoute requiredRole="ADMIN"><InstructorProfileChangesPage /></ProtectedRoute>} />
              <Route path="/admin/instructor-reviews" element={<ProtectedRoute requiredRole="ADMIN"><InstructorReviewsPage /></ProtectedRoute>} />
              <Route path="/admin/message-templates" element={<ProtectedRoute requiredRole="ADMIN"><MessageTemplatesPage /></ProtectedRoute>} />
              <Route
                path="/admin/:resourceKey"
                element={
                  <ProtectedRoute requiredRole="ADMIN">
                    <AdminResourceListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/services/accommodation/:id"
                element={<AccommodationDetailPage />}
              />
              <Route
                path="/services/accommodation/:id/booking"
                element={<AccommodationBookingPage />}
              />
              <Route
                path="/admin/:resourceKey/new"
                element={
                  <ProtectedRoute requiredRole="ADMIN">
                    <AdminResourceFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/:resourceKey/:id"
                element={
                  <ProtectedRoute requiredRole="ADMIN">
                    <AdminResourceFormPage />
                  </ProtectedRoute>
                }
              />

              <Route path="/register" element={<RegisterPage />} />
              <Route path="/confirm-email" element={<ConfirmEmailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/weather" element={<WeatherPage />} />
            </Routes>
          </main>
        </div>

        <Footer />
      </div>
    </LeftHeroContext.Provider>
  );
}

export default App;
