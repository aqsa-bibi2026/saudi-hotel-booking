import {
  Navigate,
} from "react-router";

import {
  useEffect,
  useState,
} from "react";

import useAuth from "../../hooks/useAuth";
import {
  isSupabaseConfigured,
  supabase,
} from "../../lib/supabase";

export default function OwnerApprovedRoute({
  children,
}) {
  const {
    user,
    profile,
  } = useAuth();

  const [checking, setChecking] =
    useState(true);

  const [allowed, setAllowed] =
    useState(false);

  useEffect(() => {
    let cancelled = false;

    async function checkHotelAccess() {
      if (
        profile?.role === "admin"
      ) {
        if (!cancelled) {
          setAllowed(true);
          setChecking(false);
        }
        return;
      }

      if (
        !isSupabaseConfigured ||
        !supabase ||
        !user?.id ||
        profile?.role !==
          "hotel_owner"
      ) {
        if (!cancelled) {
          setAllowed(false);
          setChecking(false);
        }
        return;
      }

      let query = supabase
        .from("hotels")
        .select(
          `
            id,
            owner_id,
            status,
            is_verified,
            created_at
          `
        );

      if (profile?.hotel_id) {
        query = query.eq(
          "id",
          profile.hotel_id
        );
      } else {
        query = query.eq(
          "owner_id",
          user.id
        );
      }

      const {
        data,
        error,
      } = await query
        .order("created_at", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (cancelled) {
        return;
      }

      if (error || !data) {
        if (error) {
          console.error(
            "Owner approval access check error:",
            error
          );
        }

        setAllowed(false);
        setChecking(false);
        return;
      }

      const approved =
        [
          "approved",
          "active",
        ].includes(
          data.status
        ) &&
        data.is_verified === true;

      setAllowed(approved);
      setChecking(false);
    }

    void checkHotelAccess();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.role,
    profile?.hotel_id,
  ]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm font-bold text-gray-500">
          Checking hotel approval...
        </p>
      </div>
    );
  }

  if (!allowed) {
    return (
      <Navigate
        to="/owner"
        replace
      />
    );
  }

  return children;
}
