import {
  ArrowLeft,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Hotel,
  Loader2,
  MapPin,
  MessageSquare,
  RefreshCw,
  Star,
  Users,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
} from "react-router";

import ThemeSwitcher from "../../components/theme/ThemeSwitcher";
import useAuth from "../../hooks/useAuth";

import {
  isSupabaseConfigured,
  supabase,
} from "../../lib/supabase";


async function getCustomerBookings(
  userId
) {
  if (
    !isSupabaseConfigured ||
    !supabase
  ) {
    return {
      data: [],
      error: new Error(
        "Supabase is not connected."
      ),
    };
  }


  if (!userId) {
    return {
      data: [],
      error: new Error(
        "User account could not be found."
      ),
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
        hotel:hotels (
          id,
          hotel_name,
          city,
          country,
          cover_image_url,
          category
        ),
        room:rooms (
          id,
          room_name,
          room_type,
          bed_type,
          image_url
        )
      `
    )
    .eq(
      "customer_id",
      userId
    )
    .order(
      "created_at",
      {
        ascending: false,
      }
    );


  return {
    data: data || [],
    error,
  };
}


async function getCustomerReviews(
  userId
) {
  if (
    !supabase ||
    !userId
  ) {
    return {
      data: [],
      error: null,
    };
  }


  const {
    data,
    error,
  } = await supabase
    .from("reviews")
    .select(
      `
        id,
        booking_id,
        hotel_id,
        customer_id,
        guest_name,
        rating,
        title,
        comment,
        owner_reply,
        owner_replied_at,
        created_at
      `
    )
    .eq(
      "customer_id",
      userId
    );


  return {
    data: data || [],
    error,
  };
}


async function loadCustomerData(
  userId
) {
  const bookingResult =
    await getCustomerBookings(
      userId
    );


  if (bookingResult.error) {
    return {
      bookings: [],
      reviews: [],
      error:
        bookingResult.error,
    };
  }


  const reviewResult =
    await getCustomerReviews(
      userId
    );


  return {
    bookings:
      bookingResult.data ||
      [],

    reviews:
      reviewResult.data ||
      [],

    error:
      reviewResult.error,
  };
}


export default function MyBookingsPage() {
  const {
    user,
    profile,
  } = useAuth();


  const [
    bookings,
    setBookings,
  ] = useState([]);


  const [
    reviews,
    setReviews,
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


  const [
    message,
    setMessage,
  ] = useState("");


  const [
    statusFilter,
    setStatusFilter,
  ] = useState("all");


  const [
    selectedBooking,
    setSelectedBooking,
  ] = useState(null);


  const [
    rating,
    setRating,
  ] = useState(5);


  const [
    reviewTitle,
    setReviewTitle,
  ] = useState("");


  const [
    reviewComment,
    setReviewComment,
  ] = useState("");


  const [
    submittingReview,
    setSubmittingReview,
  ] = useState(false);


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadCustomerData(
          user?.id
        );


      if (cancelled) {
        return;
      }


      setBookings(
        result.bookings
      );


      setReviews(
        result.reviews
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
  }, [user?.id]);


  const reviewsByBooking =
    useMemo(() => {
      const map = {};


      reviews.forEach(
        (review) => {
          if (
            review.booking_id
          ) {
            map[
              review.booking_id
            ] = review;
          }
        }
      );


      return map;
    }, [reviews]);


  const filteredBookings =
    useMemo(() => {
      if (
        statusFilter ===
        "all"
      ) {
        return bookings;
      }


      return bookings.filter(
        (booking) =>
          booking.status ===
          statusFilter
      );
    }, [
      bookings,
      statusFilter,
    ]);


  const stats =
    useMemo(() => {
      return {
        total:
          bookings.length,

        upcoming:
          bookings.filter(
            (booking) =>
              booking.status ===
                "pending" ||
              booking.status ===
                "confirmed"
          ).length,

        completed:
          bookings.filter(
            (booking) =>
              booking.status ===
              "checked_out"
          ).length,

        cancelled:
          bookings.filter(
            (booking) =>
              booking.status ===
              "cancelled"
          ).length,
      };
    }, [bookings]);


  async function refreshBookings() {
    setRefreshing(true);

    setError("");

    setMessage("");


    const result =
      await loadCustomerData(
        user?.id
      );


    setBookings(
      result.bookings
    );


    setReviews(
      result.reviews
    );


    setError(
      result.error
        ? result.error.message
        : ""
    );


    setRefreshing(false);
  }


  function openReview(
    booking
  ) {
    setSelectedBooking(
      booking
    );

    setRating(5);

    setReviewTitle("");

    setReviewComment("");

    setError("");

    setMessage("");
  }


  function closeReview() {
    if (
      submittingReview
    ) {
      return;
    }


    setSelectedBooking(null);

    setRating(5);

    setReviewTitle("");

    setReviewComment("");
  }


  async function submitReview(
    event
  ) {
    event.preventDefault();


    if (
      !selectedBooking
    ) {
      return;
    }


    if (
      !reviewComment.trim()
    ) {
      setError(
        "Please write your review."
      );

      return;
    }


    if (
      rating < 1 ||
      rating > 5
    ) {
      setError(
        "Please select a rating."
      );

      return;
    }


    if (
      !supabase ||
      !user?.id
    ) {
      setError(
        "User account could not be found."
      );

      return;
    }


    setSubmittingReview(true);

    setError("");

    setMessage("");


    const payload = {
      hotel_id:
        selectedBooking.hotel_id,

      booking_id:
        selectedBooking.id,

      customer_id:
        user.id,

      guest_name:
        selectedBooking.guest_name ||
        profile?.full_name ||
        user.email ||
        "Guest",

      rating,

      title:
        reviewTitle.trim() ||
        null,

      comment:
        reviewComment.trim(),

      is_visible:
        true,
    };


    const {
      data,
      error: insertError,
    } = await supabase
      .from("reviews")
      .insert(payload)
      .select(
        `
          id,
          booking_id,
          hotel_id,
          customer_id,
          guest_name,
          rating,
          title,
          comment,
          owner_reply,
          owner_replied_at,
          created_at
        `
      )
      .single();


    if (insertError) {
      console.error(
        "Review submit error:",
        insertError
      );


      setError(
        insertError.message ||
          "Unable to submit review."
      );


      setSubmittingReview(false);

      return;
    }


    setReviews(
      (current) => [
        data,
        ...current,
      ]
    );


    setSelectedBooking(null);

    setRating(5);

    setReviewTitle("");

    setReviewComment("");


    setMessage(
      "Thank you. Your review was submitted successfully."
    );


    setSubmittingReview(false);
  }


  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f9f8]">

        <div className="text-center">

          <Loader2
            size={40}
            className="mx-auto animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />


          <p className="mt-4 text-sm font-extrabold text-gray-400">
            Loading your bookings...
          </p>

        </div>

      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#f7f9f8]">

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">

        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-7">

          <Link
            to="/"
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
                Guest Portal
              </p>

            </div>

          </Link>


          <div className="flex items-center gap-3">

            <ThemeSwitcher />


            <Link
              to="/"
              className="hidden items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-700 sm:flex"
            >
              <ArrowLeft
                size={16}
              />

              Browse Hotels
            </Link>

          </div>

        </div>

      </header>


      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-7 sm:py-10">

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">

          <div>

            <p
              className="text-sm font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Guest Account
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              My Bookings
            </h1>


            <p className="mt-2 text-sm font-medium text-gray-500">
              View your reservations, stays and reviews.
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
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700 disabled:opacity-50"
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


        {message && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">

            <CheckCircle2
              size={19}
            />

            {message}

          </div>
        )}


        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}


        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <StatCard
            title="Total Bookings"
            value={
              stats.total
            }
            icon={
              CalendarDays
            }
          />


          <StatCard
            title="Upcoming"
            value={
              stats.upcoming
            }
            icon={
              Clock3
            }
          />


          <StatCard
            title="Completed"
            value={
              stats.completed
            }
            icon={
              CheckCircle2
            }
          />


          <StatCard
            title="Cancelled"
            value={
              stats.cancelled
            }
            icon={X}
          />

        </div>


        <section className="mt-7 rounded-[24px] border border-gray-100 bg-white p-4 shadow-sm">

          <div className="flex flex-wrap gap-2">

            <FilterButton
              label="All"
              active={
                statusFilter ===
                "all"
              }
              onClick={() =>
                setStatusFilter(
                  "all"
                )
              }
            />


            <FilterButton
              label="Pending"
              active={
                statusFilter ===
                "pending"
              }
              onClick={() =>
                setStatusFilter(
                  "pending"
                )
              }
            />


            <FilterButton
              label="Confirmed"
              active={
                statusFilter ===
                "confirmed"
              }
              onClick={() =>
                setStatusFilter(
                  "confirmed"
                )
              }
            />


            <FilterButton
              label="Checked In"
              active={
                statusFilter ===
                "checked_in"
              }
              onClick={() =>
                setStatusFilter(
                  "checked_in"
                )
              }
            />


            <FilterButton
              label="Completed"
              active={
                statusFilter ===
                "checked_out"
              }
              onClick={() =>
                setStatusFilter(
                  "checked_out"
                )
              }
            />


            <FilterButton
              label="Cancelled"
              active={
                statusFilter ===
                "cancelled"
              }
              onClick={() =>
                setStatusFilter(
                  "cancelled"
                )
              }
            />

          </div>

        </section>


        <section className="mt-7">

          {filteredBookings.length ===
          0 ? (
            <div className="rounded-[28px] border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">

              <CalendarDays
                size={46}
                className="mx-auto text-gray-300"
              />


              <h2 className="mt-5 text-xl font-black text-gray-800">
                No bookings found
              </h2>


              <p className="mx-auto mt-2 max-w-md text-sm font-medium text-gray-400">
                Your hotel reservations will appear here.
              </p>


              <Link
                to="/"
                className="primary-btn mt-6 inline-flex"
              >
                Browse Hotels
              </Link>

            </div>
          ) : (
            <div className="space-y-6">

              {filteredBookings.map(
                (booking) => (
                  <BookingCard
                    key={
                      booking.id
                    }
                    booking={
                      booking
                    }
                    review={
                      reviewsByBooking[
                        booking.id
                      ]
                    }
                    onReview={() =>
                      openReview(
                        booking
                      )
                    }
                  />
                )
              )}

            </div>
          )}

        </section>

      </main>


      {selectedBooking && (
        <ReviewModal
          booking={
            selectedBooking
          }
          rating={rating}
          title={
            reviewTitle
          }
          comment={
            reviewComment
          }
          submitting={
            submittingReview
          }
          onRatingChange={
            setRating
          }
          onTitleChange={
            setReviewTitle
          }
          onCommentChange={
            setReviewComment
          }
          onClose={
            closeReview
          }
          onSubmit={
            submitReview
          }
        />
      )}

    </div>
  );
}


function BookingCard({
  booking,
  review,
  onReview,
}) {
  const hotel =
    booking.hotel;

  const room =
    booking.room;


  return (
    <article className="overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">

      <div className="grid lg:grid-cols-[280px_1fr]">

        <div className="h-56 bg-gray-100 lg:h-full">

          {room?.image_url ||
          hotel?.cover_image_url ? (
            <img
              src={
                room?.image_url ||
                hotel?.cover_image_url
              }
              alt={
                hotel?.hotel_name ||
                "Hotel"
              }
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[220px] items-center justify-center">

              <Hotel
                size={46}
                className="text-gray-300"
              />

            </div>
          )}

        </div>


        <div className="p-6 sm:p-7">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

            <div>

              <div className="flex flex-wrap items-center gap-2">

                <h2 className="text-xl font-black text-gray-900">
                  {hotel?.hotel_name ||
                    "Hotel"}
                </h2>


                <StatusBadge
                  status={
                    booking.status
                  }
                />

              </div>


              <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-gray-400">

                <MapPin
                  size={15}
                />

                <span>
                  {[
                    hotel?.city,
                    hotel?.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>

              </div>

            </div>


            <div className="sm:text-right">

              <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                Booking Reference
              </p>


              <p className="mt-1 font-black text-gray-900">
                {
                  booking.booking_reference
                }
              </p>

            </div>

          </div>


          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <InfoBox
              icon={
                BedDouble
              }
              label="Room"
              value={
                room?.room_name ||
                "Room"
              }
              subValue={
                room?.room_type ||
                ""
              }
            />


            <InfoBox
              icon={
                CalendarDays
              }
              label="Check In"
              value={formatDate(
                booking.check_in
              )}
            />


            <InfoBox
              icon={
                CalendarDays
              }
              label="Check Out"
              value={formatDate(
                booking.check_out
              )}
            />


            <InfoBox
              icon={Users}
              label="Guests"
              value={`${booking.guests} guest${
                Number(
                  booking.guests
                ) === 1
                  ? ""
                  : "s"
              }`}
              subValue={`${booking.rooms_booked} room${
                Number(
                  booking.rooms_booked
                ) === 1
                  ? ""
                  : "s"
              }`}
            />

          </div>


          <div className="mt-6 flex flex-col gap-4 border-t border-gray-100 pt-6 sm:flex-row sm:items-center sm:justify-between">

            <div>

              <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                Total Amount
              </p>


              <p className="mt-1 text-2xl font-black text-gray-900">
                SAR{" "}
                {formatMoney(
                  booking.total_amount
                )}
              </p>


              <p className="mt-1 text-xs font-bold text-gray-400">
                Payment:{" "}
                {formatStatus(
                  booking.payment_status
                )}
              </p>

            </div>


            <div className="flex flex-wrap gap-3">

              <Link
                to={`/hotel/${booking.hotel_id}`}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-700 hover:bg-gray-50"
              >
                View Hotel
              </Link>


              {booking.status ===
                "checked_out" &&
                !review && (
                  <button
                    type="button"
                    onClick={
                      onReview
                    }
                    className="primary-btn"
                  >
                    <MessageSquare
                      size={16}
                      className="mr-2"
                    />

                    Write Review
                  </button>
                )}


              {review && (
                <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-extrabold text-amber-700">

                  <Star
                    size={16}
                    fill="currentColor"
                  />

                  {review.rating}/5 Reviewed

                </div>
              )}

            </div>

          </div>


          {review && (
            <div className="mt-5 rounded-2xl bg-gray-50 p-5">

              <div className="flex items-center gap-1">

                {Array.from({
                  length: 5,
                }).map(
                  (_, index) => (
                    <Star
                      key={index}
                      size={16}
                      fill={
                        index <
                        review.rating
                          ? "currentColor"
                          : "none"
                      }
                      className={
                        index <
                        review.rating
                          ? "text-amber-400"
                          : "text-gray-300"
                      }
                    />
                  )
                )}

              </div>


              {review.title && (
                <p className="mt-3 font-black text-gray-800">
                  {review.title}
                </p>
              )}


              <p className="mt-2 text-sm font-medium leading-6 text-gray-600">
                {review.comment}
              </p>


              {review.owner_reply && (
                <div
                  className="mt-4 rounded-xl p-4"
                  style={{
                    backgroundColor:
                      "var(--primary-soft)",
                  }}
                >

                  <p
                    className="text-xs font-black uppercase tracking-wider"
                    style={{
                      color:
                        "var(--primary)",
                    }}
                  >
                    Hotel Response
                  </p>


                  <p className="mt-2 text-sm font-medium leading-6 text-gray-700">
                    {review.owner_reply}
                  </p>

                </div>
              )}

            </div>
          )}

        </div>

      </div>

    </article>
  );
}


function ReviewModal({
  booking,
  rating,
  title,
  comment,
  submitting,
  onRatingChange,
  onTitleChange,
  onCommentChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">

      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-white shadow-2xl">

        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">

          <div>

            <p className="text-xs font-black uppercase tracking-wider text-gray-400">
              Guest Review
            </p>


            <h2 className="mt-1 text-xl font-black text-gray-900">
              Rate Your Stay
            </h2>

          </div>


          <button
            type="button"
            onClick={
              onClose
            }
            disabled={
              submitting
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-500 disabled:opacity-50"
          >
            <X size={19} />
          </button>

        </div>


        <form
          onSubmit={
            onSubmit
          }
          className="p-6"
        >

          <div className="rounded-2xl bg-gray-50 p-4">

            <p className="font-black text-gray-800">
              {booking.hotel
                ?.hotel_name ||
                "Hotel"}
            </p>


            <p className="mt-1 text-xs font-bold text-gray-400">
              {
                booking.booking_reference
              }
            </p>

          </div>


          <div className="mt-6">

            <p className="text-sm font-black text-gray-700">
              Your Rating
            </p>


            <div className="mt-3 flex gap-2">

              {[1, 2, 3, 4, 5].map(
                (value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() =>
                      onRatingChange(
                        value
                      )
                    }
                    className="rounded-xl p-1"
                  >
                    <Star
                      size={32}
                      fill={
                        value <=
                        rating
                          ? "currentColor"
                          : "none"
                      }
                      className={
                        value <=
                        rating
                          ? "text-amber-400"
                          : "text-gray-300"
                      }
                    />
                  </button>
                )
              )}

            </div>

          </div>


          <label className="mt-6 block">

            <span className="mb-2 block text-sm font-extrabold text-gray-700">
              Review Title
            </span>


            <input
              value={
                title
              }
              onChange={(
                event
              ) =>
                onTitleChange(
                  event.target
                    .value
                )
              }
              className="form-input"
              placeholder="For example: Excellent stay"
              maxLength={100}
            />

          </label>


          <label className="mt-5 block">

            <span className="mb-2 block text-sm font-extrabold text-gray-700">
              Your Review *
            </span>


            <textarea
              value={
                comment
              }
              onChange={(
                event
              ) =>
                onCommentChange(
                  event.target
                    .value
                )
              }
              rows={6}
              className="form-input resize-none"
              placeholder="Tell us about your experience..."
              maxLength={1000}
            />

          </label>


          <div className="mt-6 flex justify-end gap-3">

            <button
              type="button"
              onClick={
                onClose
              }
              disabled={
                submitting
              }
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-600 disabled:opacity-50"
            >
              Cancel
            </button>


            <button
              type="submit"
              disabled={
                submitting
              }
              className="primary-btn min-w-[150px] justify-center disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2
                    size={16}
                    className="mr-2 animate-spin"
                  />

                  Submitting...
                </>
              ) : (
                <>
                  <Star
                    size={16}
                    className="mr-2"
                  />

                  Submit Review
                </>
              )}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}


function StatCard({
  title,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">

      <div className="flex items-center justify-between gap-4">

        <div>

          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {title}
          </p>


          <p className="mt-2 text-2xl font-black text-gray-900">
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


function InfoBox({
  icon: Icon,
  label,
  value,
  subValue,
}) {
  return (
    <div className="rounded-2xl bg-gray-50 p-4">

      <div className="flex items-center gap-2 text-gray-400">

        <Icon size={16} />

        <p className="text-xs font-black uppercase tracking-wider">
          {label}
        </p>

      </div>


      <p className="mt-3 text-sm font-black text-gray-800">
        {value}
      </p>


      {subValue && (
        <p className="mt-1 text-xs font-bold text-gray-400">
          {subValue}
        </p>
      )}

    </div>
  );
}


function FilterButton({
  label,
  active,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={
        onClick
      }
      className={`rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
        active
          ? ""
          : "bg-gray-50 text-gray-500 hover:bg-gray-100"
      }`}
      style={
        active
          ? {
              color:
                "var(--primary)",
              backgroundColor:
                "var(--primary-soft)",
            }
          : undefined
      }
    >
      {label}
    </button>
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
      {status ===
      "checked_out"
        ? "Completed"
        : formatStatus(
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


  const [
    year,
    month,
    day,
  ] = value.split(
    "-"
  );


  const date =
    new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );


  return date.toLocaleDateString(
    "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}
