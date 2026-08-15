import {
  Navigate,
  useLocation,
} from "react-router";

import useAuth from "../../hooks/useAuth";


export default function ProtectedRoute({
  children,
  allowedRoles = [],
}) {
  const location = useLocation();

  const {
    user,
    profile,
    loading,
  } = useAuth();


  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm font-bold text-gray-500">
          Loading...
        </p>
      </div>
    );
  }


  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }


  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm font-bold text-red-600">
          User profile could not be loaded.
        </p>
      </div>
    );
  }


  /*
   * Admin ko testing ke liye
   * owner aur admin dono dashboards
   * access karne denge.
   */
  const hasAccess =
    profile.role === "admin" ||
    allowedRoles.length === 0 ||
    allowedRoles.includes(
      profile.role
    );


  if (!hasAccess) {
    if (
      profile.role ===
      "hotel_owner"
    ) {
      return (
        <Navigate
          to="/owner"
          replace
        />
      );
    }


    return (
      <Navigate
        to="/"
        replace
      />
    );
  }


  return children;
}