import {
  ArrowLeft,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Hotel,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useParams,
} from "react-router";

import ThemeSwitcher from "../components/theme/ThemeSwitcher";
import useAuth from "../hooks/useAuth";

import {
  isSupabaseConfigured,
  supabase,
} from "../lib/supabase";


const EMPTY_FORM = {
  guestName: "",
  guestEmail: "",
  guestPhone: "",
  checkIn: "",
  checkOut: "",
  guests: 1,
  roomsBooked: 1,
  specialRequests: "",
};


async function getPublicHotel(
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


  let query = supabase
    .from("hotels")
    .select(
      `
        id,
        hotel_name,
        business_name,
        email,
        phone,
        hotel_address,
        city,
        country,
        google_maps_url,
        description,
        number_of_rooms,
        category,
        cover_image_url,
        logo_url,
        status,
        is_verified
      `
    )
    .in(
      "status",
      [
        "approved",
        "active",
      ]
    )
    .eq(
      "is_verified",
      true
    );


  if (hotelId) {
    query = query.eq(
      "id",
      hotelId
    );
  }


  const {
    data,
    error,
  } = await query
    .limit(1)
    .maybeSingle();


  return {
    data,
    error,
  };
}


async function getHotelRooms(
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


  const {
    data,
    error,
  } = await supabase
    .from("rooms")
    .select(
      `
        id,
        hotel_id,
        room_name,
        room_type,
        description,
        price_per_night,
        total_rooms,
        available_rooms,
        max_guests,
        bed_type,
        room_size_sqm,
        amenities,
        image_url,
        is_active
      `
    )
    .eq(
      "hotel_id",
      hotelId
    )
    .eq(
      "is_active",
      true
    )
    .order(
      "price_per_night",
      {
        ascending: true,
      }
    );


  return {
    data: data || [],
    error,
  };
}



async function getHotelGallery(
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

  const {
    data,
    error,
  } = await supabase
    .from("hotel_gallery")
    .select(`
      id,
      hotel_id,
      image_url
    `)
    .eq(
      "hotel_id",
      hotelId
    );

  return {
    data: data || [],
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


  const {
    data,
    error,
  } = await supabase
    .from("reviews")
    .select(
      `
        id,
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
      "hotel_id",
      hotelId
    )
    .eq(
      "is_visible",
      true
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


async function loadHotelPage(
  hotelId
) {
  const hotelResult =
    await getPublicHotel(
      hotelId
    );


  if (
    hotelResult.error ||
    !hotelResult.data
  ) {
    return {
      hotel:
        hotelResult.data,
      rooms: [],
      reviews: [],
      gallery: [],
      error:
        hotelResult.error ||
        new Error(
          "Hotel could not be found."
        ),
    };
  }


  const [
    roomResult,
    reviewResult,
    galleryResult,
  ] = await Promise.all([
    getHotelRooms(
      hotelResult.data.id
    ),

    getHotelReviews(
      hotelResult.data.id
    ),

    getHotelGallery(
      hotelResult.data.id
    ),
  ]);


  return {
    hotel:
      hotelResult.data,

    rooms:
      roomResult.data || [],

    reviews:
      reviewResult.data ||
      [],

    gallery:
      galleryResult.data || [],

    error:
      roomResult.error ||
      reviewResult.error ||
      null,
  };
}


export default function HotelDetailsPage() {
  const {
    hotelId,
  } = useParams();


  const {
    user,
    profile,
  } = useAuth();


  const [
    hotel,
    setHotel,
  ] = useState(null);


  const [
    rooms,
    setRooms,
  ] = useState([]);


  const [
    reviews,
    setReviews,
  ] = useState([]);


  const [
    gallery,
    setGallery,
  ] = useState([]);


  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    error,
    setError,
  ] = useState("");


  const [
    message,
    setMessage,
  ] = useState("");


  const [
    selectedRoom,
    setSelectedRoom,
  ] = useState(null);


  const [
    form,
    setForm,
  ] = useState(
    EMPTY_FORM
  );


  const [
    availability,
    setAvailability,
  ] = useState(null);


  const [
    checkingAvailability,
    setCheckingAvailability,
  ] = useState(false);


  const [
    booking,
    setBooking,
  ] = useState(false);


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadHotelPage(
          hotelId
        );


      if (cancelled) {
        return;
      }


      setHotel(
        result.hotel
      );


      setRooms(
        result.rooms
      );


      setReviews(
        result.reviews
      );


      setGallery(
        result.gallery || []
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
  }, [hotelId]);


  const averageRating =
    useMemo(() => {
      if (
        reviews.length === 0
      ) {
        return 0;
      }


      return (
        reviews.reduce(
          (
            total,
            review
          ) =>
            total +
            Number(
              review.rating ||
                0
            ),
          0
        ) /
        reviews.length
      );
    }, [reviews]);


  const nights =
    useMemo(() => {
      if (
        !form.checkIn ||
        !form.checkOut
      ) {
        return 0;
      }


      const start =
        new Date(
          `${form.checkIn}T00:00:00`
        );


      const end =
        new Date(
          `${form.checkOut}T00:00:00`
        );


      const difference =
        Math.round(
          (
            end.getTime() -
            start.getTime()
          ) /
            86400000
        );


      return Math.max(
        difference,
        0
      );
    }, [
      form.checkIn,
      form.checkOut,
    ]);


  const totalAmount =
    useMemo(() => {
      if (
        !selectedRoom ||
        nights < 1
      ) {
        return 0;
      }


      return (
        Number(
          selectedRoom.price_per_night ||
            0
        ) *
        nights *
        Number(
          form.roomsBooked ||
            1
        )
      );
    }, [
      selectedRoom,
      nights,
      form.roomsBooked,
    ]);


  function openBooking(
    room
  ) {
    if (!user) {
      return;
    }


    setSelectedRoom(
      room
    );


    setForm({
      ...EMPTY_FORM,

      guestName:
        profile?.full_name ||
        "",

      guestEmail:
        user?.email ||
        "",
    });


    setAvailability(null);

    setError("");

    setMessage("");
  }


  function closeBooking() {
    if (booking) {
      return;
    }


    setSelectedRoom(null);

    setForm(
      EMPTY_FORM
    );

    setAvailability(null);
  }


  function handleChange(
    event
  ) {
    const {
      name,
      value,
    } = event.target;


    setForm(
      (current) => ({
        ...current,
        [name]: value,
      })
    );


    if (
      name === "checkIn" ||
      name === "checkOut"
    ) {
      setAvailability(null);
    }


    setError("");

    setMessage("");
  }


  function changeGuests(
    amount
  ) {
    setForm(
      (current) => ({
        ...current,

        guests:
          Math.max(
            1,
            Number(
              current.guests
            ) + amount
          ),
      })
    );
  }


  function changeRooms(
    amount
  ) {
    setForm(
      (current) => ({
        ...current,

        roomsBooked:
          Math.max(
            1,
            Number(
              current.roomsBooked
            ) + amount
          ),
      })
    );


    setAvailability(null);
  }


  async function checkAvailability() {
    if (
      !supabase ||
      !hotel?.id ||
      !selectedRoom
    ) {
      return false;
    }


    if (
      !form.checkIn ||
      !form.checkOut
    ) {
      setError(
        "Please select check-in and check-out dates."
      );

      return false;
    }


    if (
      form.checkOut <=
      form.checkIn
    ) {
      setError(
        "Check-out date must be after check-in date."
      );

      return false;
    }


    setCheckingAvailability(
      true
    );

    setError("");

    setAvailability(null);


    const {
      data,
      error:
        availabilityError,
    } = await supabase.rpc(
      "get_approved_room_availability",
      {
        p_hotel_id:
          hotel.id,

        p_check_in:
          form.checkIn,

        p_check_out:
          form.checkOut,
      }
    );


    if (
      availabilityError
    ) {
      console.error(
        "Availability error:",
        availabilityError
      );


      setError(
        availabilityError.message ||
          "Unable to check room availability."
      );


      setCheckingAvailability(
        false
      );

      return false;
    }


    const roomAvailability =
      (data || []).find(
        (item) =>
          item.room_id ===
          selectedRoom.id
      );


    const remaining =
      Number(
        roomAvailability
          ?.remaining_rooms ||
          0
      );


    setAvailability(
      remaining
    );


    setCheckingAvailability(
      false
    );


    if (
      remaining <
      Number(
        form.roomsBooked
      )
    ) {
      setError(
        remaining > 0
          ? `Only ${remaining} room(s) are available for these dates.`
          : "This room is fully booked for the selected dates."
      );

      return false;
    }


    return true;
  }


  async function submitBooking(
    event
  ) {
    event.preventDefault();


    if (
      !user ||
      !supabase ||
      !selectedRoom
    ) {
      return;
    }


    if (
      !form.guestName.trim()
    ) {
      setError(
        "Guest name is required."
      );

      return;
    }


    if (
      !form.guestEmail.trim()
    ) {
      setError(
        "Guest email is required."
      );

      return;
    }


    if (
      !form.checkIn ||
      !form.checkOut
    ) {
      setError(
        "Please select your stay dates."
      );

      return;
    }


    if (
      form.checkOut <=
      form.checkIn
    ) {
      setError(
        "Check-out date must be after check-in date."
      );

      return;
    }


    const maxCapacity =
      Number(
        selectedRoom.max_guests ||
          1
      ) *
      Number(
        form.roomsBooked
      );


    if (
      Number(
        form.guests
      ) >
      maxCapacity
    ) {
      setError(
        `Maximum capacity is ${maxCapacity} guest(s) for ${form.roomsBooked} room(s).`
      );

      return;
    }


    setBooking(true);

    setError("");

    setMessage("");


    const {
      data,
      error:
        bookingError,
    } = await supabase.rpc(
      "create_approved_hotel_booking",
      {
        p_room_id:
          selectedRoom.id,

        p_guest_name:
          form.guestName.trim(),

        p_guest_email:
          form.guestEmail.trim(),

        p_guest_phone:
          form.guestPhone.trim() ||
          null,

        p_check_in:
          form.checkIn,

        p_check_out:
          form.checkOut,

        p_guests:
          Number(
            form.guests
          ),

        p_rooms_booked:
          Number(
            form.roomsBooked
          ),

        p_special_requests:
          form.specialRequests.trim() ||
          null,
      }
    );


    if (bookingError) {
      console.error(
        "Booking error:",
        bookingError
      );


      setError(
        bookingError.message ||
          "Unable to create booking."
      );


      setBooking(false);

      return;
    }


    const createdBooking =
      Array.isArray(data)
        ? data[0]
        : data;


    setSelectedRoom(null);

    setAvailability(null);

    setForm(
      EMPTY_FORM
    );


    setMessage(
      createdBooking
        ?.booking_reference
        ? `Booking created successfully. Reference: ${createdBooking.booking_reference}`
        : "Booking created successfully."
    );


    setBooking(false);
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


          <p className="mt-4 text-sm font-bold text-gray-400">
            Loading hotel...
          </p>

        </div>

      </div>
    );
  }


  if (!hotel) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f9f8] p-5">

        <div className="max-w-lg rounded-[28px] bg-white p-8 text-center shadow-sm">

          <Hotel
            size={44}
            className="mx-auto text-gray-300"
          />


          <h1 className="mt-5 text-2xl font-black text-gray-900">
            Hotel not found
          </h1>


          <p className="mt-3 text-sm font-medium text-gray-500">
            {error ||
              "This hotel is unavailable."}
          </p>


          <Link
            to="/"
            className="primary-btn mt-6 inline-flex"
          >
            Back to Hotels
          </Link>

        </div>

      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#f7f9f8]">

      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">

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

              <p className="text-xl font-black text-gray-900">
                StaySaudi
              </p>

              <p className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-400">
                Saudi Hotel Booking
              </p>

            </div>

          </Link>


          <div className="flex items-center gap-3">

            <ThemeSwitcher />


            {user && (
              <Link
                to="/my-bookings"
                className="hidden rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-700 sm:block"
              >
                My Bookings
              </Link>
            )}


            {!user && (
              <Link
                to="/login"
                className="primary-btn"
              >
                Sign In
              </Link>
            )}

          </div>

        </div>

      </header>


      <main>

        <section className="relative">

          <div className="h-[360px] bg-gray-200 sm:h-[430px]">

            {hotel.cover_image_url ? (
              <img
                src={
                  hotel.cover_image_url
                }
                alt={
                  hotel.hotel_name
                }
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full items-center justify-center"
                style={{
                  backgroundColor:
                    "var(--primary-soft)",
                }}
              >
                <Hotel
                  size={80}
                  style={{
                    color:
                      "var(--primary)",
                  }}
                />
              </div>
            )}

          </div>


          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />


          <div className="absolute bottom-0 left-0 right-0">

            <div className="mx-auto max-w-7xl px-5 pb-8 sm:px-7">

              <Link
                to="/"
                className="mb-5 inline-flex items-center gap-2 text-sm font-extrabold text-white/80"
              >
                <ArrowLeft
                  size={17}
                />

                Back to Hotels
              </Link>


              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

                <div>

                  <div className="flex flex-wrap gap-2">

                    <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-black text-gray-700">
                      {hotel.category}
                    </span>


                    <span className="flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-black text-white">
                      <ShieldCheck
                        size={13}
                      />

                      Verified
                    </span>

                  </div>


                  <h1 className="mt-4 text-3xl font-black text-white sm:text-4xl">
                    {hotel.hotel_name}
                  </h1>


                  <p className="mt-3 flex items-center gap-2 text-sm font-bold text-white/80">
                    <MapPin
                      size={16}
                    />

                    {hotel.city},{" "}
                    {hotel.country}
                  </p>

                </div>


                <div className="rounded-2xl bg-white/95 px-5 py-4 backdrop-blur">

                  <div className="flex items-center gap-2">

                    <Star
                      size={20}
                      className="text-amber-400"
                      fill="currentColor"
                    />


                    <span className="text-xl font-black text-gray-900">
                      {reviews.length >
                      0
                        ? averageRating.toFixed(
                            1
                          )
                        : "New"}
                    </span>

                  </div>


                  <p className="mt-1 text-xs font-bold text-gray-400">
                    {reviews.length}{" "}
                    {reviews.length ===
                    1
                      ? "review"
                      : "reviews"}
                  </p>

                </div>

              </div>

            </div>

          </div>

        </section>


        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-7">

          {message && (
            <div className="mb-7 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-sm font-bold text-emerald-700">

              <CheckCircle2
                size={20}
              />

              {message}

            </div>
          )}


          <div className="grid gap-7 lg:grid-cols-[1.5fr_0.7fr]">

            <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

              <h2 className="text-2xl font-black text-gray-900">
                About this hotel
              </h2>


              <p className="mt-5 whitespace-pre-line text-sm font-medium leading-8 text-gray-600">
                {hotel.description ||
                  "Hotel description is not available."}
              </p>

            </section>


            <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm">

              <h2 className="text-lg font-black text-gray-900">
                Property Information
              </h2>


              <div className="mt-5 space-y-4">

                <PropertyRow
                  label="Location"
                  value={`${hotel.city}, ${hotel.country}`}
                />


                <PropertyRow
                  label="Category"
                  value={
                    hotel.category
                  }
                />


                <PropertyRow
                  label="Hotel Rooms"
                  value={
                    hotel.number_of_rooms
                  }
                />


                <PropertyRow
                  label="Available Room Types"
                  value={
                    rooms.length
                  }
                />

              </div>

            </section>

          </div>


          {gallery.length > 0 && (
          <section className="mt-10">

            <div>

              <p
                className="text-sm font-black uppercase tracking-[0.13em]"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                Photos
              </p>

              <h2 className="mt-2 text-3xl font-black text-gray-900">
                Hotel Gallery
              </h2>

              <p className="mt-2 text-sm font-medium text-gray-500">
                Explore the property before your stay.
              </p>

            </div>


            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

              {gallery.map(
                (image) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() =>
                      window.open(
                        image.image_url,
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                    className="group overflow-hidden rounded-[24px] bg-gray-100 text-left shadow-sm"
                  >
                    <img
                      src={
                        image.image_url
                      }
                      alt="Hotel gallery"
                      loading="lazy"
                      className="h-64 w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </button>
                )
              )}

            </div>

          </section>
        )}


          <section className="mt-10">

            <div>

              <p
                className="text-sm font-black uppercase tracking-[0.13em]"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                Accommodation
              </p>


              <h2 className="mt-2 text-3xl font-black text-gray-900">
                Choose Your Room
              </h2>


              <p className="mt-2 text-sm font-medium text-gray-500">
                Select a room and your stay dates to check real availability.
              </p>

            </div>


            {rooms.length === 0 ? (
              <div className="mt-7 rounded-[28px] bg-white p-10 text-center shadow-sm">

                <BedDouble
                  size={42}
                  className="mx-auto text-gray-300"
                />

                <p className="mt-4 font-black text-gray-700">
                  No rooms available
                </p>

              </div>
            ) : (
              <div className="mt-7 grid gap-6 lg:grid-cols-2">

                {rooms.map(
                  (room) => (
                    <RoomCard
                      key={
                        room.id
                      }
                      room={room}
                      signedIn={
                        Boolean(user)
                      }
                      onBook={() =>
                        openBooking(
                          room
                        )
                      }
                    />
                  )
                )}

              </div>
            )}

          </section>


          <section className="mt-12">

            <div>

              <p
                className="text-sm font-black uppercase tracking-[0.13em]"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                Guest Feedback
              </p>


              <h2 className="mt-2 text-3xl font-black text-gray-900">
                Reviews
              </h2>

            </div>


            {reviews.length === 0 ? (
              <div className="mt-7 rounded-[28px] bg-white p-10 text-center shadow-sm">

                <Star
                  size={40}
                  className="mx-auto text-gray-300"
                />

                <p className="mt-4 font-black text-gray-700">
                  No reviews yet
                </p>

              </div>
            ) : (
              <div className="mt-7 grid gap-5">

                {reviews.map(
                  (review) => (
                    <ReviewCard
                      key={
                        review.id
                      }
                      review={
                        review
                      }
                    />
                  )
                )}

              </div>
            )}

          </section>

        </div>

      </main>


      {selectedRoom && (
        <BookingModal
          room={selectedRoom}
          form={form}
          nights={nights}
          totalAmount={
            totalAmount
          }
          availability={
            availability
          }
          checkingAvailability={
            checkingAvailability
          }
          booking={booking}
          error={error}
          onChange={
            handleChange
          }
          onGuestsChange={
            changeGuests
          }
          onRoomsChange={
            changeRooms
          }
          onCheckAvailability={
            checkAvailability
          }
          onClose={
            closeBooking
          }
          onSubmit={
            submitBooking
          }
        />
      )}

    </div>
  );
}



function RoomPhotoGallery({
  room,
}) {
  const [
    selectedImage,
    setSelectedImage,
  ] = useState("");

  const photos = useMemo(() => {
    const items =
      Array.isArray(
        room.room_images
      )
        ? [...room.room_images]
        : [];

    items.sort(
      (a, b) =>
        Number(
          a.sort_order || 0
        ) -
        Number(
          b.sort_order || 0
        )
    );

    if (
      room.image_url &&
      !items.some(
        (item) =>
          item.image_url ===
          room.image_url
      )
    ) {
      items.unshift({
        id: `primary-${room.id}`,
        image_url:
          room.image_url,
        sort_order: -1,
      });
    }

    return items.filter(
      (item) =>
        Boolean(
          item.image_url
        )
    );
  }, [room]);

  const selectedExists =
    photos.some(
      (photo) =>
        photo.image_url ===
        selectedImage
    );

  const mainImage =
    selectedExists
      ? selectedImage
      : photos[0]?.image_url ||
        "";

  if (!mainImage) {
    return (
      <div className="flex h-64 items-center justify-center bg-gray-100">
        <BedDouble
          size={50}
          className="text-gray-300"
        />
      </div>
    );
  }

  return (
    <div className="bg-gray-100">

      <button
        type="button"
        title="View large photo"
        onClick={() =>
          window.open(
            mainImage,
            "_blank",
            "noopener,noreferrer"
          )
        }
        className="group block h-64 w-full overflow-hidden"
      >
        <img
          src={mainImage}
          alt={room.room_name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      </button>


      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-t border-gray-100 bg-white p-3">

          {photos.map(
            (photo) => {
              const active =
                photo.image_url ===
                mainImage;

              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() =>
                    setSelectedImage(
                      photo.image_url
                    )
                  }
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    active
                      ? "shadow-sm"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                  style={
                    active
                      ? {
                          borderColor:
                            "var(--primary)",
                        }
                      : undefined
                  }
                >
                  <img
                    src={
                      photo.image_url
                    }
                    alt={
                      room.room_name
                    }
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            }
          )}

        </div>
      )}

    </div>
  );
}

function RoomCard({
  room,
  signedIn,
  onBook,
}) {
  return (
    <article className="overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">

      <RoomPhotoGallery room={room} />



      <div className="p-6">

        <div className="flex items-start justify-between gap-4">

          <div>

            <h3 className="text-xl font-black text-gray-900">
              {room.room_name}
            </h3>


            <p className="mt-1 text-sm font-bold text-gray-400">
              {room.room_type}
            </p>

          </div>


          <div className="text-right">

            <p className="text-xs font-black uppercase text-gray-400">
              Per Night
            </p>


            <p className="mt-1 text-xl font-black text-gray-900">
              SAR{" "}
              {formatMoney(
                room.price_per_night
              )}
            </p>

          </div>

        </div>


        {room.description && (
          <p className="mt-4 text-sm font-medium leading-6 text-gray-500">
            {room.description}
          </p>
        )}


        <div className="mt-5 flex flex-wrap gap-2">

          <RoomTag
            text={`${room.max_guests} Guests`}
          />

          {room.bed_type && (
            <RoomTag
              text={
                room.bed_type
              }
            />
          )}

          {room.room_size_sqm && (
            <RoomTag
              text={`${room.room_size_sqm} m²`}
            />
          )}

        </div>


        <div className="mt-6 flex items-center justify-between gap-4 border-t border-gray-100 pt-5">

          <div>

            <p className="text-xs font-black uppercase text-gray-400">
              Room Inventory
            </p>


            <p className="mt-1 text-sm font-black text-gray-700">
              {room.available_rooms}{" "}
              room(s)
            </p>

          </div>


          {signedIn ? (
            <button
              type="button"
              onClick={onBook}
              className="primary-btn"
            >
              Book This Room
            </button>
          ) : (
            <Link
              to="/login"
              className="primary-btn"
            >
              Sign In to Book
            </Link>
          )}

        </div>

      </div>

    </article>
  );
}


function BookingModal({
  room,
  form,
  nights,
  totalAmount,
  availability,
  checkingAvailability,
  booking,
  error,
  onChange,
  onGuestsChange,
  onRoomsChange,
  onCheckAvailability,
  onClose,
  onSubmit,
}) {
  const today =
    new Date()
      .toISOString()
      .split("T")[0];


  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">

      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[30px] bg-white shadow-2xl">

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-5">

          <div>

            <p className="text-xs font-black uppercase tracking-wider text-gray-400">
              Room Booking
            </p>


            <h2 className="mt-1 text-xl font-black text-gray-900">
              {room.room_name}
            </h2>

          </div>


          <button
            type="button"
            onClick={onClose}
            disabled={booking}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-500"
          >
            <X size={19} />
          </button>

        </div>


        <form
          onSubmit={onSubmit}
          className="p-6"
        >

          {error && (
            <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
              {error}
            </div>
          )}


          <div className="grid gap-5 sm:grid-cols-2">

            <Field label="Guest Name *">

              <input
                name="guestName"
                value={
                  form.guestName
                }
                onChange={
                  onChange
                }
                className="form-input"
              />

            </Field>


            <Field label="Email *">

              <input
                type="email"
                name="guestEmail"
                value={
                  form.guestEmail
                }
                onChange={
                  onChange
                }
                className="form-input"
              />

            </Field>


            <Field label="Phone">

              <input
                name="guestPhone"
                value={
                  form.guestPhone
                }
                onChange={
                  onChange
                }
                className="form-input"
                placeholder="+966..."
              />

            </Field>


            <div />


            <Field label="Check In *">

              <input
                type="date"
                name="checkIn"
                min={today}
                value={
                  form.checkIn
                }
                onChange={
                  onChange
                }
                className="form-input"
              />

            </Field>


            <Field label="Check Out *">

              <input
                type="date"
                name="checkOut"
                min={
                  form.checkIn ||
                  today
                }
                value={
                  form.checkOut
                }
                onChange={
                  onChange
                }
                className="form-input"
              />

            </Field>

          </div>


          <div className="mt-5 grid gap-5 sm:grid-cols-2">

            <Counter
              label="Guests"
              value={
                form.guests
              }
              onMinus={() =>
                onGuestsChange(-1)
              }
              onPlus={() =>
                onGuestsChange(1)
              }
            />


            <Counter
              label="Rooms"
              value={
                form.roomsBooked
              }
              onMinus={() =>
                onRoomsChange(-1)
              }
              onPlus={() =>
                onRoomsChange(1)
              }
            />

          </div>


          <button
            type="button"
            onClick={
              onCheckAvailability
            }
            disabled={
              checkingAvailability ||
              booking
            }
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-5 py-3.5 text-sm font-black text-gray-700 disabled:opacity-50"
          >
            {checkingAvailability ? (
              <>
                <Loader2
                  size={17}
                  className="animate-spin"
                />

                Checking Availability...
              </>
            ) : (
              <>
                <CalendarDays
                  size={17}
                />

                Check Availability
              </>
            )}
          </button>


          {availability !==
            null && (
            <div
              className={`mt-4 rounded-2xl p-4 text-sm font-bold ${
                availability >=
                Number(
                  form.roomsBooked
                )
                  ? "border border-emerald-100 bg-emerald-50 text-emerald-700"
                  : "border border-red-100 bg-red-50 text-red-700"
              }`}
            >
              {availability >
              0
                ? `${availability} room(s) available for the selected dates.`
                : "No rooms available for the selected dates."}
            </div>
          )}


          <Field label="Special Requests">

            <textarea
              name="specialRequests"
              value={
                form.specialRequests
              }
              onChange={
                onChange
              }
              rows={4}
              className="form-input mt-5 resize-none"
              placeholder="Optional requests..."
            />

          </Field>


          <div className="mt-6 rounded-2xl bg-gray-50 p-5">

            <div className="flex justify-between text-sm font-bold text-gray-500">

              <span>
                SAR{" "}
                {formatMoney(
                  room.price_per_night
                )}{" "}
                × {nights} night(s) ×{" "}
                {form.roomsBooked} room(s)
              </span>

            </div>


            <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">

              <span className="font-black text-gray-700">
                Total
              </span>


              <span className="text-2xl font-black text-gray-900">
                SAR{" "}
                {formatMoney(
                  totalAmount
                )}
              </span>

            </div>

          </div>


          <div className="mt-6 flex justify-end gap-3">

            <button
              type="button"
              onClick={onClose}
              disabled={booking}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-600"
            >
              Cancel
            </button>


            <button
              type="submit"
              disabled={
                booking ||
                availability ===
                  null ||
                availability <
                  Number(
                    form.roomsBooked
                  )
              }
              className="primary-btn min-w-[170px] justify-center disabled:cursor-not-allowed disabled:opacity-40"
            >
              {booking ? (
                <>
                  <Loader2
                    size={17}
                    className="mr-2 animate-spin"
                  />

                  Booking...
                </>
              ) : (
                "Confirm Booking"
              )}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}


function ReviewCard({
  review,
}) {
  return (
    <article className="rounded-[26px] border border-gray-100 bg-white p-6 shadow-sm">

      <div className="flex items-start justify-between gap-4">

        <div>

          <p className="font-black text-gray-900">
            {review.guest_name}
          </p>


          <div className="mt-2 flex gap-1">

            {[1, 2, 3, 4, 5].map(
              (number) => (
                <Star
                  key={number}
                  size={15}
                  fill={
                    number <=
                    review.rating
                      ? "currentColor"
                      : "none"
                  }
                  className={
                    number <=
                    review.rating
                      ? "text-amber-400"
                      : "text-gray-200"
                  }
                />
              )
            )}

          </div>

        </div>


        <p className="text-xs font-bold text-gray-400">
          {formatDisplayDate(
            review.created_at
          )}
        </p>

      </div>


      {review.title && (
        <h3 className="mt-5 font-black text-gray-800">
          {review.title}
        </h3>
      )}


      <p className="mt-2 text-sm font-medium leading-7 text-gray-600">
        {review.comment}
      </p>


      {review.owner_reply && (
        <div
          className="mt-5 rounded-2xl p-4"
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

    </article>
  );
}


function Counter({
  label,
  value,
  onMinus,
  onPlus,
}) {
  return (
    <div>

      <p className="mb-2 text-sm font-extrabold text-gray-700">
        {label}
      </p>


      <div className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5">

        <button
          type="button"
          onClick={onMinus}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600"
        >
          <Minus size={15} />
        </button>


        <span className="font-black text-gray-800">
          {value}
        </span>


        <button
          type="button"
          onClick={onPlus}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600"
        >
          <Plus size={15} />
        </button>

      </div>

    </div>
  );
}


function Field({
  label,
  children,
}) {
  return (
    <label className="block">

      <span className="mb-2 block text-sm font-extrabold text-gray-700">
        {label}
      </span>

      {children}

    </label>
  );
}


function PropertyRow({
  label,
  value,
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-4 last:border-0 last:pb-0">

      <span className="text-sm font-bold text-gray-400">
        {label}
      </span>

      <span className="text-right text-sm font-black text-gray-800">
        {value || "N/A"}
      </span>

    </div>
  );
}


function RoomTag({
  text,
}) {
  return (
    <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-extrabold text-gray-600">
      {text}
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
      maximumFractionDigits: 2,
    }
  );
}


function formatDisplayDate(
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


