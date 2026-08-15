import {
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  CreditCard,
  Loader2,
  RefreshCw,
  TrendingUp,
  WalletCards,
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


async function getRevenueBookings(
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
        booking_reference,
        guest_name,
        check_in,
        check_out,
        total_amount,
        price_per_night,
        rooms_booked,
        guests,
        status,
        payment_status,
        created_at,
        room:rooms (
          room_name,
          room_type
        )
      `
    )
    .eq(
      "hotel_id",
      hotelId
    )
    .order(
      "created_at",
      {
        ascending: false,
      }
    );
}


async function loadRevenuePage(
  userId,
  profileHotelId
) {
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
  } = await getRevenueBookings(
    hotel.id
  );


  return {
    hotel,
    bookings:
      data || [],
    error,
  };
}


export default function RevenuePage() {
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
    error,
    setError,
  ] = useState("");


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadRevenuePage(
          user?.id,
          profile?.hotel_id
        );


      if (cancelled) {
        return;
      }


      setHotel(
        result.hotel
      );


      setBookings(
        result.bookings ||
          []
      );


      setError(
        result.error
          ? result.error.message
          : ""
      );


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


  const stats =
    useMemo(() => {
      const paidBookings =
        bookings.filter(
          (booking) =>
            booking.payment_status ===
              "paid" &&
            booking.status !==
              "cancelled"
        );


      const paidRevenue =
        paidBookings.reduce(
          (total, booking) =>
            total +
            Number(
              booking.total_amount ||
                0
            ),
          0
        );


      const pendingRevenue =
        bookings
          .filter(
            (booking) =>
              booking.payment_status !==
                "paid" &&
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


      const completedBookings =
        bookings.filter(
          (booking) =>
            booking.status ===
            "checked_out"
        ).length;


      const averageBooking =
        paidBookings.length > 0
          ? paidRevenue /
            paidBookings.length
          : 0;


      return {
        paidRevenue,
        pendingRevenue,
        paidBookings:
          paidBookings.length,
        completedBookings,
        averageBooking,
      };
    }, [bookings]);


  const monthlyRevenue =
    useMemo(() => {
      const months = {};


      bookings
        .filter(
          (booking) =>
            booking.payment_status ===
              "paid" &&
            booking.status !==
              "cancelled"
        )
        .forEach(
          (booking) => {
            const date =
              new Date(
                booking.created_at
              );


            const key =
              `${date.getFullYear()}-${String(
                date.getMonth() + 1
              ).padStart(
                2,
                "0"
              )}`;


            const label =
              date.toLocaleDateString(
                "en-US",
                {
                  month:
                    "short",
                  year:
                    "numeric",
                }
              );


            if (!months[key]) {
              months[key] = {
                key,
                label,
                revenue: 0,
                bookings: 0,
              };
            }


            months[key].revenue +=
              Number(
                booking.total_amount ||
                  0
              );


            months[key].bookings +=
              1;
          }
        );


      return Object.values(
        months
      )
        .sort(
          (a, b) =>
            a.key.localeCompare(
              b.key
            )
        )
        .slice(-6);
    }, [bookings]);


  const maxMonthlyRevenue =
    useMemo(() => {
      return Math.max(
        1,
        ...monthlyRevenue.map(
          (item) =>
            item.revenue
        )
      );
    }, [
      monthlyRevenue,
    ]);


  async function refreshRevenue() {
    setRefreshing(true);

    setError("");


    const result =
      await loadRevenuePage(
        user?.id,
        profile?.hotel_id
      );


    setHotel(
      result.hotel
    );


    setBookings(
      result.bookings ||
        []
    );


    setError(
      result.error
        ? result.error.message
        : ""
    );


    setRefreshing(false);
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
              Loading revenue...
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
              Financial Overview
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Revenue
            </h1>


            <p className="mt-2 text-sm font-medium text-gray-500">
              {hotel
                ? `Track earnings for ${hotel.hotel_name}.`
                : "Track hotel revenue."}
            </p>

          </div>


          <button
            type="button"
            onClick={
              refreshRevenue
            }
            disabled={
              refreshing
            }
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700 disabled:opacity-50"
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


        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Paid Revenue"
            value={`SAR ${formatMoney(
              stats.paidRevenue
            )}`}
            text="Received payments"
            icon={
              CircleDollarSign
            }
          />


          <StatCard
            title="Pending Revenue"
            value={`SAR ${formatMoney(
              stats.pendingRevenue
            )}`}
            text="Awaiting payment"
            icon={
              CreditCard
            }
          />


          <StatCard
            title="Paid Bookings"
            value={
              stats.paidBookings
            }
            text="Paid reservations"
            icon={
              CheckCircle2
            }
          />


          <StatCard
            title="Average Booking"
            value={`SAR ${formatMoney(
              stats.averageBooking
            )}`}
            text="Average paid value"
            icon={
              TrendingUp
            }
          />

        </div>


        <div className="mt-7 grid gap-6 xl:grid-cols-[1.1fr_1.5fr]">

          <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <div className="flex items-center justify-between">

              <div>

                <h2 className="text-xl font-black text-gray-900">
                  Revenue Summary
                </h2>


                <p className="mt-1 text-sm font-medium text-gray-400">
                  Current booking performance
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
                <WalletCards
                  size={21}
                />
              </div>

            </div>


            <div className="mt-7 space-y-4">

              <SummaryRow
                label="Total Paid Revenue"
                value={`SAR ${formatMoney(
                  stats.paidRevenue
                )}`}
              />


              <SummaryRow
                label="Pending Revenue"
                value={`SAR ${formatMoney(
                  stats.pendingRevenue
                )}`}
              />


              <SummaryRow
                label="Completed Stays"
                value={
                  stats.completedBookings
                }
              />


              <SummaryRow
                label="Total Reservations"
                value={
                  bookings.length
                }
              />

            </div>

          </section>


          <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <div>

              <h2 className="text-xl font-black text-gray-900">
                Revenue by Month
              </h2>

              <p className="mt-1 text-sm font-medium text-gray-400">
                Paid booking revenue for the latest months
              </p>

            </div>


            {monthlyRevenue.length ===
            0 ? (
              <div className="flex min-h-[280px] items-center justify-center">

                <div className="text-center">

                  <TrendingUp
                    size={38}
                    className="mx-auto text-gray-300"
                  />

                  <p className="mt-4 text-sm font-bold text-gray-400">
                    No paid revenue yet
                  </p>

                </div>

              </div>
            ) : (
              <div className="mt-8 space-y-6">

                {monthlyRevenue.map(
                  (item) => {
                    const width =
                      Math.max(
                        5,
                        Math.round(
                          (
                            item.revenue /
                            maxMonthlyRevenue
                          ) *
                            100
                        )
                      );


                    return (
                      <div
                        key={
                          item.key
                        }
                      >

                        <div className="flex items-center justify-between gap-4">

                          <div>

                            <p className="text-sm font-black text-gray-800">
                              {
                                item.label
                              }
                            </p>

                            <p className="mt-1 text-xs font-bold text-gray-400">
                              {
                                item.bookings
                              }{" "}
                              paid booking
                              {item.bookings ===
                              1
                                ? ""
                                : "s"}
                            </p>

                          </div>


                          <p className="font-black text-gray-900">
                            SAR{" "}
                            {formatMoney(
                              item.revenue
                            )}
                          </p>

                        </div>


                        <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100">

                          <div
                            className="h-full rounded-full"
                            style={{
                              width:
                                `${width}%`,
                              backgroundColor:
                                "var(--primary)",
                            }}
                          />

                        </div>

                      </div>
                    );
                  }
                )}

              </div>
            )}

          </section>

        </div>


        <section className="mt-7 overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">

          <div className="border-b border-gray-100 p-6">

            <h2 className="text-xl font-black text-gray-900">
              Payment History
            </h2>


            <p className="mt-1 text-sm font-medium text-gray-400">
              Revenue and payment status for hotel reservations
            </p>

          </div>


          {bookings.length ===
          0 ? (
            <div className="flex min-h-[300px] items-center justify-center p-8">

              <div className="text-center">

                <CalendarDays
                  size={40}
                  className="mx-auto text-gray-300"
                />

                <h3 className="mt-4 font-black text-gray-800">
                  No transactions yet
                </h3>

              </div>

            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px]">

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
                      Amount
                    </TableHead>

                    <TableHead>
                      Booking Status
                    </TableHead>

                    <TableHead>
                      Payment
                    </TableHead>

                  </tr>

                </thead>


                <tbody>

                  {bookings.map(
                    (booking) => (
                      <tr
                        key={
                          booking.id
                        }
                        className="border-t border-gray-100"
                      >

                        <td className="px-6 py-5">

                          <p className="font-black text-gray-900">
                            {
                              booking.booking_reference
                            }
                          </p>

                          <p className="mt-1 text-xs font-semibold text-gray-400">
                            {formatDate(
                              booking.created_at
                            )}
                          </p>

                        </td>


                        <td className="px-6 py-5">

                          <p className="text-sm font-extrabold text-gray-700">
                            {
                              booking.guest_name
                            }
                          </p>

                        </td>


                        <td className="px-6 py-5">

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

                        </td>


                        <td className="px-6 py-5">

                          <p className="font-black text-gray-900">
                            SAR{" "}
                            {formatMoney(
                              booking.total_amount
                            )}
                          </p>

                        </td>


                        <td className="px-6 py-5">

                          <StatusBadge
                            status={
                              booking.status
                            }
                          />

                        </td>


                        <td className="px-6 py-5">

                          <PaymentBadge
                            status={
                              booking.payment_status
                            }
                          />

                        </td>

                      </tr>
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


function SummaryRow({
  label,
  value,
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-gray-50 p-4">

      <p className="text-sm font-bold text-gray-500">
        {label}
      </p>

      <p className="font-black text-gray-900">
        {value}
      </p>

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


function StatusBadge({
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
      {formatStatus(
        status
      )}
    </span>
  );
}


function PaymentBadge({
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
      {formatStatus(
        status
      )}
    </span>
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


function formatStatus(
  value
) {
  if (!value) {
    return "Unknown";
  }


  return value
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