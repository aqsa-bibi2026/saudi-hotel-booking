import {
  Bell,
  CheckCheck,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";
import {
  supabase,
} from "../../lib/supabase";


export default function NotificationsPage() {
  const {
    user,
    profile,
  } = useAuth();

  const [
    notifications,
    setNotifications,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    actionLoading,
    setActionLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");


  const dashboardType =
    profile?.role === "admin"
      ? "admin"
      : "owner";


  const loadNotifications =
    useCallback(async (
      showLoader = true
    ) => {
      if (
        !supabase ||
        !user?.id
      ) {
        setNotifications([]);
        setLoading(false);

        return;
      }

      if (showLoader) {
        setLoading(true);
      }

      setError("");

      const {
        data,
        error:
          loadError,
      } = await supabase
        .from("notifications")
        .select("*")
        .eq(
          "user_id",
          user.id
        )
        .order(
          "created_at",
          {
            ascending: false,
          }
        );

      if (loadError) {
        console.error(
          "Notifications load error:",
          loadError
        );

        setError(
          loadError.message ||
            "Unable to load notifications."
        );
      } else {
        setNotifications(
          data || []
        );
      }

      setLoading(false);
    }, [
      user?.id,
    ]);


  useEffect(() => {
    void loadNotifications();
  }, [
    loadNotifications,
  ]);


  const unreadCount =
    useMemo(
      () =>
        notifications.filter(
          (item) =>
            !item.is_read
        ).length,
      [
        notifications,
      ]
    );


  async function handleRefresh() {
    setRefreshing(true);

    await loadNotifications(
      false
    );

    setRefreshing(false);
  }


  async function markAsRead(
    notification
  ) {
    if (
      !supabase ||
      !user?.id ||
      notification.is_read
    ) {
      return;
    }

    const {
      error:
        updateError,
    } = await supabase
      .from("notifications")
      .update({
        is_read: true,
      })
      .eq(
        "id",
        notification.id
      )
      .eq(
        "user_id",
        user.id
      );

    if (updateError) {
      setError(
        updateError.message
      );

      return;
    }

    setNotifications(
      (current) =>
        current.map(
          (item) =>
            item.id ===
            notification.id
              ? {
                  ...item,
                  is_read: true,
                }
              : item
        )
    );
  }


  async function markAllAsRead() {
    if (
      !supabase ||
      !user?.id ||
      unreadCount === 0
    ) {
      return;
    }

    setActionLoading(true);
    setError("");

    const {
      error:
        updateError,
    } = await supabase
      .from("notifications")
      .update({
        is_read: true,
      })
      .eq(
        "user_id",
        user.id
      )
      .eq(
        "is_read",
        false
      );

    if (updateError) {
      setError(
        updateError.message
      );

      setActionLoading(false);

      return;
    }

    setNotifications(
      (current) =>
        current.map(
          (item) => ({
            ...item,
            is_read: true,
          })
        )
    );

    setActionLoading(false);
  }


  return (
    <DashboardLayout
      type={dashboardType}
    >
      <div className="mx-auto max-w-5xl pb-12">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <p
              className="text-sm font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              StaySaudi Updates
            </p>

            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Notifications
            </h1>

            <p className="mt-2 text-sm font-semibold text-gray-500">
              {unreadCount} unread notification
              {unreadCount === 1
                ? ""
                : "s"}
            </p>
          </div>


          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              onClick={
                handleRefresh
              }
              disabled={
                refreshing
              }
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-600"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>


            <button
              type="button"
              onClick={
                markAllAsRead
              }
              disabled={
                actionLoading ||
                unreadCount === 0
              }
              className="primary-btn disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck
                size={17}
                className="mr-2"
              />

              {actionLoading
                ? "Updating..."
                : "Mark All Read"}
            </button>

          </div>
        </div>


        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}


        {loading ? (
          <div className="mt-8 flex min-h-[300px] items-center justify-center rounded-[28px] border border-gray-100 bg-white shadow-sm">

            <div className="text-center">

              <Loader2
                size={34}
                className="mx-auto animate-spin"
                style={{
                  color:
                    "var(--primary)",
                }}
              />

              <p className="mt-4 text-sm font-bold text-gray-400">
                Loading notifications...
              </p>

            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="mt-8 rounded-[28px] border border-gray-100 bg-white p-12 text-center shadow-sm">

            <div
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{
                color:
                  "var(--primary)",
                backgroundColor:
                  "var(--primary-soft)",
              }}
            >
              <Bell
                size={28}
              />
            </div>

            <h2 className="mt-5 text-xl font-black text-gray-900">
              No Notifications
            </h2>

            <p className="mt-2 text-sm font-semibold text-gray-400">
              New platform updates will appear here.
            </p>

          </div>
        ) : (
          <div className="mt-8 space-y-4">

            {notifications.map(
              (notification) => (
                <button
                  type="button"
                  key={
                    notification.id
                  }
                  onClick={() =>
                    markAsRead(
                      notification
                    )
                  }
                  className={`w-full rounded-[22px] border p-5 text-left shadow-sm transition ${
                    notification.is_read
                      ? "border-gray-100 bg-white"
                      : "border-emerald-100 bg-emerald-50/60"
                  }`}
                >

                  <div className="flex items-start gap-4">

                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        color:
                          "var(--primary)",
                        backgroundColor:
                          "var(--primary-soft)",
                      }}
                    >
                      <Bell
                        size={19}
                      />
                    </div>


                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-start justify-between gap-3">

                        <div>

                          <h3 className="font-black text-gray-900">
                            {
                              notification.title
                            }
                          </h3>

                          <p className="mt-2 text-sm font-semibold leading-6 text-gray-600">
                            {
                              notification.message
                            }
                          </p>

                        </div>


                        {!notification.is_read && (
                          <span
                            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                "var(--primary)",
                            }}
                          />
                        )}

                      </div>


                      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-bold text-gray-400">

                        <span>
                          {formatDate(
                            notification.created_at
                          )}
                        </span>

                        {notification.type && (
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-[10px] font-black uppercase text-gray-500">
                            {
                              notification.type
                            }
                          </span>
                        )}

                        <span>
                          {notification.is_read
                            ? "Read"
                            : "Click to mark as read"}
                        </span>

                      </div>

                    </div>
                  </div>

                </button>
              )
            )}

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}


function formatDate(
  value
) {
  if (!value) {
    return "";
  }

  return new Date(
    value
  ).toLocaleString(
    "en-US",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}
