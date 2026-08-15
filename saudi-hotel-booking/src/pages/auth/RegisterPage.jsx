import useAuth from "../../hooks/useAuth";
import {
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router";

import {
  ArrowLeft,
  BedDouble,
  Building2,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  User,
  UserPlus,
  Users,
} from "lucide-react";

import ThemeSwitcher from "../../components/theme/ThemeSwitcher";

export default function RegisterPage() {
  const navigate =
    useNavigate();

  const {
    signUp,
    isSupabaseConfigured,
  } = useAuth();

  const [form, setForm] =
    useState({
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "customer",
    });

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);

  function handleChange(
    event
  ) {
    const {
      name,
      value,
    } = event.target;

    setForm(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );
  }

  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    setError("");

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.password
    ) {
      setError(
        "Please complete all required fields."
      );

      return;
    }

    if (
      form.password.length <
      8
    ) {
      setError(
        "Password must contain at least 8 characters."
      );

      return;
    }

    if (
      form.password !==
      form.confirmPassword
    ) {
      setError(
        "Passwords do not match."
      );

      return;
    }

    setLoading(true);

    try {
      const data =
        await signUp({
          fullName:
            form.fullName.trim(),

          email:
            form.email.trim(),

          password:
            form.password,

          role:
            form.role,
        });

      if (data.session) {
        if (
          form.role ===
          "hotel_owner"
        ) {
          navigate(
            "/owner/register"
          );
        } else {
          navigate("/");
        }

        return;
      }

      setSuccess(true);
    } catch (signupError) {
      setError(
        signupError.message ||
          "Unable to create account."
      );
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f9f8] px-5 py-12">
        <div className="w-full max-w-xl rounded-[32px] border border-gray-100 bg-white p-9 text-center shadow-xl sm:p-12">
          <div
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full"
            style={{
              color:
                "var(--primary)",

              backgroundColor:
                "var(--primary-soft)",
            }}
          >
            <Check
              size={36}
            />
          </div>

          <h1 className="mt-7 text-3xl font-black">
            Check your email
          </h1>

          <p className="mt-4 leading-7 text-gray-500">
            Your account has been
            created. If email
            confirmation is enabled,
            confirm your email before
            signing in.
          </p>

          <Link
            to="/login"
            className="mt-8 inline-flex rounded-xl px-6 py-3 font-extrabold text-white"
            style={{
              backgroundColor:
                "var(--primary)",
            }}
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f9f8]">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex min-h-[76px] max-w-[1400px] items-center justify-between gap-5 px-5 lg:px-10">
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
              <BedDouble
                size={23}
              />
            </div>

            <div>
              <h1 className="text-xl font-black">
                StaySaudi
              </h1>

              <p className="-mt-1 text-[10px] font-bold tracking-[0.14em] text-gray-400">
                CREATE ACCOUNT
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-5">
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>

            <Link
              to="/"
              className="flex items-center gap-2 text-sm font-bold text-gray-500"
            >
              <ArrowLeft
                size={17}
              />

              <span className="hidden sm:inline">
                Back to website
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1300px] items-center gap-12 px-5 py-12 lg:grid-cols-[.85fr_1.15fr] lg:px-10">
        <div className="hidden lg:block">
          <p
            className="text-sm font-extrabold uppercase tracking-[0.16em]"
            style={{
              color:
                "var(--primary)",
            }}
          >
            Join StaySaudi
          </p>

          <h2 className="mt-4 text-5xl font-black leading-tight tracking-tight">
            One platform.
            <br />
            Multiple experiences.
          </h2>

          <p className="mt-5 max-w-lg text-lg leading-8 text-gray-500">
            Book verified properties
            as a customer or register
            as a hotel partner and
            grow your business.
          </p>
        </div>

        <div className="rounded-[32px] border border-gray-100 bg-white p-6 shadow-[0_20px_70px_rgba(30,50,40,.08)] sm:p-9">
          <h1 className="text-3xl font-black">
            Create your account
          </h1>

          <p className="mt-2 text-gray-500">
            Select your account type
            and enter your information.
          </p>

          {!isSupabaseConfigured && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Add your Supabase URL
              and publishable key in
              <strong>
                {" "}
                .env.local
              </strong>
              .
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          <form
            onSubmit={
              handleSubmit
            }
            className="mt-7"
          >
            <label className="text-sm font-extrabold text-gray-700">
              Account Type
            </label>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <RoleButton
                active={
                  form.role ===
                  "customer"
                }
                icon={Users}
                title="Customer"
                text="Search and book hotels."
                onClick={() =>
                  setForm(
                    (
                      previous
                    ) => ({
                      ...previous,
                      role:
                        "customer",
                    })
                  )
                }
              />

              <RoleButton
                active={
                  form.role ===
                  "hotel_owner"
                }
                icon={
                  Building2
                }
                title="Hotel Owner"
                text="List and manage your hotel."
                onClick={() =>
                  setForm(
                    (
                      previous
                    ) => ({
                      ...previous,
                      role:
                        "hotel_owner",
                    })
                  )
                }
              />
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-sm font-extrabold text-gray-700">
                  Full Name *
                </label>

                <div className="relative mt-2">
                  <User
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    name="fullName"
                    value={
                      form.fullName
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Your full name"
                    className="w-full rounded-2xl border border-gray-200 py-4 pl-12 pr-4 outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm font-extrabold text-gray-700">
                  Email Address *
                </label>

                <div className="relative mt-2">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="email"
                    name="email"
                    value={
                      form.email
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-gray-200 py-4 pl-12 pr-4 outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-extrabold text-gray-700">
                  Password *
                </label>

                <div className="relative mt-2">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    name="password"
                    value={
                      form.password
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-2xl border border-gray-200 py-4 pl-12 pr-12 outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (
                          previous
                        ) =>
                          !previous
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? (
                      <EyeOff
                        size={
                          18
                        }
                      />
                    ) : (
                      <Eye
                        size={
                          18
                        }
                      />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-extrabold text-gray-700">
                  Confirm Password *
                </label>

                <div className="relative mt-2">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    name="confirmPassword"
                    value={
                      form.confirmPassword
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Repeat password"
                    className="w-full rounded-2xl border border-gray-200 py-4 pl-12 pr-4 outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                loading ||
                !isSupabaseConfigured
              }
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor:
                  "var(--primary)",
              }}
            >
              <UserPlus
                size={19}
              />

              {loading
                ? "Creating Account..."
                : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an
            account?{" "}
            <Link
              to="/login"
              className="font-extrabold"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function RoleButton({
  active,
  icon: Icon,
  title,
  text,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl border p-4 text-left transition"
      style={
        active
          ? {
              borderColor:
                "var(--primary)",

              backgroundColor:
                "var(--primary-soft)",
            }
          : {
              borderColor:
                "#e5e7eb",

              backgroundColor:
                "white",
            }
      }
    >
      <Icon
        size={22}
        style={{
          color: active
            ? "var(--primary)"
            : "#6b7280",
        }}
      />

      <p className="mt-3 font-extrabold">
        {title}
      </p>

      <p className="mt-1 text-xs leading-5 text-gray-500">
        {text}
      </p>
    </button>
  );
}


