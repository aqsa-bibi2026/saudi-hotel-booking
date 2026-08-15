import {
  CheckCircle2,
  Loader2,
  MessageSquare,
  RefreshCw,
  Reply,
  Search,
  Star,
  UserRound,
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


async function getHotelReviews(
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
    .from("reviews")
    .select(
      `
        id,
        hotel_id,
        booking_id,
        customer_id,
        guest_name,
        rating,
        title,
        comment,
        owner_reply,
        owner_replied_at,
        is_visible,
        created_at,
        updated_at,
        booking:bookings (
          booking_reference,
          check_in,
          check_out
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


async function loadReviewsPage(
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
      reviews: [],
      error: hotelError,
    };
  }


  if (!hotel) {
    return {
      hotel: null,
      reviews: [],
      error: new Error(
        "No hotel is linked with this account."
      ),
    };
  }


  const {
    data,
    error,
  } = await getHotelReviews(
    hotel.id
  );


  return {
    hotel,
    reviews: data || [],
    error,
  };
}


export default function ReviewsPage() {
  const {
    user,
    profile,
  } = useAuth();


  const [
    hotel,
    setHotel,
  ] = useState(null);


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
    search,
    setSearch,
  ] = useState("");


  const [
    ratingFilter,
    setRatingFilter,
  ] = useState("all");


  const [
    replyingId,
    setReplyingId,
  ] = useState(null);


  const [
    replyText,
    setReplyText,
  ] = useState("");


  const [
    savingReply,
    setSavingReply,
  ] = useState(false);


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadReviewsPage(
          user?.id,
          profile?.hotel_id
        );


      if (cancelled) {
        return;
      }


      setHotel(
        result.hotel
      );


      setReviews(
        result.reviews || []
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
      const total =
        reviews.length;


      const average =
        total > 0
          ? reviews.reduce(
              (
                sum,
                review
              ) =>
                sum +
                Number(
                  review.rating ||
                    0
                ),
              0
            ) / total
          : 0;


      const replied =
        reviews.filter(
          (review) =>
            Boolean(
              review.owner_reply
            )
        ).length;


      const waiting =
        reviews.filter(
          (review) =>
            !review.owner_reply
        ).length;


      return {
        total,
        average,
        replied,
        waiting,
      };
    }, [reviews]);


  const filteredReviews =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();


      return reviews.filter(
        (review) => {
          const matchesRating =
            ratingFilter ===
              "all" ||
            String(
              review.rating
            ) ===
              ratingFilter;


          const searchable =
            [
              review.guest_name,
              review.title,
              review.comment,
              review.booking
                ?.booking_reference,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();


          const matchesSearch =
            !query ||
            searchable.includes(
              query
            );


          return (
            matchesRating &&
            matchesSearch
          );
        }
      );
    }, [
      reviews,
      search,
      ratingFilter,
    ]);


  async function refreshReviews() {
    setRefreshing(true);

    setError("");

    setMessage("");


    const result =
      await loadReviewsPage(
        user?.id,
        profile?.hotel_id
      );


    setHotel(
      result.hotel
    );


    setReviews(
      result.reviews || []
    );


    setError(
      result.error
        ? result.error.message
        : ""
    );


    setRefreshing(false);
  }


  function startReply(
    review
  ) {
    setReplyingId(
      review.id
    );


    setReplyText(
      review.owner_reply || ""
    );


    setError("");

    setMessage("");
  }


  function cancelReply() {
    setReplyingId(null);

    setReplyText("");
  }


  async function saveReply(
    reviewId
  ) {
    const cleanReply =
      replyText.trim();


    if (!cleanReply) {
      setError(
        "Please write a reply first."
      );

      return;
    }


    if (!supabase) {
      setError(
        "Supabase is not connected."
      );

      return;
    }


    setSavingReply(true);

    setError("");

    setMessage("");


    const {
      data,
      error: updateError,
    } = await supabase
      .from("reviews")
      .update({
        owner_reply:
          cleanReply,

        owner_replied_at:
          new Date().toISOString(),
      })
      .eq(
        "id",
        reviewId
      )
      .select(
        `
          id,
          hotel_id,
          booking_id,
          customer_id,
          guest_name,
          rating,
          title,
          comment,
          owner_reply,
          owner_replied_at,
          is_visible,
          created_at,
          updated_at,
          booking:bookings (
            booking_reference,
            check_in,
            check_out
          )
        `
      )
      .single();


    if (updateError) {
      console.error(
        "Review reply error:",
        updateError
      );


      setError(
        updateError.message ||
          "Unable to save reply."
      );


      setSavingReply(false);

      return;
    }


    setReviews(
      (current) =>
        current.map(
          (review) =>
            review.id ===
            reviewId
              ? data
              : review
        )
    );


    setReplyingId(null);

    setReplyText("");


    setMessage(
      "Reply saved successfully."
    );


    setSavingReply(false);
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
              Loading reviews...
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
              Guest Experience
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Reviews
            </h1>


            <p className="mt-2 text-sm font-medium text-gray-500">
              {hotel
                ? `Manage guest feedback for ${hotel.hotel_name}.`
                : "Manage guest feedback."}
            </p>

          </div>


          <button
            type="button"
            onClick={
              refreshReviews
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


        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Total Reviews"
            value={
              stats.total
            }
            text="Guest reviews"
            icon={
              MessageSquare
            }
          />


          <StatCard
            title="Average Rating"
            value={
              stats.total > 0
                ? `${stats.average.toFixed(
                    1
                  )} / 5`
                : "0 / 5"
            }
            text="Overall rating"
            icon={Star}
          />


          <StatCard
            title="Replied"
            value={
              stats.replied
            }
            text="Owner responses"
            icon={Reply}
          />


          <StatCard
            title="Waiting Reply"
            value={
              stats.waiting
            }
            text="Need your response"
            icon={
              UserRound
            }
          />

        </div>


        <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

          <div className="grid gap-4 md:grid-cols-[1fr_200px]">

            <div className="relative">

              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />


              <input
                value={search}
                onChange={(
                  event
                ) =>
                  setSearch(
                    event.target
                      .value
                  )
                }
                className="form-input pl-11"
                placeholder="Search guest, review or booking..."
              />

            </div>


            <select
              value={
                ratingFilter
              }
              onChange={(
                event
              ) =>
                setRatingFilter(
                  event.target
                    .value
                )
              }
              className="form-input"
            >
              <option value="all">
                All Ratings
              </option>

              <option value="5">
                5 Stars
              </option>

              <option value="4">
                4 Stars
              </option>

              <option value="3">
                3 Stars
              </option>

              <option value="2">
                2 Stars
              </option>

              <option value="1">
                1 Star
              </option>
            </select>

          </div>

        </section>


        <section className="mt-7">

          {filteredReviews.length ===
          0 ? (
            <div className="rounded-[28px] border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">

              <MessageSquare
                size={44}
                className="mx-auto text-gray-300"
              />


              <h2 className="mt-5 text-xl font-black text-gray-800">
                No reviews yet
              </h2>


              <p className="mx-auto mt-2 max-w-md text-sm font-medium text-gray-400">
                Guest reviews will appear here after customers complete their stay and submit feedback.
              </p>

            </div>
          ) : (
            <div className="space-y-5">

              {filteredReviews.map(
                (review) => (
                  <ReviewCard
                    key={
                      review.id
                    }
                    review={
                      review
                    }
                    replying={
                      replyingId ===
                      review.id
                    }
                    replyText={
                      replyText
                    }
                    savingReply={
                      savingReply
                    }
                    onStartReply={() =>
                      startReply(
                        review
                      )
                    }
                    onCancelReply={
                      cancelReply
                    }
                    onReplyChange={
                      setReplyText
                    }
                    onSaveReply={() =>
                      saveReply(
                        review.id
                      )
                    }
                  />
                )
              )}

            </div>
          )}

        </section>

      </div>

    </DashboardLayout>
  );
}


function ReviewCard({
  review,
  replying,
  replyText,
  savingReply,
  onStartReply,
  onCancelReply,
  onReplyChange,
  onSaveReply,
}) {
  return (
    <article className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">

        <div className="flex items-start gap-4">

          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-black"
            style={{
              color:
                "var(--primary)",
              backgroundColor:
                "var(--primary-soft)",
            }}
          >
            {getInitials(
              review.guest_name
            )}
          </div>


          <div>

            <h2 className="font-black text-gray-900">
              {review.guest_name}
            </h2>


            <div className="mt-2 flex items-center gap-1">

              {Array.from({
                length: 5,
              }).map(
                (_, index) => (
                  <Star
                    key={index}
                    size={16}
                    fill={
                      index <
                      Number(
                        review.rating
                      )
                        ? "currentColor"
                        : "none"
                    }
                    className={
                      index <
                      Number(
                        review.rating
                      )
                        ? "text-amber-400"
                        : "text-gray-200"
                    }
                  />
                )
              )}


              <span className="ml-2 text-xs font-black text-gray-500">
                {review.rating}/5
              </span>

            </div>

          </div>

        </div>


        <div className="text-left sm:text-right">

          <p className="text-xs font-bold text-gray-400">
            {formatDate(
              review.created_at
            )}
          </p>


          {review.booking
            ?.booking_reference && (
            <p className="mt-1 text-xs font-black text-gray-500">
              {
                review.booking
                  .booking_reference
              }
            </p>
          )}

        </div>

      </div>


      <div className="mt-6">

        {review.title && (
          <h3 className="text-lg font-black text-gray-900">
            {review.title}
          </h3>
        )}


        <p className="mt-2 whitespace-pre-line text-sm font-medium leading-7 text-gray-600">
          {review.comment}
        </p>

      </div>


      {review.owner_reply &&
        !replying && (
          <div
            className="mt-6 rounded-2xl border p-5"
            style={{
              borderColor:
                "var(--primary-soft)",
              backgroundColor:
                "var(--primary-soft)",
            }}
          >

            <div className="flex items-center gap-2">

              <Reply
                size={17}
                style={{
                  color:
                    "var(--primary)",
                }}
              />

              <p
                className="text-sm font-black"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                Hotel Response
              </p>

            </div>


            <p className="mt-3 whitespace-pre-line text-sm font-medium leading-7 text-gray-700">
              {
                review.owner_reply
              }
            </p>


            {review.owner_replied_at && (
              <p className="mt-3 text-xs font-bold text-gray-400">
                Replied{" "}
                {formatDate(
                  review.owner_replied_at
                )}
              </p>
            )}

          </div>
        )}


      {replying && (
        <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-5">

          <p className="text-sm font-black text-gray-800">
            Reply to guest
          </p>


          <textarea
            value={
              replyText
            }
            onChange={(
              event
            ) =>
              onReplyChange(
                event.target
                  .value
              )
            }
            rows={5}
            className="form-input mt-3 resize-none bg-white"
            placeholder="Write a professional response..."
          />


          <div className="mt-4 flex flex-wrap justify-end gap-3">

            <button
              type="button"
              onClick={
                onCancelReply
              }
              disabled={
                savingReply
              }
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-600 disabled:opacity-50"
            >
              Cancel
            </button>


            <button
              type="button"
              onClick={
                onSaveReply
              }
              disabled={
                savingReply
              }
              className="primary-btn disabled:opacity-50"
            >
              {savingReply ? (
                <>
                  <Loader2
                    size={16}
                    className="mr-2 animate-spin"
                  />

                  Saving...
                </>
              ) : (
                <>
                  <Reply
                    size={16}
                    className="mr-2"
                  />

                  Save Reply
                </>
              )}
            </button>

          </div>

        </div>
      )}


      {!replying && (
        <div className="mt-6 flex justify-end">

          <button
            type="button"
            onClick={
              onStartReply
            }
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-700 hover:bg-gray-50"
          >
            <Reply size={16} />

            {review.owner_reply
              ? "Edit Reply"
              : "Reply"}
          </button>

        </div>
      )}

    </article>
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


function getInitials(
  name
) {
  if (!name) {
    return "G";
  }


  return name
    .split(" ")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0)
    )
    .join("")
    .slice(0, 2)
    .toUpperCase();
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