import {
  BedDouble,
  Building2,
  CalendarDays,
  ChevronRight,
  Hotel,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  Users,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
} from "react-router";

import ThemeSwitcher from "../components/theme/ThemeSwitcher";
import useAuth from "../hooks/useAuth";

import {
  isSupabaseConfigured,
  supabase,
} from "../lib/supabase";


async function loadPublicHotels() {
  if (
    !isSupabaseConfigured ||
    !supabase
  ) {
    return {
      hotels: [],
      error: new Error(
        "Supabase is not connected."
      ),
    };
  }


  const {
    data: hotelRows,
    error: hotelError,
  } = await supabase
    .from("hotels")
    .select(
      `
        id,
        hotel_name,
        city,
        country,
        category,
        description,
        cover_image_url,
        logo_url,
        number_of_rooms,
        is_verified,
        status,
        created_at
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
    )
    .order(
      "created_at",
      {
        ascending: false,
      }
    );


  if (hotelError) {
    return {
      hotels: [],
      error: hotelError,
    };
  }


  const hotels =
    hotelRows || [];


  if (
    hotels.length === 0
  ) {
    return {
      hotels: [],
      error: null,
    };
  }


  const hotelIds =
    hotels.map(
      (hotel) =>
        hotel.id
    );


  const [
    roomResult,
    reviewResult,
  ] = await Promise.all([
    supabase
      .from("rooms")
      .select(
        `
          hotel_id,
          price_per_night,
          available_rooms,
          is_active
        `
      )
      .in(
        "hotel_id",
        hotelIds
      )
      .eq(
        "is_active",
        true
      ),

    supabase
      .from("reviews")
      .select(
        `
          hotel_id,
          rating
        `
      )
      .in(
        "hotel_id",
        hotelIds
      )
      .eq(
        "is_visible",
        true
      ),
  ]);


  if (roomResult.error) {
    return {
      hotels: [],
      error:
        roomResult.error,
    };
  }


  const rooms =
    roomResult.data || [];


  const reviews =
    reviewResult.data || [];


  const enrichedHotels =
    hotels.map(
      (hotel) => {
        const hotelRooms =
          rooms.filter(
            (room) =>
              room.hotel_id ===
              hotel.id
          );


        const availableRooms =
          hotelRooms.filter(
            (room) =>
              Number(
                room.available_rooms ||
                  0
              ) > 0
          );


        const prices =
          availableRooms
            .map(
              (room) =>
                Number(
                  room.price_per_night ||
                    0
                )
            )
            .filter(
              (price) =>
                price > 0
            );


        const hotelReviews =
          reviews.filter(
            (review) =>
              review.hotel_id ===
              hotel.id
          );


        const rating =
          hotelReviews.length > 0
            ? hotelReviews.reduce(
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
              hotelReviews.length
            : 0;


        return {
          ...hotel,

          startingPrice:
            prices.length > 0
              ? Math.min(
                  ...prices
                )
              : 0,

          availableRoomTypes:
            availableRooms.length,

          rating,

          reviewCount:
            hotelReviews.length,
        };
      }
    );


  return {
    hotels:
      enrichedHotels,
    error: null,
  };
}


export default function HomePage() {
  const {
    user,
    profile,
  } = useAuth();


  const [
    hotels,
    setHotels,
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
    destination,
    setDestination,
  ] = useState("");


  const [
    checkIn,
    setCheckIn,
  ] = useState("");


  const [
    checkOut,
    setCheckOut,
  ] = useState("");


  const [
    guests,
    setGuests,
  ] = useState(1);


  const [
    searchSubmitted,
    setSearchSubmitted,
  ] = useState(false);


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadPublicHotels();


      if (cancelled) {
        return;
      }


      setHotels(
        result.hotels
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
  }, []);


  const filteredHotels =
    useMemo(() => {
      const query =
        destination
          .trim()
          .toLowerCase();


      if (
        !searchSubmitted ||
        !query
      ) {
        return hotels;
      }


      return hotels.filter(
        (hotel) => {
          const text =
            [
              hotel.hotel_name,
              hotel.city,
              hotel.country,
              hotel.category,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();


          return text.includes(
            query
          );
        }
      );
    }, [
      hotels,
      destination,
      searchSubmitted,
    ]);


  function handleSearch(
    event
  ) {
    event.preventDefault();

    setSearchSubmitted(true);


    setTimeout(() => {
      document
        .getElementById(
          "hotels"
        )
        ?.scrollIntoView({
          behavior:
            "smooth",
        });
    }, 50);
  }


  function clearSearch() {
    setDestination("");

    setCheckIn("");

    setCheckOut("");

    setGuests(1);

    setSearchSubmitted(false);
  }


  return (
    <div className="min-h-screen bg-white">

      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">

        <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-5 sm:px-7">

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

              <p className="text-[9px] font-black uppercase tracking-[0.17em] text-gray-400">
                Saudi Hotel Booking
              </p>

            </div>

          </Link>


          <nav className="hidden items-center gap-7 lg:flex">

            <a
              href="#hotels"
              className="text-sm font-extrabold text-gray-600 hover:text-gray-900"
            >
              Hotels
            </a>


            <Link
              to="/owner/register"
              className="text-sm font-extrabold text-gray-600 hover:text-gray-900"
            >
              List Your Hotel
            </Link>


            {user && (
              <Link
                to="/my-bookings"
                className="text-sm font-extrabold text-gray-600 hover:text-gray-900"
              >
                My Bookings
              </Link>
            )}

          </nav>


          <div className="flex items-center gap-2 sm:gap-3">

            <ThemeSwitcher />


            {!user ? (
              <Link
                to="/login"
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-700"
              >
                Sign In
              </Link>
            ) : (
              <>
                <Link
                  to="/my-bookings"
                  className="hidden rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-700 sm:block"
                >
                  My Bookings
                </Link>


                {profile?.role ===
                  "admin" && (
                  <Link
                    to="/admin"
                    className="primary-btn hidden sm:inline-flex"
                  >
                    Admin
                  </Link>
                )}


                {profile?.role ===
                  "hotel_owner" && (
                  <Link
                    to="/owner"
                    className="primary-btn hidden sm:inline-flex"
                  >
                    Dashboard
                  </Link>
                )}
              </>
            )}

          </div>

        </div>

      </header>


      <section
        className="relative overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, var(--primary-soft) 0%, #ffffff 58%, #f7f9f8 100%)",
        }}
      >

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-7 lg:grid-cols-2 lg:py-24">

          <div>

            <div
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-black uppercase tracking-[0.12em]"
              style={{
                color:
                  "var(--primary)",
                backgroundColor:
                  "var(--primary-soft)",
              }}
            >
              <ShieldCheck
                size={15}
              />

              Verified Saudi Hotels
            </div>


            <h1 className="mt-6 max-w-2xl text-4xl font-black leading-[1.08] tracking-tight text-gray-950 sm:text-5xl lg:text-6xl">
              Find your perfect stay in{" "}
              <span
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                Saudi Arabia
              </span>
            </h1>


            <p className="mt-6 max-w-xl text-base font-medium leading-8 text-gray-500 sm:text-lg">
              Discover verified hotels, compare rooms and manage your reservations from one simple platform.
            </p>


            <div className="mt-8 flex flex-wrap gap-4">

              <a
                href="#hotels"
                className="primary-btn"
              >
                Explore Hotels

                <ChevronRight
                  size={17}
                  className="ml-2"
                />
              </a>


              <Link
                to="/owner/register"
                className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-700 shadow-sm"
              >
                List Your Hotel
              </Link>

            </div>

          </div>


          <div className="hidden lg:block">

            <div className="relative mx-auto max-w-[480px]">

              <div
                className="absolute -inset-7 rounded-[45px] opacity-40 blur-3xl"
                style={{
                  backgroundColor:
                    "var(--primary-soft)",
                }}
              />


              <div className="relative overflow-hidden rounded-[36px] border border-white bg-white p-3 shadow-2xl">

                {hotels[0]
                  ?.cover_image_url ? (
                  <img
                    src={
                      hotels[0]
                        .cover_image_url
                    }
                    alt={
                      hotels[0]
                        .hotel_name
                    }
                    className="h-[440px] w-full rounded-[28px] object-cover"
                  />
                ) : (
                  <div
                    className="flex h-[440px] items-center justify-center rounded-[28px]"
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


                {hotels[0] && (
                  <div className="absolute bottom-7 left-7 right-7 rounded-2xl bg-white/95 p-5 shadow-xl backdrop-blur">

                    <div className="flex items-end justify-between gap-4">

                      <div>

                        <p className="font-black text-gray-900">
                          {
                            hotels[0]
                              .hotel_name
                          }
                        </p>


                        <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-gray-400">
                          <MapPin
                            size={13}
                          />

                          {
                            hotels[0]
                              .city
                          }
                          ,{" "}
                          {
                            hotels[0]
                              .country
                          }
                        </p>

                      </div>


                      {hotels[0]
                        .startingPrice >
                        0 && (
                        <div className="text-right">

                          <p className="text-[10px] font-black uppercase text-gray-400">
                            From
                          </p>

                          <p
                            className="font-black"
                            style={{
                              color:
                                "var(--primary)",
                            }}
                          >
                            SAR{" "}
                            {formatMoney(
                              hotels[0]
                                .startingPrice
                            )}
                          </p>

                        </div>
                      )}

                    </div>

                  </div>
                )}

              </div>

            </div>

          </div>

        </div>


        <div className="mx-auto max-w-7xl px-5 pb-12 sm:px-7">

          <form
            onSubmit={
              handleSearch
            }
            className="grid gap-3 rounded-[28px] border border-gray-100 bg-white p-4 shadow-xl md:grid-cols-[1.4fr_1fr_1fr_0.75fr_auto]"
          >

            <SearchField
              icon={MapPin}
              label="Destination"
            >
              <input
                value={
                  destination
                }
                onChange={(
                  event
                ) => {
                  setDestination(
                    event.target
                      .value
                  );

                  setSearchSubmitted(
                    false
                  );
                }}
                className="w-full bg-transparent text-sm font-extrabold text-gray-800 outline-none"
                placeholder="Riyadh, Jeddah..."
              />
            </SearchField>


            <SearchField
              icon={
                CalendarDays
              }
              label="Check In"
            >
              <input
                type="date"
                value={checkIn}
                onChange={(
                  event
                ) =>
                  setCheckIn(
                    event.target
                      .value
                  )
                }
                className="w-full bg-transparent text-sm font-extrabold text-gray-800 outline-none"
              />
            </SearchField>


            <SearchField
              icon={
                CalendarDays
              }
              label="Check Out"
            >
              <input
                type="date"
                value={checkOut}
                min={
                  checkIn || undefined
                }
                onChange={(
                  event
                ) =>
                  setCheckOut(
                    event.target
                      .value
                  )
                }
                className="w-full bg-transparent text-sm font-extrabold text-gray-800 outline-none"
              />
            </SearchField>


            <SearchField
              icon={Users}
              label="Guests"
            >
              <select
                value={guests}
                onChange={(
                  event
                ) =>
                  setGuests(
                    Number(
                      event.target
                        .value
                    )
                  )
                }
                className="w-full bg-transparent text-sm font-extrabold text-gray-800 outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map(
                  (number) => (
                    <option
                      key={number}
                      value={number}
                    >
                      {number}{" "}
                      {number === 1
                        ? "Guest"
                        : "Guests"}
                    </option>
                  )
                )}
              </select>
            </SearchField>


            <button
              type="submit"
              className="primary-btn min-h-[62px] justify-center px-7"
            >
              <Search
                size={18}
                className="mr-2"
              />

              Search
            </button>

          </form>

        </div>

      </section>


      <section
        id="hotels"
        className="mx-auto max-w-7xl px-5 py-16 sm:px-7 lg:py-20"
      >

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

          <div>

            <p
              className="text-sm font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Verified Properties
            </p>


            <h2 className="mt-2 text-3xl font-black tracking-tight text-gray-900">
              Hotels in Saudi Arabia
            </h2>


            <p className="mt-2 text-sm font-medium text-gray-500">
              Book directly from approved and verified StaySaudi properties.
            </p>

          </div>


          {searchSubmitted && (
            <button
              type="button"
              onClick={
                clearSearch
              }
              className="self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-extrabold text-gray-600"
            >
              Clear Search
            </button>
          )}

        </div>


        {error && (
          <div className="mt-8 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm font-bold text-red-700">
            {error}
          </div>
        )}


        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center">

            <div className="text-center">

              <Loader2
                size={38}
                className="mx-auto animate-spin"
                style={{
                  color:
                    "var(--primary)",
                }}
              />


              <p className="mt-4 text-sm font-bold text-gray-400">
                Loading hotels...
              </p>

            </div>

          </div>
        ) : filteredHotels.length ===
          0 ? (
          <div className="mt-10 rounded-[30px] border border-gray-100 bg-gray-50 px-6 py-16 text-center">

            <Building2
              size={44}
              className="mx-auto text-gray-300"
            />


            <h3 className="mt-5 text-xl font-black text-gray-800">
              No hotels found
            </h3>


            <p className="mt-2 text-sm font-medium text-gray-400">
              Try another destination or clear your search.
            </p>

          </div>
        ) : (
          <div className="mt-10 grid gap-7 md:grid-cols-2 xl:grid-cols-3">

            {filteredHotels.map(
              (hotel) => (
                <HotelCard
                  key={
                    hotel.id
                  }
                  hotel={hotel}
                />
              )
            )}

          </div>
        )}

      </section>


      <section className="bg-[#f7f9f8]">

        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-7">

          <div className="grid gap-6 md:grid-cols-3">

            <Feature
              icon={
                ShieldCheck
              }
              title="Verified Hotels"
              text="Properties are reviewed and approved before they become bookable on StaySaudi."
            />


            <Feature
              icon={
                BedDouble
              }
              title="Real Room Options"
              text="Browse available room types and nightly prices directly from hotels."
            />


            <Feature
              icon={
                UserRound
              }
              title="Manage Your Stay"
              text="Customers can track bookings and review completed stays."
            />

          </div>

        </div>

      </section>


      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-7">

        <div
          className="overflow-hidden rounded-[34px] px-7 py-10 text-white sm:px-10 lg:flex lg:items-center lg:justify-between"
          style={{
            backgroundColor:
              "var(--primary)",
          }}
        >

          <div>

            <p className="text-sm font-black uppercase tracking-[0.14em] text-white/70">
              Hotel Partners
            </p>


            <h2 className="mt-3 text-3xl font-black">
              Own a hotel in Saudi Arabia?
            </h2>


            <p className="mt-3 max-w-2xl text-sm font-medium leading-7 text-white/75">
              Register your property and manage rooms, bookings, guest reviews and revenue from the partner dashboard.
            </p>

          </div>


          <Link
            to="/owner/register"
            className="mt-7 inline-flex items-center rounded-xl bg-white px-6 py-3.5 text-sm font-black lg:mt-0"
            style={{
              color:
                "var(--primary)",
            }}
          >
            List Your Hotel

            <ChevronRight
              size={17}
              className="ml-2"
            />
          </Link>

        </div>

      </section>


      <footer className="border-t border-gray-100 bg-white">

        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:px-7 md:flex-row md:items-center md:justify-between">

          <div className="flex items-center gap-3">

            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
              style={{
                backgroundColor:
                  "var(--primary)",
              }}
            >
              <Hotel size={18} />
            </div>


            <p className="font-black text-gray-900">
              StaySaudi
            </p>

          </div>


          <p className="text-xs font-semibold text-gray-400">
            Saudi hotel booking and property management platform.
          </p>

        </div>

      </footer>

    </div>
  );
}


function HotelCard({
  hotel,
}) {
  return (
    <Link
      to={`/hotel/${hotel.id}`}
      className="group overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >

      <div className="relative h-60 overflow-hidden bg-gray-100">

        {hotel.cover_image_url ? (
          <img
            src={
              hotel.cover_image_url
            }
            alt={
              hotel.hotel_name
            }
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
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
              size={50}
              style={{
                color:
                  "var(--primary)",
              }}
            />
          </div>
        )}


        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-black text-gray-700 shadow-sm">
          {hotel.category ||
            "Hotel"}
        </span>


        {hotel.is_verified && (
          <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-black text-white">
            <ShieldCheck
              size={13}
            />

            Verified
          </span>
        )}

      </div>


      <div className="p-6">

        <div className="flex items-start justify-between gap-4">

          <div>

            <h3 className="text-xl font-black text-gray-900">
              {hotel.hotel_name}
            </h3>


            <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-gray-400">
              <MapPin
                size={15}
              />

              {hotel.city},{" "}
              {hotel.country}
            </p>

          </div>


          <div className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-2">

            <Star
              size={15}
              className="text-amber-400"
              fill="currentColor"
            />


            <span className="text-sm font-black text-gray-800">
              {hotel.reviewCount >
              0
                ? hotel.rating.toFixed(
                    1
                  )
                : "New"}
            </span>

          </div>

        </div>


        {hotel.description && (
          <p className="mt-4 line-clamp-2 text-sm font-medium leading-6 text-gray-500">
            {hotel.description}
          </p>
        )}


        <div className="mt-5 flex items-end justify-between gap-4 border-t border-gray-100 pt-5">

          <div>

            <p className="text-xs font-bold text-gray-400">
              {hotel.reviewCount}{" "}
              {hotel.reviewCount ===
              1
                ? "review"
                : "reviews"}
            </p>


            <p className="mt-1 text-xs font-bold text-gray-400">
              {
                hotel.availableRoomTypes
              }{" "}
              available room{" "}
              {hotel.availableRoomTypes ===
              1
                ? "type"
                : "types"}
            </p>

          </div>


          <div className="text-right">

            {hotel.startingPrice >
            0 ? (
              <>
                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  From / Night
                </p>


                <p className="mt-1 text-xl font-black text-gray-900">
                  SAR{" "}
                  {formatMoney(
                    hotel.startingPrice
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm font-black text-gray-500">
                View Rooms
              </p>
            )}

          </div>

        </div>

      </div>

    </Link>
  );
}


function SearchField({
  icon: Icon,
  label,
  children,
}) {
  return (
    <div className="flex min-h-[62px] items-center gap-3 rounded-2xl bg-gray-50 px-4">

      <Icon
        size={19}
        className="shrink-0"
        style={{
          color:
            "var(--primary)",
        }}
      />


      <div className="min-w-0 flex-1">

        <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-gray-400">
          {label}
        </p>

        {children}

      </div>

    </div>
  );
}


function Feature({
  icon: Icon,
  title,
  text,
}) {
  return (
    <div className="rounded-[26px] border border-gray-100 bg-white p-6">

      <div
        className="flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{
          color:
            "var(--primary)",
          backgroundColor:
            "var(--primary-soft)",
        }}
      >
        <Icon size={22} />
      </div>


      <h3 className="mt-5 text-lg font-black text-gray-900">
        {title}
      </h3>


      <p className="mt-2 text-sm font-medium leading-6 text-gray-500">
        {text}
      </p>

    </div>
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