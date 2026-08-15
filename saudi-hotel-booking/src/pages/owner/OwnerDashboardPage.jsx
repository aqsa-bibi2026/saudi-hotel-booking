import {
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Hotel,
  Loader2,
  MapPin,
  RefreshCw,
  Star,
  Users,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router";
import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";

import {
  isSupabaseConfigured,
  supabase,
} from "../../lib/supabase";


const HOTEL_FIELDS = `
  id,
  owner_id,
  hotel_name,
  business_name,
  email,
  phone,
  hotel_address,
  city,
  country,
  description,
  number_of_rooms,
  category,
  status,
  is_verified,
  rejection_reason,
  requested_changes,
  submitted_at,
  approved_at,
  created_at
`;


const EMPTY_STATS = {
  bookings: 0,
  pending: 0,
  guests: 0,
  revenue: 0,
};


async function getOwnerHotel(
  userId,
  profileHotelId
) {
  if (
    !isSupabaseConfigured ||
    !supabase
  ) {
    return {
      data: null,
      error: new Error(
        "Supabase is not connected."
      ),
    };
  }


  if (profileHotelId) {
    const {
      data,
      error,
    } = await supabase
      .from("hotels")
      .select(HOTEL_FIELDS)
      .eq(
        "id",
        profileHotelId
      )
      .maybeSingle();


    if (error) {
      return {
        data: null,
        error,
      };
    }


    if (data) {
      return {
        data,
        error: null,
      };
    }
  }


  const {
    data,
    error,
  } = await supabase
    .from("hotels")
    .select(HOTEL_FIELDS)
    .eq(
      "owner_id",
      userId
    )
    .order(
      "created_at",
      {
        ascending: false,
      }
    )
    .limit(1)
    .maybeSingle();


  return {
    data,
    error,
  };
}


async function getHotelBookingStats(
  hotelId
) {
  if (
    !supabase ||
    !hotelId
  ) {
    return {
      data: EMPTY_STATS,
      error: null,
    };
  }


  const {
    data,
    error,
  } = await supabase
    .from("bookings")
    .select(
      `
        id,
        guests,
        total_amount,
        status,
        payment_status
      `
    )
    .eq(
      "hotel_id",
      hotelId
    );


  if (error) {
    return {
      data: EMPTY_STATS,
      error,
    };
  }


  const bookings =
    data || [];


  const activeBookings =
    bookings.filter(
      (booking) =>
        booking.status !==
        "cancelled"
    );


  const pending =
    bookings.filter(
      (booking) =>
        booking.status ===
        "pending"
    ).length;


  const guests =
    activeBookings.reduce(
      (total, booking) =>
        total +
        Number(
          booking.guests || 0
        ),
      0
    );


  const revenue =
    activeBookings
      .filter(
        (booking) =>
          booking.payment_status ===
          "paid"
      )
      .reduce(
        (total, booking) =>
          total +
          Number(
            booking.total_amount ||
              0
          ),
        0
      );


  return {
    data: {
      bookings:
        bookings.length,

      pending,

      guests,

      revenue,
    },

    error: null,
  };
}


async function getDashboardData(
  userId,
  profileHotelId
) {
  if (!userId) {
    return {
      hotel: null,
      stats: EMPTY_STATS,
      error: new Error(
        "Unable to find logged in user."
      ),
    };
  }


  const {
    data: hotel,
    error: hotelError,
  } = await getOwnerHotel(
    userId,
    profileHotelId
  );


  if (hotelError) {
    return {
      hotel: null,
      stats: EMPTY_STATS,
      error: hotelError,
    };
  }


  if (!hotel) {
    return {
      hotel: null,
      stats: EMPTY_STATS,
      error: new Error(
        "No hotel is linked with this account."
      ),
    };
  }


  const {
    data: stats,
    error: statsError,
  } =
    await getHotelBookingStats(
      hotel.id
    );


  return {
    hotel,
    stats:
      stats || EMPTY_STATS,
    error: statsError,
  };
}


export default function OwnerDashboardPage() {
  const navigate = useNavigate();
const {
    user,
    profile,
  } = useAuth();
const [
    hotel,
    setHotel,
  ] = useState(null);


  const [
    stats,
    setStats,
  ] = useState(
    EMPTY_STATS
  );


  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    refreshing,
    setRefreshing,
  ] = useState(false);


  const [
    error,
    setError,
  ] = useState("");
  const [
    resubmitting,
    setResubmitting,
  ] = useState(false);

  const [
    message,
    setMessage,
  ] = useState("");



  useEffect(() => {
    let cancelled = false;


    async function loadDashboard() {
      const result =
        await getDashboardData(
          user?.id,
          profile?.hotel_id
        );


      if (cancelled) {
        return;
      }


      setHotel(
        result.hotel
      );


      setStats(
        result.stats ||
          EMPTY_STATS
      );


      setError(
        result.error
          ? result.error.message
          : ""
      );


      setLoading(false);
    }


    void loadDashboard();


    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);


  async function handleRefresh() {
    setRefreshing(true);

    setError("");


    const result =
      await getDashboardData(
        user?.id,
        profile?.hotel_id
      );


    setHotel(
      result.hotel
    );


    setStats(
      result.stats ||
        EMPTY_STATS
    );


    setError(
      result.error
        ? result.error.message
        : ""
    );


    setRefreshing(false);
  }



  async function handleResubmit() {
    if (
      !supabase ||
      !hotel?.id
    ) {
      return;
    }

    if (
      ![
        "rejected",
        "additional_info_required",
      ].includes(
        hotel.status
      )
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        "Have you updated the requested hotel information and want to resubmit this application for admin approval?"
      );

    if (!confirmed) {
      return;
    }

    setResubmitting(true);
    setError("");
    setMessage("");

    const {
      error: resubmitError,
    } = await supabase.rpc(
      "resubmit_hotel_application",
      {
        p_hotel_id:
          hotel.id,
      }
    );

    if (resubmitError) {
      console.error(
        "Hotel resubmit error:",
        resubmitError
      );

      setError(
        resubmitError.message ||
          "Unable to resubmit hotel application."
      );

      setResubmitting(false);
      return;
    }

    const {
      data,
      error: loadError,
    } = await getOwnerHotel(
      user.id,
      profile?.hotel_id
    );

    if (loadError) {
      setError(
        loadError.message ||
          "Application was resubmitted but hotel could not be refreshed."
      );
    } else {
      setHotel(data);

      setMessage(
        "Hotel application resubmitted successfully. It is now pending admin approval."
      );
    }

    setResubmitting(false);
  }

  if (loading) {
    return (
      <DashboardLayout type="owner">

        <div className="flex min-h-[70vh] items-center justify-center">

          <div className="text-center">

            <Loader2
              size={38}
              className="mx-auto animate-spin"
              style={{
                color:
                  "var(--primary)",
              }}
            />

            <p className="mt-4 text-sm font-extrabold text-gray-400">
              Loading your hotel...
            </p>

          </div>

        </div>

      </DashboardLayout>
    );
  }


  if (!hotel) {
    return (
      <DashboardLayout type="owner">

        <div className="mx-auto max-w-3xl py-16">

          <div className="rounded-[30px] border border-gray-100 bg-white p-10 text-center shadow-sm">

            <div
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{
                color:
                  "var(--primary)",
                backgroundColor:
                  "var(--primary-soft)",
              }}
            >
              <Hotel size={30} />
            </div>


            <h1 className="mt-6 text-2xl font-black">
              No Hotel Found
            </h1>


            <p className="mx-auto mt-3 max-w-lg text-sm font-medium leading-6 text-gray-500">
              We could not find a hotel linked with this account.
            </p>


            {error && (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
                {error}
              </div>
            )}


            <button
              type="button"
              onClick={
                handleRefresh
              }
              disabled={
                refreshing
              }
              className="primary-btn mt-7"
            >
              <RefreshCw
                size={17}
                className={`mr-2 ${
                  refreshing
                    ? "animate-spin"
                    : ""
                }`}
              />

              Try Again
            </button>

          </div>

        </div>

      </DashboardLayout>
    );
  }


  const active =
    hotel.status ===
    "active";

  const dashboardUnlocked =
    [
      "approved",
      "active",
    ].includes(
      hotel.status
    ) &&
    Boolean(
      hotel.is_verified
    );


  return (
    <DashboardLayout type="owner">

      <div className="pb-12">

        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div>

            <p
              className="text-sm font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Hotel Partner Dashboard
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              {hotel.hotel_name}
            </h1>


            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-bold text-gray-400">

              <span className="flex items-center gap-1.5">
                <MapPin size={15} />

                {hotel.city},{" "}
                {hotel.country}
              </span>


              <StatusBadge
                status={
                  hotel.status
                }
              />

            </div>

          </div>


          <button
            type="button"
            onClick={
              handleRefresh
            }
            disabled={
              refreshing
            }
            className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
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

        </div>


        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}



        {message && (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {message}
          </div>
        )}
        {!dashboardUnlocked && (
          <HotelStatusNotice
            status={
              hotel.status
            }
          />
        )}



        {[
          "rejected",
          "additional_info_required",
        ].includes(
          hotel.status
        ) && (
          <div className="mt-6 rounded-[24px] border border-orange-200 bg-orange-50 p-6">

            <p className="text-xs font-black uppercase tracking-[0.13em] text-orange-600">
              Admin Feedback
            </p>

            <h3 className="mt-2 text-lg font-black text-orange-900">
              {hotel.status ===
              "rejected"
                ? "Application requires correction"
                : "Additional information required"}
            </h3>

            <p className="mt-3 text-sm font-semibold leading-6 text-orange-800">
              {hotel.status ===
              "rejected"
                ? hotel.rejection_reason ||
                  "The admin rejected this application. Please update the hotel information before resubmitting."
                : hotel.requested_changes ||
                  "The admin requested additional information. Please update your hotel profile before resubmitting."}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/owner/profile"
                  )
                }
                className="rounded-xl border border-orange-300 bg-white px-5 py-3 text-sm font-black text-orange-800 hover:bg-orange-100"
              >
                Edit Application
              </button>

              <button
                type="button"
                onClick={
                  handleResubmit
                }
                disabled={
                  resubmitting
                }
                className="primary-btn disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resubmitting
                  ? "Resubmitting..."
                  : "Resubmit for Approval"}
              </button>

            </div>

            <p className="mt-3 text-xs font-semibold text-orange-700">
              Update the requested information first, then resubmit your application.
            </p>

          </div>
        )}
        {dashboardUnlocked && (
          <div className="mt-7 flex items-start gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">

            <CheckCircle2
              size={22}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            <div>

              <p className="font-black text-emerald-800">
                {active
                  ? "Your hotel is active"
                  : "Your hotel is approved"}
              </p>

              <p className="mt-1 text-sm font-medium leading-6 text-emerald-700">
                {active
                  ? "Your property is approved, verified and active on StaySaudi."
                  : "Your property is approved and verified. The full hotel owner dashboard is now unlocked."}
              </p>

            </div>

          </div>
        )}


        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Total Rooms"
            value={
              hotel.number_of_rooms ||
              0
            }
            subtitle="Registered rooms"
            icon={BedDouble}
          />


          <StatCard
            title="Bookings"
            value={
              stats.bookings
            }
            subtitle={
              stats.pending > 0
                ? `${stats.pending} pending approval`
                : "Total reservations"
            }
            icon={
              CalendarDays
            }
          />


          <StatCard
            title="Guests"
            value={
              stats.guests
            }
            subtitle="Non-cancelled guests"
            icon={Users}
          />


          <StatCard
            title="Revenue"
            value={`SAR ${formatMoney(
              stats.revenue
            )}`}
            subtitle="Paid booking revenue"
            icon={
              CircleDollarSign
            }
          />

        </div>


        <div className="mt-7 grid gap-6 xl:grid-cols-[1.5fr_1fr]">

          <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <div className="flex items-center justify-between">

              <div>

                <h2 className="text-xl font-black text-gray-900">
                  Hotel Information
                </h2>

                <p className="mt-1 text-sm font-medium text-gray-400">
                  Real property data from Supabase
                </p>

              </div>


              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{
                  color:
                    "var(--primary)",
                  backgroundColor:
                    "var(--primary-soft)",
                }}
              >
                <Building2
                  size={21}
                />
              </div>

            </div>


            <div className="mt-7 grid gap-5 sm:grid-cols-2">

              <Detail
                label="Hotel Name"
                value={
                  hotel.hotel_name
                }
              />


              <Detail
                label="Business Name"
                value={
                  hotel.business_name
                }
              />


              <Detail
                label="Category"
                value={
                  hotel.category
                }
                icon={Star}
              />


              <Detail
                label="Rooms"
                value={
                  hotel.number_of_rooms
                }
                icon={BedDouble}
              />


              <Detail
                label="City"
                value={
                  hotel.city
                }
                icon={MapPin}
              />


              <Detail
                label="Country"
                value={
                  hotel.country
                }
              />


              <Detail
                label="Phone"
                value={
                  hotel.phone
                }
              />


              <Detail
                label="Email"
                value={
                  hotel.email
                }
              />


              <div className="sm:col-span-2">

                <Detail
                  label="Address"
                  value={
                    hotel.hotel_address
                  }
                />

              </div>

            </div>


            {hotel.description && (
              <div className="mt-7 border-t border-gray-100 pt-6">

                <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Description
                </p>

                <p className="mt-3 text-sm font-medium leading-7 text-gray-600">
                  {hotel.description}
                </p>

              </div>
            )}

          </section>


          <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <h2 className="text-xl font-black text-gray-900">
              Property Status
            </h2>


            <div className="mt-7 space-y-5">

              <StatusItem
                title="Application"
                text="Hotel registration submitted"
                complete={
                  Boolean(
                    hotel.submitted_at
                  )
                }
              />


              <StatusItem
                title="Admin Approval"
                text={
                  hotel.approved_at
                    ? `Approved ${formatDate(
                        hotel.approved_at
                      )}`
                    : "Waiting for admin approval"
                }
                complete={
                  Boolean(
                    hotel.approved_at
                  ) ||
                  [
                    "approved",
                    "active",
                  ].includes(
                    hotel.status
                  )
                }
              />


              <StatusItem
                title="Hotel Activation"
                text={
                  active
                    ? "Property is active"
                    : `Current status: ${formatStatus(
                        hotel.status
                      )}`
                }
                complete={
                  active
                }
              />


              <StatusItem
                title="Verification"
                text={
                  hotel.is_verified
                    ? "Property verified"
                    : "Verification pending"
                }
                complete={
                  Boolean(
                    hotel.is_verified
                  )
                }
              />

            </div>

          </section>

        </div>


        <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div>

              <h2 className="text-xl font-black text-gray-900">
                Hotel Management
              </h2>

              <p className="mt-1 text-sm font-medium text-gray-400">
                Manage your property and reservations.
              </p>

            </div>


    
        {!dashboardUnlocked && (
              <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-black text-amber-700">
                Available after approval
              </span>
            )}

          </div>


          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <ManagementCard
              title="Rooms"
              text="Create and manage room types."
              icon={
                BedDouble
              }
              disabled={
                !dashboardUnlocked
              }
              onClick={() =>
                navigate(
                  "/owner/rooms"
                )
              }
            />


            <ManagementCard
              title="Bookings"
              text="Manage guest reservations."
              icon={
                CalendarDays
              }
              disabled={
                !dashboardUnlocked
              }
              onClick={() =>
                navigate(
                  "/owner/bookings"
                )
              }
            />


            <ManagementCard
              title="Calendar"
              text="Control hotel availability."
              icon={
                Clock3
              }
              disabled={
                !dashboardUnlocked
              }
              onClick={() =>
                navigate(
                  "/owner/availability"
                )
              }
            />


            <ManagementCard
              title="Revenue"
              text="Track hotel earnings."
              icon={
                CircleDollarSign
              }
              disabled={
                !dashboardUnlocked
              }
              onClick={() =>
                navigate(
                  "/owner/revenue"
                )
              }
            />

          </div>

        </section>

      </div>

    </DashboardLayout>
  );
}


function HotelStatusNotice({
  status,
}) {
  const messages = {
    draft: {
      title:
        "Application is incomplete",

      text:
        "Complete and submit your hotel application.",
    },

    pending: {
      title:
        "Application under review",

      text:
        "StaySaudi admin is reviewing your hotel application.",
    },

    additional_info_required: {
      title:
        "Additional information required",

      text:
        "The admin has requested additional hotel information.",
    },

    approved: {
      title:
        "Hotel approved",

      text:
        "Your hotel has been approved. Full management access is available after verification.",
    },

    rejected: {
      title:
        "Application rejected",

      text:
        "Please review the admin decision before resubmitting.",
    },

    suspended: {
      title:
        "Hotel suspended",

      text:
        "Your property is currently suspended by the administrator.",
    },
  };


  const item =
    messages[status] ||
    messages.pending;


  return (
    <div className="mt-7 flex items-start gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-5">

      <Clock3
        size={22}
        className="mt-0.5 shrink-0 text-amber-600"
      />


      <div>

        <p className="font-black text-amber-800">
          {item.title}
        </p>

        <p className="mt-1 text-sm font-medium leading-6 text-amber-700">
          {item.text}
        </p>

      </div>

    </div>
  );
}


function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">

      <div className="flex items-start justify-between">

        <div>

          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {title}
          </p>

          <p className="mt-3 text-2xl font-black text-gray-900">
            {value}
          </p>

          <p className="mt-1 text-xs font-bold text-gray-400">
            {subtitle}
          </p>

        </div>


        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            color:
              "var(--primary)",
            backgroundColor:
              "var(--primary-soft)",
          }}
        >
          <Icon size={21} />
        </div>

      </div>

    </div>
  );
}


function Detail({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div>

      <p className="text-xs font-black uppercase tracking-wider text-gray-400">
        {label}
      </p>


      <div className="mt-2 flex items-center gap-2">

        {Icon && (
          <Icon
            size={15}
            style={{
              color:
                "var(--primary)",
            }}
          />
        )}


        <p className="break-words text-sm font-extrabold text-gray-800">
          {value || "N/A"}
        </p>

      </div>

    </div>
  );
}


function StatusItem({
  title,
  text,
  complete,
}) {
  return (
    <div className="flex items-start gap-3">

      <div
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          complete
            ? "bg-emerald-50 text-emerald-600"
            : "bg-gray-100 text-gray-400"
        }`}
      >
        {complete ? (
          <CheckCircle2
            size={18}
          />
        ) : (
          <Clock3
            size={18}
          />
        )}
      </div>


      <div>

        <p className="text-sm font-black text-gray-800">
          {title}
        </p>

        <p className="mt-1 text-xs font-semibold leading-5 text-gray-400">
          {text}
        </p>

      </div>

    </div>
  );
}


function ManagementCard({
  title,
  text,
  icon: Icon,
  disabled,
  onClick,
}) {
  return (
    <button
      type="button"
      disabled={
        disabled
      }
      onClick={
        onClick
      }
      className="rounded-2xl border border-gray-100 bg-gray-50 p-5 text-left transition hover:border-gray-200 hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
    >

      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{
          color:
            "var(--primary)",
          backgroundColor:
            "var(--primary-soft)",
        }}
      >
        <Icon size={19} />
      </div>


      <p className="mt-4 text-sm font-black text-gray-800">
        {title}
      </p>


      <p className="mt-1 text-xs font-semibold leading-5 text-gray-400">
        {text}
      </p>

    </button>
  );
}


function StatusBadge({
  status,
}) {
  const classes = {
    draft:
      "bg-gray-100 text-gray-600",

    pending:
      "bg-amber-50 text-amber-700",

    additional_info_required:
      "bg-orange-50 text-orange-700",

    approved:
      "bg-blue-50 text-blue-700",

    active:
      "bg-emerald-50 text-emerald-700",

    rejected:
      "bg-red-50 text-red-700",

    suspended:
      "bg-gray-200 text-gray-700",
  };


  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold ${
        classes[status] ||
        classes.draft
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}


function formatStatus(
  status
) {
  if (!status) {
    return "Unknown";
  }


  return status
    .split("_")
    .map(
      (word) =>
        word
          .charAt(0)
          .toUpperCase() +
        word.slice(1)
    )
    .join(" ");
}


function formatDate(
  date
) {
  if (!date) {
    return "N/A";
  }


  return new Date(
    date
  ).toLocaleDateString(
    "en-US",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}


function formatMoney(
  value
) {
  return Number(
    value || 0
  ).toLocaleString(
    "en-US",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  );
}






