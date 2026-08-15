import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Copy,
  Loader2,
  Save,
  UserPlus,
  Users,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router";

import {
  createClient,
} from "@supabase/supabase-js";

import DashboardLayout from "../../layouts/DashboardLayout";
import {
  supabase,
} from "../../lib/supabase";


const initialHotelForm = {
  owner_id: "",
  hotel_name: "",
  business_name: "",
  email: "",
  phone: "",
  hotel_address: "",
  city: "",
  country: "Saudi Arabia",
  google_maps_url: "",
  description: "",
  number_of_rooms: "1",
  category: "5 Star",
};


const initialOwnerForm = {
  full_name: "",
  email: "",
  phone: "",
};


function getSecondarySupabaseClient() {
  const url =
    import.meta.env
      .VITE_SUPABASE_URL
      ?.trim();

  const key =
    (
      import.meta.env
        .VITE_SUPABASE_PUBLISHABLE_KEY ||
      import.meta.env
        .VITE_SUPABASE_ANON_KEY
    )?.trim();


  if (
    !url ||
    !key
  ) {
    throw new Error(
      "Supabase environment variables are missing."
    );
  }


  return createClient(
    url,
    key,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}


function generateTemporaryPassword() {
  const values =
    new Uint32Array(4);

  crypto.getRandomValues(
    values
  );

  const randomPart =
    Array.from(values)
      .map((value) =>
        value.toString(36)
      )
      .join("")
      .slice(0, 14);

  return `Ss!${randomPart}9A`;
}




async function sendPasswordSetupEmail(
  email
) {
  try {
    const secondarySupabase =
      getSecondarySupabaseClient();

    const {
      error,
    } =
      await secondarySupabase
        .auth
        .resetPasswordForEmail(
          email,
          {
            redirectTo:
              `${window.location.origin}/reset-password`,
          }
        );

    if (error) {
      console.error(
        "Password setup email error:",
        error
      );

      return {
        success: false,
        error:
          error.message ||
          "Unable to send password setup email.",
      };
    }

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    console.error(
      "Password setup email error:",
      error
    );

    return {
      success: false,
      error:
        error?.message ||
        "Unable to send password setup email.",
    };
  }
}

export default function AdminAddHotelPage() {
  const navigate =
    useNavigate();


  const [
    ownerMode,
    setOwnerMode,
  ] = useState(
    "existing"
  );


  const [
    owners,
    setOwners,
  ] = useState([]);


  const [
    form,
    setForm,
  ] = useState(
    initialHotelForm
  );


  const [
    ownerForm,
    setOwnerForm,
  ] = useState(
    initialOwnerForm
  );


  const [
    loadingOwners,
    setLoadingOwners,
  ] = useState(true);


  const [
    submitting,
    setSubmitting,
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
    createdCredentials,
    setCreatedCredentials,
  ] = useState(null);


  useEffect(() => {
    let cancelled = false;


    async function loadOwners() {
      if (!supabase) {
        if (!cancelled) {
          setError(
            "Supabase is not connected."
          );

          setLoadingOwners(
            false
          );
        }

        return;
      }


      const {
        data,
        error:
          loadError,
      } = await supabase
        .from("profiles")
        .select(`
          id,
          full_name,
          email,
          phone,
          role,
          hotel_id,
          is_active
        `)
        .in(
          "role",
          [
            "hotel_owner",
            "admin",
          ]
        )
        .eq(
          "is_active",
          true
        )
        .order(
          "full_name",
          {
            ascending: true,
          }
        );


      if (cancelled) {
        return;
      }


      if (loadError) {
        console.error(
          "Owner loading error:",
          loadError
        );

        setError(
          loadError.message ||
            "Unable to load hotel owners."
        );
      } else {
        setOwners(
          data || []
        );
      }


      setLoadingOwners(
        false
      );
    }


    void loadOwners();


    return () => {
      cancelled = true;
    };
  }, []);


  async function reloadOwners() {
    if (!supabase) {
      return;
    }


    const {
      data,
      error:
        loadError,
    } = await supabase
      .from("profiles")
      .select(`
        id,
        full_name,
        email,
        phone,
        role,
        hotel_id,
        is_active
      `)
      .in(
        "role",
        [
          "hotel_owner",
          "admin",
        ]
      )
      .eq(
        "is_active",
        true
      )
      .order(
        "full_name",
        {
          ascending: true,
        }
      );


    if (!loadError) {
      setOwners(
        data || []
      );
    }
  }


  function changeOwnerMode(
    mode
  ) {
    setOwnerMode(mode);
    setError("");
    setMessage("");
    setCreatedCredentials(
      null
    );


    if (
      mode === "new"
    ) {
      setForm(
        (current) => ({
          ...current,
          owner_id: "",
        })
      );
    }
  }


  function handleHotelChange(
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
      name === "owner_id"
    ) {
      const selectedOwner =
        owners.find(
          (item) =>
            item.id ===
            value
        );


      if (selectedOwner) {
        setForm(
          (current) => ({
            ...current,

            owner_id:
              value,

            business_name:
              selectedOwner
                .full_name ||
              current
                .business_name ||
              "",

            email:
              selectedOwner
                .email ||
              current.email ||
              "",

            phone:
              selectedOwner
                .phone ||
              current.phone ||
              "",
          })
        );
      }
    }
  }


  function handleOwnerChange(
    event
  ) {
    const {
      name,
      value,
    } = event.target;


    setOwnerForm(
      (current) => ({
        ...current,
        [name]: value,
      })
    );


    if (
      name === "full_name"
    ) {
      setForm(
        (current) => ({
          ...current,

          business_name:
            !current.business_name ||
            current.business_name ===
              ownerForm.full_name
              ? value
              : current.business_name,
        })
      );
    }


    if (
      name === "email"
    ) {
      setForm(
        (current) => ({
          ...current,

          email:
            !current.email ||
            current.email ===
              ownerForm.email
              ? value
              : current.email,
        })
      );
    }


    if (
      name === "phone"
    ) {
      setForm(
        (current) => ({
          ...current,

          phone:
            !current.phone ||
            current.phone ===
              ownerForm.phone
              ? value
              : current.phone,
        })
      );
    }
  }


  function validateHotelForm() {
    if (
      !form.hotel_name.trim()
    ) {
      return "Hotel name is required.";
    }


    if (
      !form.email.trim()
    ) {
      return "Hotel email is required.";
    }


    if (
      !form.city.trim()
    ) {
      return "City is required.";
    }


    if (
      !form.hotel_address.trim()
    ) {
      return "Hotel address is required.";
    }


    const roomCount =
      Number(
        form.number_of_rooms
      );


    if (
      !Number.isInteger(
        roomCount
      ) ||
      roomCount < 1
    ) {
      return "Number of rooms must be at least 1.";
    }


    return "";
  }


  async function createNewOwner() {
    const fullName =
      ownerForm.full_name
        .trim();

    const email =
      ownerForm.email
        .trim()
        .toLowerCase();

    const phone =
      ownerForm.phone
        .trim();


    if (!fullName) {
      throw new Error(
        "Owner name is required."
      );
    }


    if (!email) {
      throw new Error(
        "Owner email is required."
      );
    }


    const temporaryPassword =
      generateTemporaryPassword();


    const secondarySupabase =
      getSecondarySupabaseClient();


    const {
      data,
      error:
        signUpError,
    } =
      await secondarySupabase
        .auth
        .signUp({
          email,

          password:
            temporaryPassword,

          options: {
            data: {
              full_name:
                fullName,

              phone,

              role:
                "hotel_owner",
            },
          },
        });


    if (signUpError) {
      throw new Error(
        signUpError.message ||
          "Unable to create owner account."
      );
    }


    if (!data?.user?.id) {
      throw new Error(
        "Owner account could not be created."
      );
    }


    return {
      id: data.user.id,
      full_name: fullName,
      email,
      phone,
      temporaryPassword,
    };
  }


  async function createHotel(
    ownerId
  ) {
    const roomCount =
      Number(
        form.number_of_rooms
      );


    const {
      data,
      error:
        createError,
    } = await supabase.rpc(
      "admin_create_hotel",
      {
        p_owner_id:
          ownerId,

        p_hotel_name:
          form.hotel_name
            .trim(),

        p_business_name:
          form.business_name
            .trim(),

        p_email:
          form.email
            .trim(),

        p_phone:
          form.phone
            .trim(),

        p_hotel_address:
          form.hotel_address
            .trim(),

        p_city:
          form.city
            .trim(),

        p_country:
          form.country
            .trim(),

        p_google_maps_url:
          form.google_maps_url
            .trim(),

        p_description:
          form.description
            .trim(),

        p_number_of_rooms:
          roomCount,

        p_category:
          form.category,
      }
    );


    if (createError) {
      throw createError;
    }


    return data;
  }


  async function handleSubmit(
    event
  ) {
    event.preventDefault();


    if (
      !supabase ||
      submitting
    ) {
      return;
    }


    setError("");
    setMessage("");
    setCreatedCredentials(
      null
    );


    const validationError =
      validateHotelForm();


    if (validationError) {
      setError(
        validationError
      );

      return;
    }


    if (
      ownerMode ===
        "existing" &&
      !form.owner_id
    ) {
      setError(
        "Please select a hotel owner."
      );

      return;
    }


    if (
      ownerMode === "new" &&
      !ownerForm
        .full_name
        .trim()
    ) {
      setError(
        "New owner name is required."
      );

      return;
    }


    if (
      ownerMode === "new" &&
      !ownerForm.email.trim()
    ) {
      setError(
        "New owner email is required."
      );

      return;
    }


    setSubmitting(true);


    let ownerId =
      form.owner_id;

    let newOwner =
      null;


    try {
      if (
        ownerMode === "new"
      ) {
        newOwner =
          await createNewOwner();

        ownerId =
          newOwner.id;


        /*
         * Auth user creation also runs the
         * project's profile trigger.
         *
         * Give Supabase a short moment before
         * the admin_create_hotel RPC checks
         * the new profile.
         */
        await new Promise(
          (resolve) =>
            setTimeout(
              resolve,
              400
            )
        );
      }


      const hotelId =
        await createHotel(
          ownerId
        );


      if (newOwner) {

        const passwordEmail =
          await sendPasswordSetupEmail(
            newOwner.email
          );

        setCreatedCredentials({
          ownerName:
            newOwner.full_name,

          email:
            newOwner.email,

          password:
            newOwner
              .temporaryPassword,

          hotelId,

          passwordEmailSent:
            passwordEmail.success,

          passwordEmailError:
            passwordEmail.error,
        });


        if (
          passwordEmail.success
        ) {
          setMessage(
            "New hotel owner account and hotel created successfully. A Set Password email has also been sent to the owner."
          );
        } else {
          setMessage(
            "New hotel owner account and hotel created successfully."
          );

          setError(
            `Hotel and owner were created, but the Set Password email could not be sent: ${
              passwordEmail.error ||
              "Unknown email error"
            }`
          );
        }


        await reloadOwners();
      } else {
        setMessage(
          `Hotel created successfully. Hotel ID: ${hotelId}`
        );


        setTimeout(() => {
          navigate(
            "/admin"
          );
        }, 1200);
      }
    } catch (
      submitError
    ) {
      console.error(
        "Admin create hotel/owner error:",
        submitError
      );


      if (newOwner) {
        await reloadOwners();

        setError(
          `${
            submitError?.message ||
            "Hotel creation failed."
          } The new owner account was created, so do not create the account again. Select that owner from Existing Owner and retry creating the hotel.`
        );
      } else {
        setError(
          submitError?.message ||
            "Unable to create hotel."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }


  async function copyPassword() {
    if (
      !createdCredentials
        ?.password
    ) {
      return;
    }


    try {
      await navigator
        .clipboard
        .writeText(
          createdCredentials
            .password
        );

      setMessage(
        "Temporary password copied."
      );
    } catch {
      setError(
        "Could not copy password automatically."
      );
    }
  }


  return (
    <DashboardLayout type="admin">

      <div className="mx-auto max-w-5xl pb-12">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p
              className="text-sm font-black uppercase tracking-[0.14em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Hotel Administration
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Add Hotel
            </h1>


            <p className="mt-2 text-sm font-medium text-gray-500">
              Assign a hotel to an existing owner or create a new hotel owner account.
            </p>

          </div>


          <Link
            to="/admin"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700"
          >
            <ArrowLeft
              size={17}
            />

            Back
          </Link>

        </div>


        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold leading-6 text-red-700">
            {error}
          </div>
        )}


        {message && (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {message}
          </div>
        )}


        {createdCredentials && (
          <div className="mt-6 rounded-[26px] border border-emerald-200 bg-emerald-50 p-6">

            <div className="flex items-start gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600">
                <CheckCircle2
                  size={24}
                />
              </div>


              <div className="min-w-0 flex-1">

                <p className="text-lg font-black text-emerald-900">
                  Owner Account Created
                </p>


                <p className="mt-2 text-sm font-semibold leading-6 text-emerald-800">
                  Save these temporary login details now. The password is shown only in this browser state.
                </p>


                {createdCredentials.passwordEmailSent ? (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4 text-sm font-bold text-emerald-700">
                    Set Password email sent successfully to {createdCredentials.email}.
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-700">
                    Account is ready, but the Set Password email was not sent. The owner can still use the temporary password shown below.
                  </div>
                )}


                <div className="mt-5 grid gap-3 sm:grid-cols-2">

                  <CredentialBox
                    label="Owner"
                    value={
                      createdCredentials
                        .ownerName
                    }
                  />


                  <CredentialBox
                    label="Email"
                    value={
                      createdCredentials
                        .email
                    }
                  />


                  <div className="rounded-2xl bg-white p-4 sm:col-span-2">

                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                      Temporary Password
                    </p>


                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">

                      <code className="break-all text-sm font-black text-gray-900">
                        {
                          createdCredentials
                            .password
                        }
                      </code>


                      <button
                        type="button"
                        onClick={
                          copyPassword
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-black text-gray-600"
                      >
                        <Copy
                          size={14}
                        />

                        Copy
                      </button>

                    </div>

                  </div>

                </div>


                <div className="mt-5 flex flex-wrap gap-3">

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        "/admin"
                      )
                    }
                    className="primary-btn"
                  >
                    Go to Admin Dashboard
                  </button>

                </div>

              </div>

            </div>

          </div>
        )}


        {!createdCredentials && (
          <form
            onSubmit={
              handleSubmit
            }
            className="mt-7 space-y-7"
          >

            <section className="rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

              <div className="flex items-center gap-4">

                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    color:
                      "var(--primary)",
                    backgroundColor:
                      "var(--primary-soft)",
                  }}
                >
                  <Users
                    size={23}
                  />
                </div>


                <div>

                  <h2 className="text-xl font-black text-gray-900">
                    Hotel Owner
                  </h2>

                  <p className="text-sm font-medium text-gray-400">
                    Select an existing owner or create a new account.
                  </p>

                </div>

              </div>


              <div className="mt-6 grid gap-3 sm:grid-cols-2">

                <ModeButton
                  active={
                    ownerMode ===
                    "existing"
                  }
                  title="Existing Owner"
                  text="Assign hotel to an existing account."
                  icon={Users}
                  onClick={() =>
                    changeOwnerMode(
                      "existing"
                    )
                  }
                />


                <ModeButton
                  active={
                    ownerMode ===
                    "new"
                  }
                  title="Create New Owner"
                  text="Create a new hotel owner account."
                  icon={UserPlus}
                  onClick={() =>
                    changeOwnerMode(
                      "new"
                    )
                  }
                />

              </div>


              {ownerMode ===
              "existing" ? (

                <div className="mt-6">

                  <Field
                    label="Hotel Owner"
                    required
                  >

                    <select
                      name="owner_id"
                      value={
                        form.owner_id
                      }
                      onChange={
                        handleHotelChange
                      }
                      disabled={
                        loadingOwners
                      }
                      className="form-input"
                    >

                      <option value="">
                        {loadingOwners
                          ? "Loading owners..."
                          : "Select Hotel Owner"}
                      </option>


                      {owners.map(
                        (owner) => (
                          <option
                            key={
                              owner.id
                            }
                            value={
                              owner.id
                            }
                          >
                            {owner.full_name ||
                              owner.email}
                            {" - "}
                            {owner.role}
                            {owner.hotel_id
                              ? " - Hotel Assigned"
                              : ""}
                          </option>
                        )
                      )}

                    </select>

                  </Field>

                </div>

              ) : (

                <div className="mt-6 grid gap-5 sm:grid-cols-2">

                  <Field
                    label="Owner Full Name"
                    required
                  >

                    <input
                      name="full_name"
                      value={
                        ownerForm
                          .full_name
                      }
                      onChange={
                        handleOwnerChange
                      }
                      placeholder="Owner full name"
                      className="form-input"
                    />

                  </Field>


                  <Field
                    label="Owner Email"
                    required
                  >

                    <input
                      type="email"
                      name="email"
                      value={
                        ownerForm.email
                      }
                      onChange={
                        handleOwnerChange
                      }
                      placeholder="owner@example.com"
                      className="form-input"
                    />

                  </Field>


                  <Field label="Owner Phone">

                    <input
                      name="phone"
                      value={
                        ownerForm.phone
                      }
                      onChange={
                        handleOwnerChange
                      }
                      placeholder="+966..."
                      className="form-input"
                    />

                  </Field>


                  <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm font-semibold leading-6 text-blue-700">

                    <p className="font-black">
                      Account Role
                    </p>

                    <p className="mt-1">
                      The account will be created as Hotel Owner.
                    </p>

                  </div>

                </div>
              )}

            </section>


            <section className="rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

              <div className="mb-7 flex items-center gap-4">

                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    color:
                      "var(--primary)",
                    backgroundColor:
                      "var(--primary-soft)",
                  }}
                >
                  <Building2
                    size={23}
                  />
                </div>


                <div>

                  <h2 className="text-xl font-black text-gray-900">
                    Hotel Information
                  </h2>

                  <p className="text-sm font-medium text-gray-400">
                    Enter the property details.
                  </p>

                </div>

              </div>


              <div className="grid gap-5 sm:grid-cols-2">

                <Field
                  label="Hotel Name"
                  required
                >

                  <input
                    name="hotel_name"
                    value={
                      form.hotel_name
                    }
                    onChange={
                      handleHotelChange
                    }
                    placeholder="Riyadh Luxury Hotel"
                    className="form-input"
                  />

                </Field>


                <Field label="Business / Owner Name">

                  <input
                    name="business_name"
                    value={
                      form.business_name
                    }
                    onChange={
                      handleHotelChange
                    }
                    placeholder="Business name"
                    className="form-input"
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
                      handleHotelChange
                    }
                    placeholder="hotel@example.com"
                    className="form-input"
                  />

                </Field>


                <Field label="Hotel Phone">

                  <input
                    name="phone"
                    value={
                      form.phone
                    }
                    onChange={
                      handleHotelChange
                    }
                    placeholder="+966..."
                    className="form-input"
                  />

                </Field>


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
                      handleHotelChange
                    }
                    placeholder="Riyadh"
                    className="form-input"
                  />

                </Field>


                <Field label="Country">

                  <input
                    name="country"
                    value={
                      form.country
                    }
                    onChange={
                      handleHotelChange
                    }
                    className="form-input"
                  />

                </Field>


                <Field
                  label="Number of Rooms"
                  required
                >

                  <input
                    type="number"
                    min="1"
                    name="number_of_rooms"
                    value={
                      form.number_of_rooms
                    }
                    onChange={
                      handleHotelChange
                    }
                    className="form-input"
                  />

                </Field>


                <Field label="Hotel Category">

                  <select
                    name="category"
                    value={
                      form.category
                    }
                    onChange={
                      handleHotelChange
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

                    <option value="Boutique">
                      Boutique
                    </option>

                    <option value="Guest House">
                      Guest House
                    </option>

                    <option value="Apartment">
                      Apartment
                    </option>

                  </select>

                </Field>


                <Field label="Google Maps URL">

                  <input
                    name="google_maps_url"
                    value={
                      form
                        .google_maps_url
                    }
                    onChange={
                      handleHotelChange
                    }
                    placeholder="Google Maps location"
                    className="form-input"
                  />

                </Field>


                <div className="sm:col-span-2">

                  <Field
                    label="Hotel Address"
                    required
                  >

                    <input
                      name="hotel_address"
                      value={
                        form
                          .hotel_address
                      }
                      onChange={
                        handleHotelChange
                      }
                      placeholder="Full hotel address"
                      className="form-input"
                    />

                  </Field>

                </div>


                <div className="sm:col-span-2">

                  <Field label="Hotel Description">

                    <textarea
                      rows={5}
                      name="description"
                      value={
                        form.description
                      }
                      onChange={
                        handleHotelChange
                      }
                      placeholder="Describe the hotel..."
                      className="form-input resize-none"
                    />

                  </Field>

                </div>

              </div>


              <div className="mt-8 flex justify-end">

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    loadingOwners
                  }
                  className="primary-btn min-w-[210px] justify-center"
                >

                  {submitting ? (
                    <>
                      <Loader2
                        size={17}
                        className="mr-2 animate-spin"
                      />

                      {ownerMode ===
                      "new"
                        ? "Creating Owner & Hotel..."
                        : "Creating Hotel..."}
                    </>
                  ) : (
                    <>
                      {ownerMode ===
                      "new" ? (
                        <UserPlus
                          size={17}
                          className="mr-2"
                        />
                      ) : (
                        <Save
                          size={17}
                          className="mr-2"
                        />
                      )}

                      {ownerMode ===
                      "new"
                        ? "Create Owner & Hotel"
                        : "Create Hotel"}
                    </>
                  )}

                </button>

              </div>

            </section>

          </form>
        )}

      </div>

    </DashboardLayout>
  );
}


function ModeButton({
  active,
  title,
  text,
  icon: Icon,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={
        onClick
      }
      className={`rounded-2xl border p-4 text-left transition ${
        active
          ? "border-transparent"
          : "border-gray-200 bg-white"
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

      <div className="flex items-start gap-3">

        <Icon
          size={20}
          className="mt-0.5 shrink-0"
        />


        <div>

          <p className="text-sm font-black">
            {title}
          </p>

          <p className="mt-1 text-xs font-semibold text-gray-500">
            {text}
          </p>

        </div>

      </div>

    </button>
  );
}


function CredentialBox({
  label,
  value,
}) {
  return (
    <div className="rounded-2xl bg-white p-4">

      <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-all text-sm font-black text-gray-900">
        {value || "N/A"}
      </p>

    </div>
  );
}


function Field({
  label,
  required = false,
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

