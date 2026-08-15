import {
  Navigate,
  Route,
  Routes,
} from "react-router";

import HomePage from "./pages/HomePage.jsx";
import HotelDetailsPage from "./pages/HotelDetailsPage.jsx";
import OwnerRegistrationPage from "./pages/OwnerRegistrationPage.jsx";

import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage.jsx";

import AdminDashboardPage from "./pages/admin/AdminDashboardPage.jsx";
import AdminAddHotelPage from "./pages/admin/AdminAddHotelPage.jsx";
import AdminCleaningPage from "./pages/admin/AdminCleaningPage.jsx";

import OwnerDashboardPage from "./pages/owner/OwnerDashboardPage.jsx";
import HotelProfilePage from "./pages/owner/HotelProfilePage.jsx";
import RoomsPage from "./pages/owner/RoomsPage.jsx";
import BookingsPage from "./pages/owner/BookingsPage.jsx";
import ReviewsPage from "./pages/owner/ReviewsPage.jsx";
import RevenuePage from "./pages/owner/RevenuePage.jsx";
import SettingsPage from "./pages/owner/SettingsPage.jsx";
import MediaPage from "./pages/owner/MediaPage.jsx";
import AvailabilityPage from "./pages/owner/AvailabilityPage.jsx";
import CleaningPage from "./pages/owner/CleaningPage.jsx";
import NotificationsPage from "./pages/owner/NotificationsPage.jsx";

import MyBookingsPage from "./pages/customer/MyBookingsPage.jsx";

import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import OwnerApprovedRoute from "./components/auth/OwnerApprovedRoute.jsx";

function ApprovedOwnerPage({ children }) {
  return (
    <ProtectedRoute
      allowedRoles={[
        "hotel_owner",
        "admin",
      ]}
    >
      <OwnerApprovedRoute>
        {children}
      </OwnerApprovedRoute>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<HomePage />}
      />

      <Route
        path="/hotel"
        element={<HotelDetailsPage />}
      />

      <Route
        path="/hotel/:hotelId"
        element={<HotelDetailsPage />}
      />

      <Route
        path="/login"
        element={<LoginPage />}
      />

      <Route
        path="/register"
        element={<RegisterPage />}
      />

      <Route
        path="/reset-password"
        element={<ResetPasswordPage />}
      />

      <Route
        path="/owner/register"
        element={<OwnerRegistrationPage />}
      />

      <Route
        path="/my-bookings"
        element={
          <ProtectedRoute
            allowedRoles={[
              "customer",
              "admin",
            ]}
          >
            <MyBookingsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/owner"
        element={
          <ProtectedRoute
            allowedRoles={[
              "hotel_owner",
              "admin",
            ]}
          >
            <OwnerDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/owner/profile"
        element={
          <ProtectedRoute
            allowedRoles={[
              "hotel_owner",
              "admin",
            ]}
          >
            <HotelProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/owner/rooms"
        element={
          <ApprovedOwnerPage>
            <RoomsPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/bookings"
        element={
          <ApprovedOwnerPage>
            <BookingsPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/reviews"
        element={
          <ApprovedOwnerPage>
            <ReviewsPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/revenue"
        element={
          <ApprovedOwnerPage>
            <RevenuePage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/settings"
        element={
          <ApprovedOwnerPage>
            <SettingsPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/media"
        element={
          <ApprovedOwnerPage>
            <MediaPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/availability"
        element={
          <ApprovedOwnerPage>
            <AvailabilityPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/owner/cleaning"
        element={
          <ApprovedOwnerPage>
            <CleaningPage />
          </ApprovedOwnerPage>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute
            allowedRoles={[
              "hotel_owner",
              "admin",
            ]}
          >
            <NotificationsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute
            allowedRoles={["admin"]}
          >
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/add-hotel"
        element={
          <ProtectedRoute
            allowedRoles={["admin"]}
          >
            <AdminAddHotelPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/cleaning"
        element={
          <ProtectedRoute
            allowedRoles={["admin"]}
          >
            <AdminCleaningPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />
    </Routes>
  );
}
