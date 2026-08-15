import {
  Bell,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Link,
} from "react-router";

import useAuth from "../../hooks/useAuth";
import {
  supabase,
} from "../../lib/supabase";


export default function NotificationBell() {
  const { user } = useAuth();

  const [
    unreadCount,
    setUnreadCount,
  ] = useState(0);


  const loadUnreadCount =
    useCallback(async () => {
      if (
        !supabase ||
        !user?.id
      ) {
        setUnreadCount(0);
        return;
      }

      const {
        count,
        error,
      } = await supabase
        .from("notifications")
        .select(
          "id",
          {
            count: "exact",
            head: true,
          }
        )
        .eq(
          "user_id",
          user.id
        )
        .eq(
          "is_read",
          false
        );

      if (error) {
        console.error(
          "Notification count error:",
          error
        );

        return;
      }

      setUnreadCount(
        count || 0
      );
    }, [
      user?.id,
    ]);


  useEffect(() => {
    void loadUnreadCount();

    if (
      !supabase ||
      !user?.id
    ) {
      return undefined;
    }

    const channel =
      supabase
        .channel(
          `notifications-${user.id}`
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table:
              "notifications",
            filter:
              `user_id=eq.${user.id}`,
          },
          () => {
            void loadUnreadCount();
          }
        )
        .subscribe();


    return () => {
      void supabase.removeChannel(
        channel
      );
    };
  }, [
    user?.id,
    loadUnreadCount,
  ]);


  return (
    <Link
      to="/notifications"
      aria-label="Notifications"
      className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50"
    >
      <Bell size={18} />

      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
          {unreadCount > 99
            ? "99+"
            : unreadCount}
        </span>
      )}
    </Link>
  );
}
