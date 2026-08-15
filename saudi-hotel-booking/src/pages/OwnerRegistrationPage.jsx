import { useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  MapPin,
  ShieldCheck,
  Upload,
} from "lucide-react";

import {
  Link,
  useNavigate,
} from "react-router";

import ThemeSwitcher from "../components/theme/ThemeSwitcher";
import { uploadHotelApplicationFiles } from "../lib/hotelRegistrationUploads";
import useAuth from "../hooks/useAuth";
import {
  isSupabaseConfigured,
  supabase,
} from "../lib/supabase";


const steps = [
  {
    id: 1,
    title: "Hotel Details",
    icon: Building2,
  },
  {
    id: 2,
    title: "Location",
    icon: MapPin,
  },
  {
    id: 3,
    title: "Media",
    icon: ImageIcon,
  },
  {
    id: 4,
    title: "Verification",
    icon: ShieldCheck,
  },
];


export default function OwnerRegistrationPage() {
  const navigate = useNavigate();

  const {
    user,
    refreshProfile,
  } = useAuth();


  const [step, setStep] = useState(1);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState("");

  const [successHotel, setSuccessHotel] =
    useState(null);


  const [form, setForm] = useState({
    hotelName: "",
    businessName: "",
    email: user?.email || "",
    phone: "",
    rooms: "",
    category: "",
    address: "",
    city: "",
    country: "Saudi Arabia",
    googleMapsUrl: "",
    description: "",
    declaration: false,
  });


  const [files, setFiles] = useState({
    logo: null,
    cover: null,
    gallery: [],
    businessLicense: null,
    identity: null,
  });


  function handleChange(event) {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    setForm((current) => ({
      ...current,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));

    setError("");
  }


  function selectFile(name, event) {
    const file =
      event.target.files?.[0] || null;

    setFiles((current) => ({
      ...current,
      [name]: file,
    }));
  }


  function selectGallery(event) {
    const selected =
      Array.from(
        event.target.files || []
      );

    setFiles((current) => ({
      ...current,
      gallery: selected,
    }));
  }


  function validateStep(stepNumber) {
    setError("");

    if (stepNumber === 1) {
      if (
        !form.hotelName.trim() ||
        !form.businessName.trim() ||
        !form.email.trim() ||
        !form.phone.trim() ||
        !form.rooms ||
        !form.category
      ) {
        setError(
          "Please fill all required hotel details."
        );

        return false;
      }

      if (Number(form.rooms) < 1) {
        setError(
          "Number of rooms must be at least 1."
        );

        return false;
      }
    }


    if (stepNumber === 2) {
      if (
        !form.address.trim() ||
        !form.city.trim() ||
        !form.country.trim() ||
        !form.description.trim()
      ) {
        setError(
          "Please complete hotel location and description."
        );

        return false;
      }
    }


    if (stepNumber === 4) {
      if (!form.declaration) {
        setError(
          "Please accept the application declaration."
        );

        return false;
      }
    }


    return true;
  }


  function nextStep() {
    if (!validateStep(step)) {
      return;
    }

    if (step < 4) {
      setStep((current) =>
        current + 1
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }


  function previousStep() {
    setError("");

    if (step > 1) {
      setStep((current) =>
        current - 1
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }


  async function submitApplication(event) {
    event.preventDefault();

    if (!validateStep(4)) {
      return;
    }

    if (
      !isSupabaseConfigured ||
      !supabase
    ) {
      setError(
        "Supabase is not connected."
      );

      return;
    }


    /*
     * Always get the REAL current Supabase
     * authenticated user at submit time.
     */
    const {
      data: authUserData,
      error: authUserError,
    } =
      await supabase.auth
        .getUser();

    const currentUser =
      authUserData?.user;


    if (
      authUserError ||
      !currentUser
    ) {
      navigate(
        "/login",
        {
          state: {
            from:
              "/owner/register",
          },
        }
      );

      return;
    }


    setSubmitting(true);
    setError("");


    try {
      /*
       * Load the database profile using
       * the SAME authenticated user ID.
       */
      const {
        data: databaseProfile,
        error: profileError,
      } =
        await supabase
          .from("profiles")
          .select(
            "id, email, role, is_active, hotel_id"
          )
          .eq(
            "id",
            currentUser.id
          )
          .single();


      if (profileError) {
        throw profileError;
      }


      if (
        databaseProfile.role !==
        "hotel_owner"
      ) {
        throw new Error(
          `Current login: ${
            currentUser.email ||
            "unknown"
          }. Database role: ${
            databaseProfile.role ||
            "missing"
          }. Please sign in with a Hotel Owner account.`
        );
      }


      if (
        databaseProfile.is_active ===
        false
      ) {
        throw new Error(
          "Your account is inactive."
        );
      }


      /*
       * Check whether this owner already
       * has an application.
       */
      const {
        data: existingHotel,
        error: existingError,
      } =
        await supabase
          .from("hotels")
          .select(
            `
              id,
              hotel_name,
              status,
              created_at
            `
          )
          .eq(
            "owner_id",
            currentUser.id
          )
          .order(
            "created_at",
            {
              ascending: false,
            }
          )
          .limit(1)
          .maybeSingle();


      if (existingError) {
        throw existingError;
      }


      const payload = {
        owner_id:
          currentUser.id,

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
          form.country.trim(),

        google_maps_url:
          form.googleMapsUrl.trim()
            ? form.googleMapsUrl.trim()
            : null,

        description:
          form.description.trim(),

        number_of_rooms:
          Number(form.rooms),

        category:
          form.category,

        /*
         * Keep draft until media upload
         * finishes successfully.
         */
        status:
          "draft",

        is_verified:
          false,

        approved_by:
          null,

        approved_at:
          null,

        rejection_reason:
          null,

        requested_changes:
          null,
      };


      let savedHotel;


      if (existingHotel) {
        if (
          [
            "pending",
            "approved",
            "active",
            "suspended",
          ].includes(
            existingHotel.status
          )
        ) {
          throw new Error(
            `You already have a hotel application with status "${existingHotel.status}".`
          );
        }


        const {
          data,
          error: updateError,
        } =
          await supabase
            .from("hotels")
            .update({
              ...payload,

              submitted_at:
                null,
            })
            .eq(
              "id",
              existingHotel.id
            )
            .eq(
              "owner_id",
              currentUser.id
            )
            .select(
              `
                id,
                owner_id,
                hotel_name,
                city,
                country,
                status,
                submitted_at,
                created_at
              `
            )
            .single();


        if (updateError) {
          throw updateError;
        }


        savedHotel =
          data;
      } else {
        const {
          data,
          error: insertError,
        } =
          await supabase
            .from("hotels")
            .insert({
              ...payload,

              submitted_at:
                null,
            })
            .select(
              `
                id,
                owner_id,
                hotel_name,
                city,
                country,
                status,
                submitted_at,
                created_at
              `
            )
            .single();


        if (insertError) {
          throw insertError;
        }


        savedHotel =
          data;
      }


      /*
       * Upload registration media.
       */
      const mediaResult =
        await uploadHotelApplicationFiles({
          userId:
            currentUser.id,

          hotelId:
            savedHotel.id,

          files,
        });


      /*
       * Media succeeded.
       * Now make application pending.
       */
      const {
        data: finalizedHotel,
        error: finalizeError,
      } =
        await supabase
          .from("hotels")
          .update({
            ...mediaResult.hotelUpdates,

            status:
              "pending",

            is_verified:
              false,

            submitted_at:
              new Date().toISOString(),

            approved_by:
              null,

            approved_at:
              null,

            rejection_reason:
              null,

            requested_changes:
              null,
          })
          .eq(
            "id",
            savedHotel.id
          )
          .eq(
            "owner_id",
            currentUser.id
          )
          .select(
            `
              id,
              owner_id,
              hotel_name,
              city,
              country,
              status,
              submitted_at,
              logo_url,
              cover_image_url,
              business_license_path,
              identity_document_path
            `
          )
          .single();


      if (finalizeError) {
        throw finalizeError;
      }


      savedHotel =
        finalizedHotel;


      /*
       * Final verification.
       */
      const {
        data: verifyHotel,
        error: verifyError,
      } =
        await supabase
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
            savedHotel.id
          )
          .eq(
            "owner_id",
            currentUser.id
          )
          .single();


      if (verifyError) {
        throw verifyError;
      }


      if (!verifyHotel?.id) {
        throw new Error(
          "Hotel could not be verified after saving."
        );
      }


      if (refreshProfile) {
        await refreshProfile();
      }


      setSuccessHotel(
        verifyHotel
      );


      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (submitError) {
      console.error(
        "HOTEL SUBMIT ERROR:",
        submitError
      );


      if (
        submitError?.code ===
          "42501" ||
        submitError?.message
          ?.toLowerCase()
          .includes(
            "row-level security"
          )
      ) {
        setError(
          "Database permission denied. Please make sure you are logged in with a Hotel Owner account."
        );
      } else {
        setError(
          submitError?.message ||
            "Hotel application could not be submitted."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (successHotel) {
    return (
      <div className="min-h-screen bg-[#f7f9f8]">
        <Header />

        <main className="mx-auto flex min-h-[calc(100vh-82px)] max-w-3xl items-center justify-center px-5 py-12">
          <div className="w-full rounded-[32px] border border-gray-100 bg-white p-8 text-center shadow-xl shadow-gray-200/40 sm:p-12">
            <div
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full"
              style={{
                color:
                  "var(--primary)",
                backgroundColor:
                  "var(--primary-soft)",
              }}
            >
              <CheckCircle2
                size={42}
              />
            </div>


            <p
              className="mt-7 text-sm font-black uppercase tracking-[0.15em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Database Saved
            </p>


            <h1 className="mt-3 text-3xl font-black">
              Application Submitted
            </h1>


            <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-7 text-gray-500">
              Your hotel has been saved
              successfully in Supabase
              and submitted for admin
              approval.
            </p>


            <div className="mx-auto mt-8 max-w-lg rounded-2xl border border-gray-100 bg-gray-50 p-6 text-left">
              <InfoRow
                label="Hotel"
                value={
                  successHotel.hotel_name
                }
              />

              <InfoRow
                label="Location"
                value={`${successHotel.city}, ${successHotel.country}`}
              />

              <InfoRow
                label="Status"
                value={
                  successHotel.status
                }
              />

              <InfoRow
                label="Hotel ID"
                value={
                  successHotel.id
                }
              />
            </div>


            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/"
                className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-extrabold text-gray-700"
              >
                Home
              </Link>

              <button
                type="button"
                onClick={() =>
                  navigate("/owner")
                }
                className="primary-btn"
              >
                Owner Dashboard

                <ArrowRight
                  size={17}
                  className="ml-2"
                />
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#f7f9f8]">
      <Header />


      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-7 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="soft-badge">
            <Building2 size={15} />
            Hotel Partner
          </span>

          <h1 className="mt-5 text-3xl font-black sm:text-4xl">
            Register Your Hotel
          </h1>

          <p className="mt-3 text-sm font-medium text-gray-500">
            Complete all four steps
            and submit your hotel for
            approval.
          </p>
        </div>


        <div className="mx-auto mt-10 max-w-5xl">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {steps.map(
              ({
                id,
                title,
                icon: Icon,
              }) => {
                const active =
                  step === id;

                const completed =
                  step > id;

                return (
                  <div
                    key={id}
                    className={`rounded-2xl border p-4 ${
                      active
                        ? "border-transparent bg-white shadow-md"
                        : "border-gray-100 bg-white/60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-xl"
                        style={{
                          color:
                            active ||
                            completed
                              ? "var(--primary)"
                              : "#9ca3af",

                          backgroundColor:
                            active ||
                            completed
                              ? "var(--primary-soft)"
                              : "#f3f4f6",
                        }}
                      >
                        {completed ? (
                          <CheckCircle2
                            size={19}
                          />
                        ) : (
                          <Icon
                            size={19}
                          />
                        )}
                      </div>

                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">
                          Step {id}
                        </p>

                        <p className="text-sm font-black">
                          {title}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>


          <form
            onSubmit={
              submitApplication
            }
            className="mt-7 overflow-hidden rounded-[30px] border border-gray-100 bg-white shadow-xl shadow-gray-200/30"
          >
            <div className="p-6 sm:p-8 lg:p-10">
              {step === 1 && (
                <StepOne
                  form={form}
                  onChange={
                    handleChange
                  }
                />
              )}


              {step === 2 && (
                <StepTwo
                  form={form}
                  onChange={
                    handleChange
                  }
                />
              )}


              {step === 3 && (
                <StepThree
                  files={files}
                  selectFile={
                    selectFile
                  }
                  selectGallery={
                    selectGallery
                  }
                />
              )}


              {step === 4 && (
                <StepFour
                  form={form}
                  files={files}
                  onChange={
                    handleChange
                  }
                  selectFile={
                    selectFile
                  }
                />
              )}


              {error && (
                <div className="mt-7 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold leading-6 text-red-700">
                  {error}
                </div>
              )}
            </div>


            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 p-5 sm:flex-row sm:justify-between sm:px-8">
              <div>
                {step > 1 && (
                  <button
                    type="button"
                    onClick={
                      previousStep
                    }
                    disabled={
                      submitting
                    }
                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold"
                  >
                    <ArrowLeft
                      size={17}
                    />
                    Back
                  </button>
                )}
              </div>


              {step < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="primary-btn"
                >
                  Continue

                  <ArrowRight
                    size={17}
                    className="ml-2"
                  />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={
                    submitting
                  }
                  className="primary-btn min-w-[200px] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        size={17}
                        className="mr-2 animate-spin"
                      />

                      Saving to Supabase...
                    </>
                  ) : (
                    <>
                      Submit Application

                      <ArrowRight
                        size={17}
                        className="ml-2"
                      />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}


function StepOne({
  form,
  onChange,
}) {
  return (
    <section>
      <Heading
        icon={Building2}
        title="Hotel Details"
        text="Enter your hotel and business information."
      />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field
          label="Hotel Name"
          required
        >
          <input
            className="form-input"
            name="hotelName"
            value={form.hotelName}
            onChange={onChange}
            placeholder="Riyadh Grand Palace Hotel"
          />
        </Field>


        <Field
          label="Business / Owner Name"
          required
        >
          <input
            className="form-input"
            name="businessName"
            value={
              form.businessName
            }
            onChange={onChange}
            placeholder="Al Faisal Hospitality Group"
          />
        </Field>


        <Field
          label="Business Email"
          required
        >
          <input
            type="email"
            className="form-input"
            name="email"
            value={form.email}
            onChange={onChange}
          />
        </Field>


        <Field
          label="Phone Number"
          required
        >
          <input
            className="form-input"
            name="phone"
            value={form.phone}
            onChange={onChange}
            placeholder="+966501234567"
          />
        </Field>


        <Field
          label="Number of Rooms"
          required
        >
          <input
            type="number"
            min="1"
            className="form-input"
            name="rooms"
            value={form.rooms}
            onChange={onChange}
          />
        </Field>


        <Field
          label="Hotel Category"
          required
        >
          <select
            className="form-input"
            name="category"
            value={form.category}
            onChange={onChange}
          >
            <option value="">
              Select category
            </option>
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
            <option value="Boutique">
              Boutique
            </option>
            <option value="Resort">
              Resort
            </option>
          </select>
        </Field>
      </div>
    </section>
  );
}


function StepTwo({
  form,
  onChange,
}) {
  return (
    <section>
      <Heading
        icon={MapPin}
        title="Hotel Location"
        text="Enter the location of your property."
      />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field
            label="Hotel Address"
            required
          >
            <input
              className="form-input"
              name="address"
              value={form.address}
              onChange={onChange}
            />
          </Field>
        </div>


        <Field
          label="City"
          required
        >
          <input
            className="form-input"
            name="city"
            value={form.city}
            onChange={onChange}
          />
        </Field>


        <Field
          label="Country"
          required
        >
          <input
            className="form-input"
            name="country"
            value={form.country}
            onChange={onChange}
          />
        </Field>


        <div className="sm:col-span-2">
          <Field label="Google Maps Link">
            <input
              type="url"
              className="form-input"
              name="googleMapsUrl"
              value={
                form.googleMapsUrl
              }
              onChange={onChange}
              placeholder="https://maps.google.com/"
            />
          </Field>
        </div>


        <div className="sm:col-span-2">
          <Field
            label="Hotel Description"
            required
          >
            <textarea
              rows={6}
              className="form-input resize-none"
              name="description"
              value={
                form.description
              }
              onChange={onChange}
            />
          </Field>
        </div>
      </div>
    </section>
  );
}


function StepThree({
  files,
  selectFile,
  selectGallery,
}) {
  return (
    <section>
      <Heading
        icon={ImageIcon}
        title="Hotel Media"
        text="Select hotel photos. Selected media will be uploaded with your application."
      />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <UploadBox
          title="Hotel Logo"
          text={
            files.logo?.name ||
            "Select logo"
          }
          onChange={(event) =>
            selectFile(
              "logo",
              event
            )
          }
        />

        <UploadBox
          title="Cover Image"
          text={
            files.cover?.name ||
            "Select cover image"
          }
          onChange={(event) =>
            selectFile(
              "cover",
              event
            )
          }
        />


        <div className="sm:col-span-2">
          <UploadBox
            title="Hotel Gallery"
            text={
              files.gallery.length
                ? `${files.gallery.length} images selected`
                : "Select multiple hotel images"
            }
            multiple
            onChange={
              selectGallery
            }
          />
        </div>
      </div>
    </section>
  );
}


function StepFour({
  form,
  files,
  onChange,
  selectFile,
}) {
  return (
    <section>
      <Heading
        icon={ShieldCheck}
        title="Verification"
        text="Add optional documents and confirm the application."
      />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <UploadBox
          title="Business License"
          text={
            files.businessLicense
              ?.name ||
            "Optional PDF or image"
          }
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(event) =>
            selectFile(
              "businessLicense",
              event
            )
          }
        />


        <UploadBox
          title="CNIC / Identity"
          text={
            files.identity?.name ||
            "Optional PDF or image"
          }
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(event) =>
            selectFile(
              "identity",
              event
            )
          }
        />
      </div>


      <label className="mt-8 flex cursor-pointer items-start gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-5">
        <input
          type="checkbox"
          name="declaration"
          checked={
            form.declaration
          }
          onChange={onChange}
          className="mt-1 h-5 w-5"
          style={{
            accentColor:
              "var(--primary)",
          }}
        />

        <div>
          <p className="text-sm font-black">
            Application Declaration
          </p>

          <p className="mt-1 text-sm leading-6 text-gray-500">
            I confirm that the
            information provided is
            correct and may be reviewed
            by the StaySaudi admin.
          </p>
        </div>
      </label>
    </section>
  );
}


function Header() {
  return (
    <header className="border-b border-gray-100 bg-white">
      <div className="mx-auto flex h-[82px] max-w-7xl items-center justify-between px-5">
        <Link
          to="/"
          className="flex items-center gap-3"
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
            style={{
              backgroundColor:
                "var(--primary)",
            }}
          >
            <Building2
              size={21}
            />
          </div>

          <div>
            <p className="text-lg font-black">
              StaySaudi
            </p>

            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Hotel Partner
            </p>
          </div>
        </Link>

        <ThemeSwitcher />
      </div>
    </header>
  );
}


function Heading({
  icon: Icon,
  title,
  text,
}) {
  return (
    <div className="flex gap-4">
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
        style={{
          color:
            "var(--primary)",
          backgroundColor:
            "var(--primary-soft)",
        }}
      >
        <Icon size={22} />
      </div>

      <div>
        <h2 className="text-2xl font-black">
          {title}
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          {text}
        </p>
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


function UploadBox({
  title,
  text,
  onChange,
  multiple = false,
  accept = "image/*",
}) {
  return (
    <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-gray-200 p-6 text-center hover:bg-gray-50">
      <input
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        onChange={onChange}
      />

      <div
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl"
        style={{
          color:
            "var(--primary)",
          backgroundColor:
            "var(--primary-soft)",
        }}
      >
        {accept.includes(
          "image"
        ) ? (
          <Upload size={20} />
        ) : (
          <FileText
            size={20}
          />
        )}
      </div>

      <p className="mt-4 text-sm font-black">
        {title}
      </p>

      <p className="mt-1 text-xs font-semibold text-gray-400">
        {text}
      </p>
    </label>
  );
}


function InfoRow({
  label,
  value,
}) {
  return (
    <div className="flex items-start justify-between gap-5 border-b border-gray-200 py-3 last:border-0">
      <span className="text-sm font-bold text-gray-400">
        {label}
      </span>

      <span className="max-w-[65%] break-all text-right text-sm font-black text-gray-800">
        {value || "N/A"}
      </span>
    </div>
  );
}



