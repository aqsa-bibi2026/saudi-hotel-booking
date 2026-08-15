import {
  Bell,
  CheckCircle2,
  Globe2,
  Loader2,
  LockKeyhole,
  Mail,
  MessageSquare,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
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


const DEFAULT_SETTINGS = {
  emailNotifications: true,
  bookingNotifications: true,
  reviewNotifications: true,
  marketingEmails: false,
  language: "English",
  currency: "SAR",
  timezone: "Asia/Riyadh",
};


function settingsFromRow(row) {
  if (!row) {
    return DEFAULT_SETTINGS;
  }


  return {
    emailNotifications:
      row.email_notifications ?? true,

    bookingNotifications:
      row.booking_notifications ?? true,

    reviewNotifications:
      row.review_notifications ?? true,

    marketingEmails:
      row.marketing_emails ?? false,

    language:
      row.language || "English",

    currency:
      row.currency || "SAR",

    timezone:
      row.timezone || "Asia/Riyadh",
  };
}


async function getOwnerSettings(userId) {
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


  if (!userId) {
    return {
      data: null,
      error: new Error(
        "User account could not be found."
      ),
    };
  }


  const {
    data,
    error,
  } = await supabase
    .from("owner_settings")
    .select(
      `
        user_id,
        hotel_id,
        email_notifications,
        booking_notifications,
        review_notifications,
        marketing_emails,
        language,
        currency,
        timezone,
        created_at,
        updated_at
      `
    )
    .eq(
      "user_id",
      userId
    )
    .maybeSingle();


  return {
    data,
    error,
  };
}


export default function SettingsPage() {
  const {
    user,
    profile,
  } = useAuth();


  const [
    settings,
    setSettings,
  ] = useState(
    DEFAULT_SETTINGS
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
    message,
    setMessage,
  ] = useState("");


  const [
    error,
    setError,
  ] = useState("");


  const [
    password,
    setPassword,
  ] = useState("");


  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");


  const [
    changingPassword,
    setChangingPassword,
  ] = useState(false);


  const [
    passwordMessage,
    setPasswordMessage,
  ] = useState("");


  const [
    passwordError,
    setPasswordError,
  ] = useState("");


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const {
        data,
        error: loadError,
      } = await getOwnerSettings(
        user?.id
      );


      if (cancelled) {
        return;
      }


      if (loadError) {
        setError(
          loadError.message ||
            "Unable to load settings."
        );
      } else {
        setSettings(
          settingsFromRow(data)
        );

        setError("");
      }


      setLoading(false);
    }


    void initialLoad();


    return () => {
      cancelled = true;
    };
  }, [user?.id]);


  function updateSetting(
    key,
    value
  ) {
    setSettings(
      (current) => ({
        ...current,
        [key]: value,
      })
    );


    setMessage("");

    setError("");
  }


  async function refreshSettings() {
    setRefreshing(true);

    setMessage("");

    setError("");


    const {
      data,
      error: loadError,
    } = await getOwnerSettings(
      user?.id
    );


    if (loadError) {
      setError(
        loadError.message ||
          "Unable to refresh settings."
      );
    } else {
      setSettings(
        settingsFromRow(data)
      );
    }


    setRefreshing(false);
  }


  async function saveSettings(
    event
  ) {
    event.preventDefault();


    if (
      !supabase ||
      !user?.id
    ) {
      setError(
        "User account could not be found."
      );

      return;
    }


    setSaving(true);

    setMessage("");

    setError("");


    const payload = {
      user_id:
        user.id,

      hotel_id:
        profile?.hotel_id ||
        null,

      email_notifications:
        settings.emailNotifications,

      booking_notifications:
        settings.bookingNotifications,

      review_notifications:
        settings.reviewNotifications,

      marketing_emails:
        settings.marketingEmails,

      language:
        settings.language,

      currency:
        settings.currency,

      timezone:
        settings.timezone,
    };


    const {
      data,
      error: saveError,
    } = await supabase
      .from("owner_settings")
      .upsert(
        payload,
        {
          onConflict:
            "user_id",
        }
      )
      .select(
        `
          user_id,
          hotel_id,
          email_notifications,
          booking_notifications,
          review_notifications,
          marketing_emails,
          language,
          currency,
          timezone,
          created_at,
          updated_at
        `
      )
      .single();


    if (saveError) {
      console.error(
        "Settings save error:",
        saveError
      );


      setError(
        saveError.message ||
          "Unable to save settings."
      );


      setSaving(false);

      return;
    }


    setSettings(
      settingsFromRow(data)
    );


    setMessage(
      "Settings saved successfully."
    );


    setSaving(false);
  }


  async function changePassword(
    event
  ) {
    event.preventDefault();


    setPasswordError("");

    setPasswordMessage("");


    if (
      password.length < 8
    ) {
      setPasswordError(
        "Password must be at least 8 characters."
      );

      return;
    }


    if (
      password !==
      confirmPassword
    ) {
      setPasswordError(
        "Passwords do not match."
      );

      return;
    }


    if (!supabase) {
      setPasswordError(
        "Supabase is not connected."
      );

      return;
    }


    setChangingPassword(true);


    const {
      error: updateError,
    } =
      await supabase.auth.updateUser({
        password,
      });


    if (updateError) {
      console.error(
        "Password update error:",
        updateError
      );


      setPasswordError(
        updateError.message ||
          "Unable to update password."
      );


      setChangingPassword(false);

      return;
    }


    setPassword("");

    setConfirmPassword("");


    setPasswordMessage(
      "Password updated successfully."
    );


    setChangingPassword(false);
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
              Loading settings...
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
              Account Preferences
            </p>


            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Settings
            </h1>


            <p className="mt-2 text-sm font-medium text-gray-500">
              Manage notifications, preferences and account security.
            </p>

          </div>


          <button
            type="button"
            onClick={
              refreshSettings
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


        <form
          onSubmit={
            saveSettings
          }
        >

          <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <SectionTitle
              icon={Bell}
              title="Notifications"
              description="Choose which notifications you want to receive."
            />


            <div className="mt-7 divide-y divide-gray-100">

              <ToggleRow
                icon={Mail}
                title="Email Notifications"
                description="Receive important account and hotel updates by email."
                checked={
                  settings.emailNotifications
                }
                onChange={() =>
                  updateSetting(
                    "emailNotifications",
                    !settings.emailNotifications
                  )
                }
              />


              <ToggleRow
                icon={Bell}
                title="Booking Notifications"
                description="Receive alerts when a new reservation is created or updated."
                checked={
                  settings.bookingNotifications
                }
                onChange={() =>
                  updateSetting(
                    "bookingNotifications",
                    !settings.bookingNotifications
                  )
                }
              />


              <ToggleRow
                icon={
                  MessageSquare
                }
                title="Review Notifications"
                description="Receive alerts when guests submit new reviews."
                checked={
                  settings.reviewNotifications
                }
                onChange={() =>
                  updateSetting(
                    "reviewNotifications",
                    !settings.reviewNotifications
                  )
                }
              />


              <ToggleRow
                icon={Mail}
                title="Marketing Emails"
                description="Receive platform news, promotions and product updates."
                checked={
                  settings.marketingEmails
                }
                onChange={() =>
                  updateSetting(
                    "marketingEmails",
                    !settings.marketingEmails
                  )
                }
              />

            </div>

          </section>


          <section className="mt-6 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <SectionTitle
              icon={Globe2}
              title="Regional Preferences"
              description="Manage your language, currency and timezone."
            />


            <div className="mt-7 grid gap-5 md:grid-cols-3">

              <Field label="Language">

                <select
                  value={
                    settings.language
                  }
                  onChange={(
                    event
                  ) =>
                    updateSetting(
                      "language",
                      event.target
                        .value
                    )
                  }
                  className="form-input"
                >
                  <option value="English">
                    English
                  </option>

                  <option value="Arabic">
                    Arabic
                  </option>
                </select>

              </Field>


              <Field label="Currency">

                <select
                  value={
                    settings.currency
                  }
                  onChange={(
                    event
                  ) =>
                    updateSetting(
                      "currency",
                      event.target
                        .value
                    )
                  }
                  className="form-input"
                >
                  <option value="SAR">
                    SAR
                  </option>

                  <option value="USD">
                    USD
                  </option>

                  <option value="AED">
                    AED
                  </option>
                </select>

              </Field>


              <Field label="Timezone">

                <select
                  value={
                    settings.timezone
                  }
                  onChange={(
                    event
                  ) =>
                    updateSetting(
                      "timezone",
                      event.target
                        .value
                    )
                  }
                  className="form-input"
                >
                  <option value="Asia/Riyadh">
                    Riyadh
                  </option>

                  <option value="Asia/Dubai">
                    Dubai
                  </option>

                  <option value="Asia/Karachi">
                    Karachi
                  </option>

                  <option value="UTC">
                    UTC
                  </option>
                </select>

              </Field>

            </div>

          </section>


          <section className="mt-6 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <SectionTitle
              icon={
                Settings
              }
              title="Account Information"
              description="Your account information from the platform."
            />


            <div className="mt-7 grid gap-5 md:grid-cols-2">

              <Field label="Full Name">

                <input
                  value={
                    profile?.full_name ||
                    ""
                  }
                  readOnly
                  className="form-input bg-gray-50 text-gray-500"
                />

              </Field>


              <Field label="Email Address">

                <input
                  value={
                    profile?.email ||
                    user?.email ||
                    ""
                  }
                  readOnly
                  className="form-input bg-gray-50 text-gray-500"
                />

              </Field>


              <Field label="Account Role">

                <input
                  value={
                    formatRole(
                      profile?.role
                    )
                  }
                  readOnly
                  className="form-input bg-gray-50 text-gray-500"
                />

              </Field>


              <Field label="Account Status">

                <input
                  value={
                    profile?.is_active ===
                    false
                      ? "Inactive"
                      : "Active"
                  }
                  readOnly
                  className="form-input bg-gray-50 text-gray-500"
                />

              </Field>

            </div>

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

                  Save Settings
                </>
              )}
            </button>

          </div>

        </form>


        <form
          onSubmit={
            changePassword
          }
          className="mt-7"
        >

          <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

            <SectionTitle
              icon={
                LockKeyhole
              }
              title="Password & Security"
              description="Change the password used to sign in to your account."
            />


            {passwordMessage && (
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">

                <CheckCircle2
                  size={19}
                />

                {passwordMessage}

              </div>
            )}


            {passwordError && (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
                {passwordError}
              </div>
            )}


            <div className="mt-7 grid gap-5 md:grid-cols-2">

              <Field label="New Password">

                <input
                  type="password"
                  value={
                    password
                  }
                  onChange={(
                    event
                  ) => {
                    setPassword(
                      event.target
                        .value
                    );

                    setPasswordError(
                      ""
                    );

                    setPasswordMessage(
                      ""
                    );
                  }}
                  className="form-input"
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                />

              </Field>


              <Field label="Confirm Password">

                <input
                  type="password"
                  value={
                    confirmPassword
                  }
                  onChange={(
                    event
                  ) => {
                    setConfirmPassword(
                      event.target
                        .value
                    );

                    setPasswordError(
                      ""
                    );

                    setPasswordMessage(
                      ""
                    );
                  }}
                  className="form-input"
                  placeholder="Enter password again"
                  autoComplete="new-password"
                />

              </Field>

            </div>


            <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-gray-50 p-5 sm:flex-row sm:items-center sm:justify-between">

              <div className="flex items-start gap-3">

                <ShieldCheck
                  size={21}
                  className="mt-0.5 shrink-0 text-gray-400"
                />


                <div>

                  <p className="text-sm font-black text-gray-800">
                    Secure your account
                  </p>


                  <p className="mt-1 text-xs font-semibold leading-5 text-gray-400">
                    Use a strong password with at least 8 characters.
                  </p>

                </div>

              </div>


              <button
                type="submit"
                disabled={
                  changingPassword
                }
                className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-700 disabled:opacity-50"
              >
                {changingPassword ? (
                  <span className="flex items-center gap-2">

                    <Loader2
                      size={16}
                      className="animate-spin"
                    />

                    Updating...

                  </span>
                ) : (
                  "Update Password"
                )}
              </button>

            </div>

          </section>

        </form>

      </div>

    </DashboardLayout>
  );
}


function SectionTitle({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex items-center gap-3">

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


      <div>

        <h2 className="text-xl font-black text-gray-900">
          {title}
        </h2>


        <p className="mt-1 text-sm font-medium text-gray-400">
          {description}
        </p>

      </div>

    </div>
  );
}


function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-5 py-5 first:pt-0 last:pb-0">

      <div className="flex items-start gap-4">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
          <Icon size={18} />
        </div>


        <div>

          <p className="text-sm font-black text-gray-800">
            {title}
          </p>


          <p className="mt-1 max-w-xl text-xs font-semibold leading-5 text-gray-400">
            {description}
          </p>

        </div>

      </div>


      <button
        type="button"
        role="switch"
        aria-checked={
          checked
        }
        onClick={
          onChange
        }
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
          checked
            ? ""
            : "bg-gray-200"
        }`}
        style={
          checked
            ? {
                backgroundColor:
                  "var(--primary)",
              }
            : undefined
        }
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
            checked
              ? "left-6"
              : "left-1"
          }`}
        />
      </button>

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


function formatRole(
  role
) {
  if (!role) {
    return "User";
  }


  return role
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