import {
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";

import {
  isSupabaseConfigured,
  supabase,
} from "../../lib/supabase";


async function getOwnerHotel(
  userId,
  hotelId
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


  if (hotelId) {
    const {
      data,
      error,
    } = await supabase
      .from("hotels")
      .select(
        `
          id,
          owner_id,
          hotel_name,
          city,
          country,
          status
        `
      )
      .eq("id", hotelId)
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
    .select(
      `
        id,
        owner_id,
        hotel_name,
        city,
        country,
        status
      `
    )
    .eq("owner_id", userId)
    .order("created_at", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();


  return {
    data,
    error,
  };
}


async function getBookings(
  hotelId
) {
  if (
    !supabase ||
    !hotelId
  ) {
    return {
      data: [],
      error: null,
    };
  }


  return await supabase
    .from("bookings")
    .select(
      `
        id,
        hotel_id,
        room_id,
        customer_id,
        booking_reference,
        guest_name,
        guest_email,
        guest_phone,
        check_in,
        check_out,
        guests,
        rooms_booked,
        price_per_night,
        total_amount,
        status,
        payment_status,
        special_requests,
        created_at,
        updated_at,
        room:rooms (
          id,
          room_name,
          room_type
        )
      `
    )
    .eq("hotel_id", hotelId)
    .order("created_at", {
      ascending: false,
    });
}


async function loadBookingsPage(
  userId,
  hotelId
) {
  const {
    data: hotel,
    error: hotelError,
  } = await getOwnerHotel(
    userId,
    hotelId
  );


  if (hotelError) {
    return {
      hotel: null,
      bookings: [],
      error: hotelError,
    };
  }


  if (!hotel) {
    return {
      hotel: null,
      bookings: [],
      error: new Error(
        "No hotel is linked with this account."
      ),
    };
  }


  const {
    data,
    error,
  } = await getBookings(
    hotel.id
  );


  return {
    hotel,
    bookings:
      data || [],
    error,
  };
}


export default function BookingsPage() {
  const {
    user,
    profile,
  } = useAuth();


  const [
    hotel,
    setHotel,
  ] = useState(null);

  const [
    bookings,
    setBookings,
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
  ] = useState(null);

  const [
    error,
    setError,
  ] = useState("");

  const [
    message,
    setMessage,
  ] = useState("");

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    statusFilter,
    setStatusFilter,
  ] = useState("all");


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadBookingsPage(
          user?.id,
          profile?.hotel_id
        );


      if (cancelled) {
        return;
      }


      if (result.error) {
        console.error(
          "Bookings loading error:",
          result.error
        );

        setHotel(
          result.hotel
        );

        setBookings(
          result.bookings || []
        );

        setError(
          result.error.message ||
            "Unable to load bookings."
        );

        setLoading(false);

        return;
      }


      setHotel(
        result.hotel
      );

      setBookings(
        result.bookings ||
          []
      );

      setError("");

      setLoading(false);
    }


    void initialLoad();


    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);


  const filteredBookings =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();


      return bookings.filter(
        (booking) => {
          const matchesStatus =
            statusFilter ===
              "all" ||
            booking.status ===
              statusFilter;


          if (!matchesStatus) {
            return false;
          }


          if (!query) {
            return true;
          }


          return (
            booking.booking_reference
              ?.toLowerCase()
              .includes(query) ||
            booking.guest_name
              ?.toLowerCase()
              .includes(query) ||
            booking.guest_email
              ?.toLowerCase()
              .includes(query) ||
            booking.guest_phone
              ?.toLowerCase()
              .includes(query) ||
            booking.room?.room_name
              ?.toLowerCase()
              .includes(query)
          );
        }
      );
    }, [
      bookings,
      search,
      statusFilter,
    ]);


  const stats =
    useMemo(() => {
      const pending =
        bookings.filter(
          (booking) =>
            booking.status ===
            "pending"
        ).length;


      const confirmed =
        bookings.filter(
          (booking) =>
            booking.status ===
              "confirmed" ||
            booking.status ===
              "checked_in"
        ).length;


      const guests =
        bookings
          .filter(
            (booking) =>
              booking.status !==
              "cancelled"
          )
          .reduce(
            (total, booking) =>
              total +
              Number(
                booking.guests ||
                  0
              ),
            0
          );


      const revenue =
        bookings
          .filter(
            (booking) =>
              booking.status !==
              "cancelled"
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
        total:
          bookings.length,

        pending,

        confirmed,

        guests,

        revenue,
      };
    }, [bookings]);


  async function refreshBookings() {
    if (!user?.id) {
      return;
    }


    setRefreshing(true);
    setError("");
    setMessage("");


    const result =
      await loadBookingsPage(
        user.id,
        profile?.hotel_id
      );


    if (result.error) {
      setError(
        result.error.message ||
          "Unable to refresh bookings."
      );
    } else {
      setHotel(
        result.hotel
      );

      setBookings(
        result.bookings ||
          []
      );
    }


    setRefreshing(false);
  }


  async function changeStatus(
    booking,
    nextStatus
  ) {
    if (!supabase) {
      return;
    }


    setActionLoading(
      booking.id
    );

    setError("");
    setMessage("");


    const {
      data,
      error: updateError,
    } = await supabase
      .from("bookings")
      .update({
        status:
          nextStatus,
      })
      .eq(
        "id",
        booking.id
      )
      .eq(
        "hotel_id",
        booking.hotel_id
      )
      .select(
        `
          id,
          hotel_id,
          room_id,
          customer_id,
          booking_reference,
          guest_name,
          guest_email,
          guest_phone,
          check_in,
          check_out,
          guests,
          rooms_booked,
          price_per_night,
          total_amount,
          status,
          payment_status,
          special_requests,
          created_at,
          updated_at,
          room:rooms (
            id,
            room_name,
            room_type
          )
        `
      )
      .single();


    if (updateError) {
      console.error(
        "Booking status update error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to update booking."
      );

      setActionLoading(null);

      return;
    }


    setBookings(
      (current) =>
        current.map(
          (item) =>
            item.id ===
            data.id
              ? data
              : item
        )
    );


    setMessage(
      `${data.booking_reference} updated to ${statusLabel(
        nextStatus
      )}.`
    );


    setActionLoading(null);
  }


  async function changePaymentStatus(
    booking,
    paymentStatus
  ) {
    if (!supabase) {
      return;
    }


    setActionLoading(
      booking.id
    );

    setError("");
    setMessage("");


    const {
      data,
      error: updateError,
    } = await supabase
      .from("bookings")
      .update({
        payment_status:
          paymentStatus,
      })
      .eq(
        "id",
        booking.id
      )
      .eq(
        "hotel_id",
        booking.hotel_id
      )
      .select(
        `
          id,
          hotel_id,
          room_id,
          customer_id,
          booking_reference,
          guest_name,
          guest_email,
          guest_phone,
          check_in,
          check_out,
          guests,
          rooms_booked,
          price_per_night,
          total_amount,
          status,
          payment_status,
          special_requests,
          created_at,
          updated_at,
          room:rooms (
            id,
            room_name,
            room_type
          )
        `
      )
      .single();


    if (updateError) {
      console.error(
        "Payment status error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to update payment status."
      );

      setActionLoading(null);

      return;
    }


    setBookings(
      (current) =>
        current.map(
          (item) =>
            item.id ===
            data.id
              ? data
              : item
        )
    );


    setMessage(
      `${data.booking_reference} payment updated.`
    );


    setActionLoading(null);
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
              Loading bookings...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }


  return (
    <DashboardLayout type="owner">
      <div className="pb-12">

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p
              className="text-sm font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Reservation Management
            </p>

            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Bookings
            </h1>

            <p className="mt-2 text-sm font-medium text-gray-500">
              {hotel
                ? `Manage guest reservations for ${hotel.hotel_name}.`
                : "Manage hotel reservations."}
            </p>
          </div>


          <button
            type="button"
            onClick={
              refreshBookings
            }
            disabled={
              refreshing
            }
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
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


        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Bookings"
            value={
              stats.total
            }
            text="Total reservations"
            icon={
              CalendarDays
            }
          />

          <StatCard
            title="Pending"
            value={
              stats.pending
            }
            text="Awaiting confirmation"
            icon={Clock3}
          />

          <StatCard
            title="Confirmed"
            value={
              stats.confirmed
            }
            text="Active reservations"
            icon={
              CheckCircle2
            }
          />

          <StatCard
            title="Guests"
            value={
              stats.guests
            }
            text="Booked guests"
            icon={Users}
          />

          <StatCard
            title="Booking Value"
            value={`SAR ${formatMoney(
              stats.revenue
            )}`}
            text="Non-cancelled total"
            icon={
              CircleDollarSign
            }
          />
        </div>


        <section className="mt-7 overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">

          <div className="flex flex-col gap-4 border-b border-gray-100 p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-xl font-black text-gray-900">
                Reservations
              </h2>

              <p className="mt-1 text-sm font-medium text-gray-400">
                {
                  filteredBookings.length
                }{" "}
                booking
                {filteredBookings.length ===
                1
                  ? ""
                  : "s"}{" "}
                shown
              </p>
            </div>


            <div className="flex flex-col gap-3 sm:flex-row">

              <div className="relative w-full sm:w-72">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target
                        .value
                    )
                  }
                  placeholder="Search guest or booking..."
                  className="form-input pl-11"
                />
              </div>


              <select
                value={
                  statusFilter
                }
                onChange={(event) =>
                  setStatusFilter(
                    event.target
                      .value
                  )
                }
                className="form-input sm:w-52"
              >
                <option value="all">
                  All Statuses
                </option>

                <option value="pending">
                  Pending
                </option>

                <option value="confirmed">
                  Confirmed
                </option>

                <option value="checked_in">
                  Checked In
                </option>

                <option value="checked_out">
                  Checked Out
                </option>

                <option value="cancelled">
                  Cancelled
                </option>
              </select>
            </div>
          </div>


          {filteredBookings.length ===
          0 ? (
            <EmptyBookings
              hasBookings={
                bookings.length > 0
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px]">

                <thead>
                  <tr className="bg-gray-50 text-left">
                    <TableHead>
                      Booking
                    </TableHead>

                    <TableHead>
                      Guest
                    </TableHead>

                    <TableHead>
                      Room
                    </TableHead>

                    <TableHead>
                      Stay
                    </TableHead>

                    <TableHead>
                      Amount
                    </TableHead>

                    <TableHead>
                      Status
                    </TableHead>

                    <TableHead>
                      Payment
                    </TableHead>

                    <TableHead>
                      Actions
                    </TableHead>
                  </tr>
                </thead>


                <tbody>
                  {filteredBookings.map(
                    (booking) => (
                      <BookingRow
                        key={
                          booking.id
                        }
                        booking={
                          booking
                        }
                        loading={
                          actionLoading ===
                          booking.id
                        }
                        onStatus={
                          changeStatus
                        }
                        onPayment={
                          changePaymentStatus
                        }
                      />
                    )
                  )}
                </tbody>

              </table>
            </div>
          )}

        </section>
      </div>
    </DashboardLayout>
  );
}


function BookingRow({
  booking,
  loading,
  onStatus,
  onPayment,
}) {
  const nights =
    calculateNights(
      booking.check_in,
      booking.check_out
    );


  return (
    <tr className="border-t border-gray-100 align-top hover:bg-gray-50/60">

      <td className="px-6 py-5">
        <p className="font-black text-gray-900">
          {booking.booking_reference}
        </p>

        <p className="mt-1 text-xs font-semibold text-gray-400">
          {formatDate(
            booking.created_at
          )}
        </p>
      </td>


      <td className="px-6 py-5">
        <p className="font-extrabold text-gray-800">
          {booking.guest_name}
        </p>

        <p className="mt-1 text-xs font-semibold text-gray-400">
          {booking.guest_email}
        </p>

        {booking.guest_phone && (
          <p className="mt-1 text-xs font-semibold text-gray-400">
            {booking.guest_phone}
          </p>
        )}
      </td>


      <td className="px-6 py-5">
        <div className="flex items-start gap-2">
          <BedDouble
            size={16}
            className="mt-0.5 text-gray-400"
          />

          <div>
            <p className="text-sm font-extrabold text-gray-700">
              {booking.room
                ?.room_name ||
                "Room unavailable"}
            </p>

            <p className="mt-1 text-xs font-semibold text-gray-400">
              {booking.room
                ?.room_type ||
                ""}
            </p>

            <p className="mt-1 text-xs font-semibold text-gray-400">
              {
                booking.rooms_booked
              }{" "}
              room
              {Number(
                booking.rooms_booked
              ) === 1
                ? ""
                : "s"}
            </p>
          </div>
        </div>
      </td>


      <td className="px-6 py-5">
        <p className="text-sm font-extrabold text-gray-700">
          {formatShortDate(
            booking.check_in
          )}
        </p>

        <p className="my-1 text-xs font-semibold text-gray-400">
          to
        </p>

        <p className="text-sm font-extrabold text-gray-700">
          {formatShortDate(
            booking.check_out
          )}
        </p>

        <p className="mt-2 text-xs font-semibold text-gray-400">
          {nights} night
          {nights === 1
            ? ""
            : "s"}{" "}
          · {booking.guests} guest
          {Number(
            booking.guests
          ) === 1
            ? ""
            : "s"}
        </p>
      </td>


      <td className="px-6 py-5">
        <p className="font-black text-gray-900">
          SAR{" "}
          {formatMoney(
            booking.total_amount
          )}
        </p>

        <p className="mt-1 text-xs font-semibold text-gray-400">
          SAR{" "}
          {formatMoney(
            booking.price_per_night
          )}{" "}
          / night
        </p>
      </td>


      <td className="px-6 py-5">
        <BookingStatus
          status={
            booking.status
          }
        />
      </td>


      <td className="px-6 py-5">
        <PaymentStatus
          status={
            booking.payment_status
          }
        />
      </td>


      <td className="px-6 py-5">
        {loading ? (
          <Loader2
            size={19}
            className="animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />
        ) : (
          <div className="flex min-w-[170px] flex-col gap-2">

            <StatusActions
              booking={
                booking
              }
              onStatus={
                onStatus
              }
            />


            <select
              value={
                booking.payment_status
              }
              onChange={(event) =>
                onPayment(
                  booking,
                  event.target.value
                )
              }
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-extrabold text-gray-600 outline-none"
            >
              <option value="unpaid">
                Unpaid
              </option>

              <option value="partially_paid">
                Partially Paid
              </option>

              <option value="paid">
                Paid
              </option>

              <option value="refunded">
                Refunded
              </option>
            </select>
          </div>
        )}
      </td>

    </tr>
  );
}


function StatusActions({
  booking,
  onStatus,
}) {
  if (
    booking.status ===
    "pending"
  ) {
    return (
      <div className="flex gap-2">

        <SmallActionButton
          onClick={() =>
            onStatus(
              booking,
              "confirmed"
            )
          }
        >
          Confirm
        </SmallActionButton>


        <SmallActionButton
          onClick={() =>
            onStatus(
              booking,
              "cancelled"
            )
          }
          danger
        >
          Reject
        </SmallActionButton>

      </div>
    );
  }


  if (
    booking.status ===
    "confirmed"
  ) {
    return (
      <div className="flex gap-2">

        <SmallActionButton
          onClick={() =>
            onStatus(
              booking,
              "checked_in"
            )
          }
        >
          Check In
        </SmallActionButton>


        <SmallActionButton
          onClick={() =>
            onStatus(
              booking,
              "cancelled"
            )
          }
          danger
        >
          Cancel
        </SmallActionButton>

      </div>
    );
  }


  if (
    booking.status ===
    "checked_in"
  ) {
    return (
      <SmallActionButton
        onClick={() =>
          onStatus(
            booking,
            "checked_out"
          )
        }
      >
        Check Out
      </SmallActionButton>
    );
  }


  if (
    booking.status ===
    "checked_out"
  ) {
    return (
      <p className="text-xs font-bold text-gray-400">
        Stay completed
      </p>
    );
  }


  return (
    <p className="text-xs font-bold text-red-400">
      Booking cancelled
    </p>
  );
}


function SmallActionButton({
  children,
  onClick,
  danger = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-2 text-xs font-extrabold ${
        danger
          ? "bg-red-50 text-red-600 hover:bg-red-100"
          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
      }`}
    >
      {children}
    </button>
  );
}


function EmptyBookings({
  hasBookings,
}) {
  return (
    <div className="flex min-h-[360px] items-center justify-center p-8">
      <div className="max-w-md text-center">

        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
          style={{
            color:
              "var(--primary)",
            backgroundColor:
              "var(--primary-soft)",
          }}
        >
          <CalendarDays
            size={29}
          />
        </div>


        <h3 className="mt-5 text-lg font-black text-gray-800">
          {hasBookings
            ? "No matching bookings"
            : "No bookings yet"}
        </h3>


        <p className="mt-2 text-sm font-medium leading-6 text-gray-400">
          {hasBookings
            ? "Try another search term or booking status."
            : "Customer reservations will appear here once the public hotel booking system is connected."}
        </p>

      </div>
    </div>
  );
}


function BookingStatus({
  status,
}) {
  const styles = {
    pending:
      "bg-amber-50 text-amber-700",

    confirmed:
      "bg-blue-50 text-blue-700",

    checked_in:
      "bg-emerald-50 text-emerald-700",

    checked_out:
      "bg-gray-100 text-gray-600",

    cancelled:
      "bg-red-50 text-red-600",
  };


  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold ${
        styles[status] ||
        "bg-gray-100 text-gray-600"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}


function PaymentStatus({
  status,
}) {
  const styles = {
    unpaid:
      "bg-red-50 text-red-600",

    partially_paid:
      "bg-amber-50 text-amber-700",

    paid:
      "bg-emerald-50 text-emerald-700",

    refunded:
      "bg-purple-50 text-purple-700",
  };


  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold ${
        styles[status] ||
        "bg-gray-100 text-gray-600"
      }`}
    >
      {paymentLabel(status)}
    </span>
  );
}


function StatCard({
  title,
  value,
  text,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">

      <div className="flex items-start justify-between gap-4">

        <div>
          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {title}
          </p>

          <p className="mt-3 text-2xl font-black text-gray-900">
            {value}
          </p>

          <p className="mt-1 text-xs font-bold text-gray-400">
            {text}
          </p>
        </div>


        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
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


function TableHead({
  children,
}) {
  return (
    <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-gray-400">
      {children}
    </th>
  );
}


function statusLabel(
  status
) {
  const labels = {
    pending: "Pending",
    confirmed: "Confirmed",
    checked_in: "Checked In",
    checked_out: "Checked Out",
    cancelled: "Cancelled",
  };


  return (
    labels[status] ||
    status
  );
}


function paymentLabel(
  status
) {
  const labels = {
    unpaid: "Unpaid",
    paid: "Paid",
    partially_paid:
      "Partially Paid",
    refunded: "Refunded",
  };


  return (
    labels[status] ||
    status
  );
}


function calculateNights(
  checkIn,
  checkOut
) {
  if (
    !checkIn ||
    !checkOut
  ) {
    return 0;
  }


  const start =
    new Date(
      `${checkIn}T00:00:00`
    );

  const end =
    new Date(
      `${checkOut}T00:00:00`
    );


  const difference =
    end.getTime() -
    start.getTime();


  return Math.max(
    0,
    Math.round(
      difference /
        86400000
    )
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


function formatDate(
  value
) {
  if (!value) {
    return "";
  }


  return new Date(
    value
  ).toLocaleDateString(
    "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}


function formatShortDate(
  value
) {
  if (!value) {
    return "";
  }


  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString(
    "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}