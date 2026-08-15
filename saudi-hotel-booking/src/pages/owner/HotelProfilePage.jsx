import {
  Building2,
  CheckCircle2,
  Image,
  Loader2,
  MapPin,
  RefreshCw,
  Save,
  ShieldCheck,
  Star,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";

import {
  isSupabaseConfigured,
  supabase,
} from "../../lib/supabase";


const EMPTY_FORM = {
  hotelName: "",
  businessName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "",
  googleMapsUrl: "",
  description: "",
  numberOfRooms: "",
  category: "5 Star",
  coverImageUrl: "",
  logoUrl: "",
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
      .select(
        `
          id,
          owner_id,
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
          is_verified,
          approved_at,
          updated_at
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
        is_verified,
        approved_at,
        updated_at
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


function formFromHotel(
  hotel
) {
  if (!hotel) {
    return EMPTY_FORM;
  }


  return {
    hotelName:
      hotel.hotel_name || "",

    businessName:
      hotel.business_name || "",

    email:
      hotel.email || "",

    phone:
      hotel.phone || "",

    address:
      hotel.hotel_address || "",

    city:
      hotel.city || "",

    country:
      hotel.country ||
      "Saudi Arabia",

    googleMapsUrl:
      hotel.google_maps_url || "",

    description:
      hotel.description || "",

    numberOfRooms:
      String(
        hotel.number_of_rooms ||
          ""
      ),

    category:
      hotel.category ||
      "5 Star",

    coverImageUrl:
      hotel.cover_image_url || "",

    logoUrl:
      hotel.logo_url || "",
  };
}


export default function HotelProfilePage() {
  const {
    user,
    profile,
  } = useAuth();


  const [
    hotel,
    setHotel,
  ] = useState(null);


  const [
    form,
    setForm,
  ] = useState(
    EMPTY_FORM
  );


  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    saving,
    setSaving,
  ] = useState(false);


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


  useEffect(() => {
    let cancelled = false;


    async function loadProfile() {
      const {
        data,
        error: loadError,
      } = await getOwnerHotel(
        user?.id,
        profile?.hotel_id
      );


      if (cancelled) {
        return;
      }


      if (loadError) {
        setError(
          loadError.message ||
            "Unable to load hotel."
        );

        setHotel(null);

        setLoading(false);

        return;
      }


      setHotel(
        data || null
      );


      setForm(
        formFromHotel(data)
      );


      setError("");

      setLoading(false);
    }


    void loadProfile();


    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);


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

        [name]:
          value,
      })
    );


    setError("");

    setMessage("");
  }


  async function refreshHotel() {
    setRefreshing(true);

    setError("");

    setMessage("");


    const {
      data,
      error: loadError,
    } = await getOwnerHotel(
      user?.id,
      profile?.hotel_id
    );


    if (loadError) {
      setError(
        loadError.message ||
          "Unable to refresh hotel."
      );
    } else {
      setHotel(
        data || null
      );

      setForm(
        formFromHotel(data)
      );
    }


    setRefreshing(false);
  }


  function validateForm() {
    if (
      !form.hotelName.trim()
    ) {
      setError(
        "Hotel name is required."
      );

      return false;
    }


    if (
      !form.businessName.trim()
    ) {
      setError(
        "Business name is required."
      );

      return false;
    }


    if (
      !form.email.trim()
    ) {
      setError(
        "Hotel email is required."
      );

      return false;
    }


    if (
      !form.phone.trim()
    ) {
      setError(
        "Phone number is required."
      );

      return false;
    }


    if (
      !form.address.trim()
    ) {
      setError(
        "Hotel address is required."
      );

      return false;
    }


    if (
      !form.city.trim()
    ) {
      setError(
        "City is required."
      );

      return false;
    }


    const rooms =
      Number(
        form.numberOfRooms
      );


    if (
      !Number.isInteger(rooms) ||
      rooms < 1
    ) {
      setError(
        "Number of rooms must be at least 1."
      );

      return false;
    }


    return true;
  }


  async function saveProfile(
    event
  ) {
    event.preventDefault();


    if (
      !validateForm()
    ) {
      return;
    }


    if (
      !supabase ||
      !hotel?.id
    ) {
      setError(
        "Hotel could not be found."
      );

      return;
    }


    setSaving(true);

    setError("");

    setMessage("");


    const payload = {
      hotel_name:
        form.hotelName.trim(),

      business_name:
        form.businessName.trim(),

      email:
        form.email.trim(),

      phone:
        form.phone.trim(),

      hotel_address:
        form.address.trim(),

      city:
        form.city.trim(),

      country:
        form.country.trim() ||
        "Saudi Arabia",

      google_maps_url:
        form.googleMapsUrl.trim() ||
        null,

      description:
        form.description.trim() ||
        null,

      number_of_rooms:
        Number(
          form.numberOfRooms
        ),

      category:
        form.category,

      cover_image_url:
        form.coverImageUrl.trim() ||
        null,

      logo_url:
        form.logoUrl.trim() ||
        null,
    };


    const {
      data,
      error: updateError,
    } = await supabase
      .from("hotels")
      .update(payload)
      .eq(
        "id",
        hotel.id
      )
      .select(
        `
          id,
          owner_id,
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
          is_verified,
          approved_at,
          updated_at
        `
      )
      .single();


    if (updateError) {
      console.error(
        "Hotel profile update error:",
        updateError
      );


      setError(
        updateError.message ||
          "Unable to update hotel profile."
      );


      setSaving(false);

      return;
    }


    setHotel(data);

    setForm(
      formFromHotel(data)
    );


    setMessage(
      "Hotel profile updated successfully."
    );


    setSaving(false);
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
              Loading hotel profile...
            </p>

          </div>

        </div>

      </DashboardLayout>
    );
  }


  if (!hotel) {
    return (
      <DashboardLayout type="owner">

        <div className="mx-auto max-w-2xl py-16">

          <div className="rounded-[28px] border border-gray-100 bg-white p-8 text-center shadow-sm">

            <Building2
              size={40}
              className="mx-auto text-gray-300"
            />

            <h1 className="mt-5 text-2xl font-black text-gray-900">
              Hotel not found
            </h1>


            <p className="mt-3 text-sm font-medium text-gray-500">
              {error ||
                "No hotel is linked with this account."}
            </p>


            <button
              type="button"
              onClick={
                refreshHotel
              }
              className="primary-btn mt-6"
            >
              Retry
            </button>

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
              Property Management
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Hotel Profile
            </h1>


            <p className="mt-2 text-sm font-medium text-gray-500">
              Update your public hotel information and images.
            </p>

          </div>


          <button
            type="button"
            onClick={
              refreshHotel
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


        <div className="mt-7 grid gap-5 sm:grid-cols-3">

          <StatusCard
            title="Hotel Status"
            value={
              formatStatus(
                hotel.status
              )
            }
            icon={
              Building2
            }
          />


          <StatusCard
            title="Verification"
            value={
              hotel.is_verified
                ? "Verified"
                : "Pending"
            }
            icon={
              ShieldCheck
            }
          />


          <StatusCard
            title="Category"
            value={
              hotel.category ||
              "N/A"
            }
            icon={Star}
          />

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


        <form
          onSubmit={
            saveProfile
          }
          className="mt-7"
        >

          <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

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
                <Building2
                  size={21}
                />
              </div>


              <div>

                <h2 className="text-xl font-black text-gray-900">
                  Basic Information
                </h2>

                <p className="mt-1 text-sm font-medium text-gray-400">
                  Main hotel and business details
                </p>

              </div>

            </div>


            <div className="mt-7 grid gap-5 sm:grid-cols-2">

              <Field
                label="Hotel Name"
                required
              >
                <input
                  name="hotelName"
                  value={
                    form.hotelName
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                  placeholder="Hotel name"
                />
              </Field>


              <Field
                label="Business Name"
                required
              >
                <input
                  name="businessName"
                  value={
                    form.businessName
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                  placeholder="Business name"
                />
              </Field>


              <Field
                label="Hotel Email"
                required
              >
                <input
                  type="email"
                  name="email"
                  value={
                    form.email
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                />
              </Field>


              <Field
                label="Phone"
                required
              >
                <input
                  name="phone"
                  value={
                    form.phone
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                  placeholder="+966..."
                />
              </Field>


              <Field
                label="Category"
              >
                <select
                  name="category"
                  value={
                    form.category
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                >
                  <option value="1 Star">
                    1 Star
                  </option>

                  <option value="2 Star">
                    2 Star
                  </option>

                  <option value="3 Star">
                    3 Star
                  </option>

                  <option value="4 Star">
                    4 Star
                  </option>

                  <option value="5 Star">
                    5 Star
                  </option>

                  <option value="Luxury">
                    Luxury
                  </option>

                  <option value="Resort">
                    Resort
                  </option>

                  <option value="Boutique">
                    Boutique
                  </option>
                </select>
              </Field>


              <Field
                label="Number of Rooms"
                required
              >
                <input
                  type="number"
                  min="1"
                  name="numberOfRooms"
                  value={
                    form.numberOfRooms
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                />
              </Field>

            </div>

          </section>


          <section className="mt-6 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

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
                <MapPin
                  size={21}
                />
              </div>


              <div>

                <h2 className="text-xl font-black text-gray-900">
                  Location
                </h2>

                <p className="mt-1 text-sm font-medium text-gray-400">
                  Property address and map details
                </p>

              </div>

            </div>


            <div className="mt-7 grid gap-5 sm:grid-cols-2">

              <div className="sm:col-span-2">

                <Field
                  label="Hotel Address"
                  required
                >
                  <input
                    name="address"
                    value={
                      form.address
                    }
                    onChange={
                      handleChange
                    }
                    className="form-input"
                    placeholder="Street and district"
                  />
                </Field>

              </div>


              <Field
                label="City"
                required
              >
                <input
                  name="city"
                  value={
                    form.city
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                />
              </Field>


              <Field
                label="Country"
              >
                <input
                  name="country"
                  value={
                    form.country
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                />
              </Field>


              <div className="sm:col-span-2">

                <Field label="Google Maps URL">

                  <input
                    type="url"
                    name="googleMapsUrl"
                    value={
                      form.googleMapsUrl
                    }
                    onChange={
                      handleChange
                    }
                    className="form-input"
                    placeholder="https://maps.google.com/..."
                  />

                </Field>

              </div>

            </div>

          </section>


          <section className="mt-6 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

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
                <Image
                  size={21}
                />
              </div>


              <div>

                <h2 className="text-xl font-black text-gray-900">
                  Hotel Images
                </h2>

                <p className="mt-1 text-sm font-medium text-gray-400">
                  Public image URLs from Supabase Storage
                </p>

              </div>

            </div>


            <div className="mt-7 grid gap-5">

              <div>
  <p className="text-sm font-extrabold text-gray-700">
    Cover Image
  </p>
</div>


              {form.coverImageUrl && (
                <div className="overflow-hidden rounded-2xl border border-gray-100 bg-gray-100">

                  <img
                    src={
                      form.coverImageUrl
                    }
                    alt="Hotel cover preview"
                    className="h-64 w-full object-cover"
                  />

                </div>
              )}


              <Field label="Hotel Logo URL">

                <input
                  type="url"
                  name="logoUrl"
                  value={
                    form.logoUrl
                  }
                  onChange={
                    handleChange
                  }
                  className="form-input"
                  placeholder="https://..."
                />

              </Field>

            </div>

          </section>


          <section className="mt-6 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

            <h2 className="text-xl font-black text-gray-900">
              Description
            </h2>


            <p className="mt-1 text-sm font-medium text-gray-400">
              This description appears on the public hotel page.
            </p>


            <textarea
              name="description"
              value={
                form.description
              }
              onChange={
                handleChange
              }
              rows={7}
              className="form-input mt-6 resize-none"
              placeholder="Describe your hotel..."
            />

          </section>


          <div className="mt-6 flex justify-end">

            <button
              type="submit"
              disabled={
                saving
              }
              className="primary-btn min-w-[180px] justify-center disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2
                    size={17}
                    className="mr-2 animate-spin"
                  />

                  Saving...
                </>
              ) : (
                <>
                  <Save
                    size={17}
                    className="mr-2"
                  />

                  Save Changes
                </>
              )}
            </button>

          </div>

        </form>

      </div>

    </DashboardLayout>
  );
}


function StatusCard({
  title,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-[22px] border border-gray-100 bg-white p-5 shadow-sm">

      <div className="flex items-center gap-3">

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


        <div>

          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {title}
          </p>

          <p className="mt-1 font-black text-gray-800">
            {value}
          </p>

        </div>

      </div>

    </div>
  );
}


function Field({
  label,
  required,
  children,
}) {
  return (
    <label className="block">

      <span className="mb-2 block text-sm font-extrabold text-gray-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </span>

      {children}

    </label>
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
