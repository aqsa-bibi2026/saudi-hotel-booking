import {
  BedDouble,
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  Hotel,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Star,
  WalletCards,
  X,
} from "lucide-react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router";

import { useState } from "react";

import ThemeSwitcher from "../components/theme/ThemeSwitcher";
import NotificationBell from "../components/notifications/NotificationBell";
import useAuth from "../hooks/useAuth";


const ownerNavigation = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/owner",
    enabled: true,
  },
  {
    label: "Hotel Profile",
    icon: Hotel,
    path: "/owner/profile",
    enabled: true,
  },
  {
    label: "Rooms",
    icon: BedDouble,
    path: "/owner/rooms",
    enabled: true,
  },
  {
    label: "Bookings",
    icon: CalendarDays,
    path: "/owner/bookings",
    enabled: true,
  },
  {
    label: "Reviews",
    icon: Star,
    path: "/owner/reviews",
    enabled: true,
  },
  {
    label: "Revenue",
    icon: WalletCards,
    path: "/owner/revenue",
    enabled: true,
  },
  {
    label: "Media & Documents",
    icon: Images,
    path: "/owner/media",
    enabled: true,
  },
  {
    label: "Availability Calendar",
    icon: CalendarDays,
    path: "/owner/availability",
    enabled: true,
  },
  {
    label: "Cleaning Service",
    icon: Sparkles,
    path: "/owner/cleaning",
    enabled: true,
  },
  {
    label: "Settings",
    icon: Settings,
    path: "/owner/settings",
    enabled: true,
  },
];


const adminNavigation = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/admin",
    enabled: true,
  },
  {
    label: "Hotels",
    icon: Building2,
    path: "/admin",
    enabled: true,
  },
  {
    label: "Cleaning Management",
    icon: Sparkles,
    path: "/admin/cleaning",
    enabled: true,
  },
];


export default function DashboardLayout({
  children,
  type = "owner",
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    user,
    profile,
    signOut,
  } = useAuth();

  const [
    mobileOpen,
    setMobileOpen,
  ] = useState(false);


  const navigation =
    type === "admin"
      ? adminNavigation
      : ownerNavigation;


  const portalName =
    type === "admin"
      ? "Admin Portal"
      : "Partner Portal";


  const displayName =
    profile?.full_name ||
    user?.email?.split("@")[0] ||
    "StaySaudi User";


  const email =
    profile?.email ||
    user?.email ||
    "";


  const initials =
    displayName
      .split(" ")
      .map((word) =>
        word.charAt(0)
      )
      .join("")
      .slice(0, 2)
      .toUpperCase();


  async function handleLogout() {
    try {
      await signOut();

      navigate(
        "/login",
        {
          replace: true,
        }
      );
    } catch (error) {
      console.error(
        "Logout error:",
        error
      );
    }
  }


  return (
    <div className="min-h-screen bg-[#f7f9f8]">

      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[270px] flex-col border-r border-gray-100 bg-white lg:flex">

        <SidebarContent
          type={type}
          portalName={portalName}
          navigation={navigation}
          pathname={location.pathname}
          displayName={displayName}
          email={email}
          initials={initials}
          onLogout={handleLogout}
        />

      </aside>


      {mobileOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">

          <button
            type="button"
            aria-label="Close menu"
            onClick={() =>
              setMobileOpen(false)
            }
            className="absolute inset-0 bg-black/40"
          />


          <aside className="relative z-10 flex h-full w-[285px] flex-col bg-white shadow-2xl">

            <button
              type="button"
              onClick={() =>
                setMobileOpen(false)
              }
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600"
            >
              <X size={19} />
            </button>


            <SidebarContent
              type={type}
              portalName={portalName}
              navigation={navigation}
              pathname={location.pathname}
              displayName={displayName}
              email={email}
              initials={initials}
              onNavigate={() =>
                setMobileOpen(false)
              }
              onLogout={handleLogout}
            />

          </aside>

        </div>
      )}


      <div className="lg:pl-[270px]">

        <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">

          <div className="flex h-[76px] items-center justify-between px-5 sm:px-7 lg:px-8">

            <div className="flex items-center gap-4">

              <button
                type="button"
                onClick={() =>
                  setMobileOpen(true)
                }
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 lg:hidden"
              >
                <Menu size={20} />
              </button>


              <div>

                <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                  {type === "admin"
                    ? "Administration"
                    : "Hotel Owner Dashboard"}
                </p>


                <p className="mt-1 text-sm font-black text-gray-800">
                  {getPageTitle(
                    location.pathname,
                    type
                  )}
                </p>

              </div>

            </div>


            <div className="flex items-center gap-3">

              <ThemeSwitcher />


              <NotificationBell />


              <div className="hidden items-center gap-3 border-l border-gray-200 pl-4 sm:flex">

                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-black text-white"
                  style={{
                    backgroundColor:
                      "var(--primary)",
                  }}
                >
                  {initials}
                </div>


                <div className="max-w-[180px]">

                  <p className="truncate text-sm font-black text-gray-800">
                    {displayName}
                  </p>

                  <p className="truncate text-xs font-semibold text-gray-400">
                    {email}
                  </p>

                </div>

              </div>

            </div>

          </div>

        </header>


        <main className="px-5 py-7 sm:px-7 lg:px-8">
          {children}
        </main>

      </div>

    </div>
  );
}


function SidebarContent({
  type,
  portalName,
  navigation,
  pathname,
  displayName,
  email,
  initials,
  onNavigate,
  onLogout,
}) {
  return (
    <>

      <div className="border-b border-gray-100 px-6 py-6">

        <Link
          to={
            type === "admin"
              ? "/admin"
              : "/owner"
          }
          onClick={onNavigate}
          className="flex items-center gap-3"
        >

          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-white"
            style={{
              backgroundColor:
                "var(--primary)",
            }}
          >
            <Hotel size={22} />
          </div>


          <div>

            <p className="text-xl font-black tracking-tight text-gray-900">
              StaySaudi
            </p>

            <p className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-400">
              {portalName}
            </p>

          </div>

        </Link>

      </div>


      <div className="flex-1 overflow-y-auto px-4 py-6">

        <p className="px-3 text-[10px] font-black uppercase tracking-[0.16em] text-gray-400">
          Menu
        </p>


        <nav className="mt-4 space-y-1.5">

          {navigation.map(
            (item) => (
              <NavigationItem
                key={item.label}
                item={item}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            )
          )}

        </nav>

      </div>


      <div className="border-t border-gray-100 p-4">

        <div className="rounded-2xl bg-gray-50 p-4">

          <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            Signed in as
          </p>


          <div className="mt-3 flex items-center gap-3">

            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white"
              style={{
                backgroundColor:
                  "var(--primary)",
              }}
            >
              {initials}
            </div>


            <div className="min-w-0">

              <p className="truncate text-sm font-black text-gray-800">
                {displayName}
              </p>

              <p className="truncate text-xs font-semibold text-gray-400">
                {email}
              </p>

            </div>

          </div>


          <button
            type="button"
            onClick={onLogout}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-extrabold text-gray-600 hover:bg-gray-100"
          >
            <LogOut size={15} />

            Sign Out
          </button>

        </div>

      </div>

    </>
  );
}


function NavigationItem({
  item,
  pathname,
  onNavigate,
}) {
  const Icon = item.icon;


  const active =
    item.path &&
    (
      pathname === item.path ||
      (
        item.path !== "/owner" &&
        item.path !== "/admin" &&
        pathname.startsWith(
          `${item.path}/`
        )
      )
    );


  if (!item.enabled) {
    return (
      <button
        type="button"
        disabled
        className="flex w-full cursor-not-allowed items-center justify-between rounded-xl px-3 py-3 text-left text-sm font-bold text-gray-300"
      >

        <span className="flex items-center gap-3">
          <Icon size={18} />

          {item.label}
        </span>


        <span className="text-[9px] font-black uppercase">
          Soon
        </span>

      </button>
    );
  }


  return (
    <Link
      to={item.path}
      onClick={onNavigate}
      className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-extrabold transition"
      style={
        active
          ? {
              color:
                "var(--primary)",
              backgroundColor:
                "var(--primary-soft)",
            }
          : {
              color:
                "#66716c",
            }
      }
    >

      <span className="flex items-center gap-3">
        <Icon size={18} />

        {item.label}
      </span>


      {active && (
        <ChevronRight size={15} />
      )}

    </Link>
  );
}


function getPageTitle(
  pathname,
  type
) {
  if (
    pathname ===
    "/owner/cleaning"
  ) {
    return "Cleaning Service";
  }

  if (
    pathname ===
    "/owner/availability"
  ) {
    return "Availability Calendar";
  }

  if (
    pathname ===
    "/owner/media"
  ) {
    return "Media & Documents";
  }
  if (
    pathname ===
    "/owner/settings"
  ) {
    return "Settings";
  }

  if (
    pathname ===
    "/owner/reviews"
  ) {
    return "Reviews";
  }

  if (
    pathname ===
    "/owner/revenue"
  ) {
    return "Revenue";
  }

  if (
    pathname ===
    "/owner/profile"
  ) {
    return "Hotel Profile";
  }


  if (
    pathname ===
    "/owner/rooms"
  ) {
    return "Rooms";
  }


  if (
    pathname ===
    "/owner/bookings"
  ) {
    return "Bookings";
  }


  if (
    pathname ===
    "/owner"
  ) {
    return "Dashboard";
  }


  if (
    pathname ===
    "/admin"
  ) {
    return "Hotel Management";
  }


  return type === "admin"
    ? "Admin Dashboard"
    : "Partner Dashboard";
}







