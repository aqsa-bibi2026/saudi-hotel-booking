import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";

export default function CleaningPage() {
  const { user, profile } = useAuth();

  const [hotel, setHotel] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [requests, setRequests] = useState([]);

  const [selectedBooking, setSelectedBooking] =
    useState(null);

  const [serviceDate, setServiceDate] =
    useState("");

  const [ownerNote, setOwnerNote] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      await Promise.resolve();

      if (!supabase || !user?.id) {
        if (!cancelled) {
          setError(
            "Supabase is not connected."
          );

          setLoading(false);
        }

        return;
      }

      let hotelResult;

      if (profile?.hotel_id) {
        hotelResult = await supabase
          .from("hotels")
          .select(`
            id,
            owner_id,
            hotel_name,
            city,
            status
          `)
          .eq(
            "id",
            profile.hotel_id
          )
          .maybeSingle();

        if (
          hotelResult.error ||
          !hotelResult.data
        ) {
          hotelResult = await supabase
            .from("hotels")
            .select(`
              id,
              owner_id,
              hotel_name,
              city,
              status
            `)
            .eq(
              "owner_id",
              user.id
            )
            .order(
              "created_at",
              {
                ascending: false,
              }
            )
            .limit(1)
            .maybeSingle();
        }
      } else {
        hotelResult = await supabase
          .from("hotels")
          .select(`
            id,
            owner_id,
            hotel_name,
            city,
            status
          `)
          .eq(
            "owner_id",
            user.id
          )
          .order(
            "created_at",
            {
              ascending: false,
            }
          )
          .limit(1)
          .maybeSingle();
      }

      if (cancelled) {
        return;
      }

      if (hotelResult?.error) {
        setError(
          hotelResult.error.message ||
            "Unable to load hotel."
        );

        setLoading(false);
        return;
      }

      if (!hotelResult?.data) {
        setError(
          "No hotel is linked with this account."
        );

        setLoading(false);
        return;
      }

      const loadedHotel =
        hotelResult.data;

      const [
        bookingsResult,
        requestsResult,
      ] = await Promise.all([
        supabase
          .from("bookings")
          .select(`
            id,
            hotel_id,
            room_id,
            booking_reference,
            guest_name,
            guest_email,
            check_in,
            check_out,
            rooms_booked,
            total_amount,
            status,
            payment_status,
            created_at,
            room:rooms (
              id,
              room_name,
              room_type
            )
          `)
          .eq(
            "hotel_id",
            loadedHotel.id
          )
          .order(
            "check_out",
            {
              ascending: false,
            }
          ),

        supabase
          .from("cleaning_requests")
          .select(`
            id,
            hotel_id,
            booking_id,
            requested_by,
            assigned_team_id,
            service_date,
            status,
            owner_note,
            admin_note,
            requested_at,
            assigned_at,
            completed_at,
            created_at
          `)
          .eq(
            "hotel_id",
            loadedHotel.id
          )
          .order(
            "created_at",
            {
              ascending: false,
            }
          ),
      ]);

      if (cancelled) {
        return;
      }

      if (bookingsResult.error) {
        setError(
          bookingsResult.error.message ||
            "Unable to load bookings."
        );

        setLoading(false);
        return;
      }

      if (requestsResult.error) {
        setError(
          requestsResult.error.message ||
            "Unable to load cleaning requests."
        );

        setLoading(false);
        return;
      }

      setHotel(loadedHotel);

      setBookings(
        bookingsResult.data || []
      );

      setRequests(
        requestsResult.data || []
      );

      setError("");
      setLoading(false);
    }

    void loadPage();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);

  const requestByBooking =
    useMemo(() => {
      const map = {};

      for (const request of requests) {
        map[request.booking_id] =
          request;
      }

      return map;
    }, [requests]);

  const eligibleBookings =
    useMemo(
      () =>
        bookings.filter(
          (booking) =>
            booking.status ===
              "checked_out" &&
            booking.payment_status ===
              "paid" &&
            !requestByBooking[
              booking.id
            ]
        ),
      [
        bookings,
        requestByBooking,
      ]
    );

  const requestedBookings =
    useMemo(
      () =>
        requests.map(
          (request) => ({
            ...request,

            booking:
              bookings.find(
                (booking) =>
                  booking.id ===
                  request.booking_id
              ) || null,
          })
        ),
      [
        requests,
        bookings,
      ]
    );

  async function requestCleaning() {
    if (
      !selectedBooking
    ) {
      setError(
        "Please select an eligible booking."
      );

      return;
    }

    if (!serviceDate) {
      setError(
        "Please select cleaning service date."
      );

      return;
    }

    if (
      serviceDate <
      getToday()
    ) {
      setError(
        "Cleaning service date cannot be in the past."
      );

      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    const {
      data,
      error: requestError,
    } = await supabase.rpc(
      "request_free_cleaning",
      {
        p_booking_id:
          selectedBooking.id,

        p_service_date:
          serviceDate,

        p_owner_note:
          ownerNote.trim() ||
          null,
      }
    );

    if (requestError) {
      console.error(
        "Cleaning request error:",
        requestError
      );

      setError(
        requestError.message ||
          "Unable to submit cleaning request."
      );

      setSubmitting(false);
      return;
    }

    setRequests(
      (current) => [
        data,
        ...current,
      ]
    );

    setMessage(
      `Free cleaning requested for ${selectedBooking.booking_reference}.`
    );

    setSelectedBooking(null);
    setServiceDate("");
    setOwnerNote("");

    setSubmitting(false);
  }

  if (loading) {
    return (
      <DashboardLayout type="owner">
        <div className="flex min-h-[70vh] items-center justify-center">

          <Loader2
            size={38}
            className="animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />

        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="owner">

      <div className="mx-auto max-w-7xl pb-12">

        <div>
          <p
            className="text-sm font-black uppercase tracking-[0.14em]"
            style={{
              color:
                "var(--primary)",
            }}
          >
            Hotel Services
          </p>

          <h1 className="mt-2 text-3xl font-black text-gray-900">
            Cleaning Service
          </h1>

          <p className="mt-2 text-sm font-medium text-gray-500">
            Request free cleaning for eligible completed and paid bookings.
          </p>
        </div>

        {hotel && (
          <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">

            <p className="text-xs font-black uppercase tracking-wider text-gray-400">
              Property
            </p>

            <p className="mt-1 font-black text-gray-900">
              {hotel.hotel_name}
            </p>

          </div>
        )}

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

        <div className="mt-7 grid gap-5 sm:grid-cols-3">

          <StatCard
            label="Eligible"
            value={
              eligibleBookings.length
            }
            icon={CheckCircle2}
          />

          <StatCard
            label="Requests"
            value={
              requests.length
            }
            icon={Sparkles}
          />

          <StatCard
            label="Completed"
            value={
              requests.filter(
                (request) =>
                  request.status ===
                  "completed"
              ).length
            }
            icon={CheckCircle2}
          />

        </div>

        <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm">

          <div className="flex items-center gap-3">

            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl"
              style={{
                color:
                  "var(--primary)",

                backgroundColor:
                  "var(--primary-soft)",
              }}
            >
              <Sparkles
                size={22}
              />
            </div>

            <div>
              <h2 className="text-xl font-black text-gray-900">
                Eligible Bookings
              </h2>

              <p className="mt-1 text-sm font-medium text-gray-400">
                Checked-out and fully paid stays are eligible.
              </p>
            </div>

          </div>

          {eligibleBookings.length ===
          0 ? (
            <div className="mt-7 rounded-2xl border border-dashed border-gray-200 p-10 text-center">

              <CheckCircle2
                size={38}
                className="mx-auto text-gray-300"
              />

              <p className="mt-4 font-black text-gray-700">
                No eligible bookings
              </p>

              <p className="mt-2 text-sm font-medium text-gray-400">
                Eligible completed stays will appear here.
              </p>

            </div>
          ) : (
            <div className="mt-7 space-y-4">

              {eligibleBookings.map(
                (booking) => (
                  <div
                    key={
                      booking.id
                    }
                    className="rounded-2xl border border-gray-100 p-5"
                  >

                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

                      <div>

                        <div className="flex flex-wrap items-center gap-2">

                          <p className="font-black text-gray-900">
                            {
                              booking.booking_reference
                            }
                          </p>

                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase text-emerald-700">
                            Free Cleaning Eligible
                          </span>

                        </div>

                        <p className="mt-2 text-sm font-bold text-gray-600">
                          {
                            booking.guest_name
                          }
                        </p>

                        <p className="mt-1 text-xs font-semibold text-gray-400">
                          {booking.room?.room_name ||
                            "Room"}{" "}
                          •{" "}
                          {formatDate(
                            booking.check_in
                          )}{" "}
                          to{" "}
                          {formatDate(
                            booking.check_out
                          )}
                        </p>

                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(
                            booking
                          );

                          setServiceDate(
                            getToday()
                          );

                          setOwnerNote("");

                          setError("");
                          setMessage("");
                        }}
                        className="primary-btn"
                      >

                        <Sparkles
                          size={17}
                          className="mr-2"
                        />

                        Request Free Cleaning

                      </button>

                    </div>

                  </div>
                )
              )}

            </div>
          )}

        </section>

        <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm">

          <div className="flex items-center gap-3">

            <Clock3
              size={22}
              style={{
                color:
                  "var(--primary)",
              }}
            />

            <h2 className="text-xl font-black text-gray-900">
              Cleaning Requests
            </h2>

          </div>

          {requestedBookings.length ===
          0 ? (
            <div className="mt-7 rounded-2xl border border-dashed border-gray-200 p-10 text-center">

              <p className="font-black text-gray-700">
                No cleaning requests yet
              </p>

            </div>
          ) : (
            <div className="mt-7 space-y-4">

              {requestedBookings.map(
                (request) => (
                  <RequestCard
                    key={
                      request.id
                    }
                    request={
                      request
                    }
                  />
                )
              )}

            </div>
          )}

        </section>

        {selectedBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

            <div className="w-full max-w-lg rounded-[28px] bg-white p-6 shadow-2xl">

              <div>
                <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Free Cleaning Request
                </p>

                <h2 className="mt-2 text-xl font-black text-gray-900">
                  {
                    selectedBooking.booking_reference
                  }
                </h2>

                <p className="mt-1 text-sm font-semibold text-gray-500">
                  {
                    selectedBooking.guest_name
                  }{" "}
                  •{" "}
                  {selectedBooking.room?.room_name}
                </p>
              </div>

              <div className="mt-6">

                <label className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Cleaning Date
                </label>

                <input
                  type="date"
                  min={getToday()}
                  value={
                    serviceDate
                  }
                  onChange={(
                    event
                  ) =>
                    setServiceDate(
                      event.target.value
                    )
                  }
                  className="form-input mt-2"
                />

              </div>

              <div className="mt-5">

                <label className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Note
                </label>

                <textarea
                  rows={4}
                  value={
                    ownerNote
                  }
                  onChange={(
                    event
                  ) =>
                    setOwnerNote(
                      event.target.value
                    )
                  }
                  placeholder="Any cleaning instructions..."
                  className="form-input mt-2 resize-none"
                />

              </div>

              <div className="mt-6 flex justify-end gap-3">

                <button
                  type="button"
                  disabled={
                    submitting
                  }
                  onClick={() =>
                    setSelectedBooking(
                      null
                    )
                  }
                  className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-extrabold text-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={
                    submitting
                  }
                  onClick={
                    requestCleaning
                  }
                  className="primary-btn"
                >

                  {submitting ? (
                    <Loader2
                      size={17}
                      className="mr-2 animate-spin"
                    />
                  ) : (
                    <Send
                      size={17}
                      className="mr-2"
                    />
                  )}

                  {submitting
                    ? "Submitting..."
                    : "Submit Request"}

                </button>

              </div>

            </div>

          </div>
        )}

      </div>

    </DashboardLayout>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">

      <div className="flex items-center justify-between">

        <div>
          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {label}
          </p>

          <p className="mt-3 text-2xl font-black text-gray-900">
            {value}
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

function RequestCard({
  request,
}) {
  const booking =
    request.booking;

  return (
    <div className="rounded-2xl border border-gray-100 p-5">

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div>

          <div className="flex flex-wrap items-center gap-2">

            <p className="font-black text-gray-900">
              {booking?.booking_reference ||
                "Cleaning Request"}
            </p>

            <StatusBadge
              status={
                request.status
              }
            />

          </div>

          <p className="mt-2 text-sm font-bold text-gray-600">
            {booking?.guest_name ||
              "Guest"}
          </p>

          {request.service_date && (
            <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-gray-400">

              <CalendarDays
                size={14}
              />

              Service date:{" "}
              {formatDate(
                request.service_date
              )}

            </p>
          )}

          {request.owner_note && (
            <p className="mt-3 text-xs font-semibold text-gray-500">
              Note:{" "}
              {request.owner_note}
            </p>
          )}

          {request.admin_note && (
            <div className="mt-3 rounded-xl bg-gray-50 p-3 text-xs font-semibold text-gray-600">
              Admin:{" "}
              {request.admin_note}
            </div>
          )}

        </div>

        <div className="text-xs font-bold text-gray-400">
          Requested{" "}
          {formatDate(
            request.requested_at ||
              request.created_at
          )}
        </div>

      </div>

    </div>
  );
}

function StatusBadge({
  status,
}) {
  const styles = {
    requested:
      "bg-amber-50 text-amber-700",

    approved:
      "bg-blue-50 text-blue-700",

    assigned:
      "bg-purple-50 text-purple-700",

    in_progress:
      "bg-cyan-50 text-cyan-700",

    completed:
      "bg-emerald-50 text-emerald-700",

    rejected:
      "bg-red-50 text-red-600",

    cancelled:
      "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${
        styles[status] ||
        "bg-gray-100 text-gray-600"
      }`}
    >
      {String(status || "")
        .replaceAll("_", " ")}
    </span>
  );
}

function formatDate(value) {
  if (!value) {
    return "N/A";
  }

  return new Intl.DateTimeFormat(
    "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  ).format(
    new Date(
      `${String(value).slice(
        0,
        10
      )}T12:00:00`
    )
  );
}

function getToday() {
  const date =
    new Date();

  const year =
    date.getFullYear();

  const month =
    String(
      date.getMonth() + 1
    ).padStart(
      2,
      "0"
    );

  const day =
    String(
      date.getDate()
    ).padStart(
      2,
      "0"
    );

  return `${year}-${month}-${day}`;
}
