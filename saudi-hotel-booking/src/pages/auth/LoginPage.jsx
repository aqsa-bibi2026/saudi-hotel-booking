import {
  useState,
} from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router";

import {
  ArrowLeft,
  BedDouble,
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";

import ThemeSwitcher from "../../components/theme/ThemeSwitcher";
import useAuth from "../../hooks/useAuth";

import {
  supabase,
} from "../../lib/supabase";


export default function LoginPage() {
  const navigate =
    useNavigate();

  const location =
    useLocation();

  const {
    signIn,
    isSupabaseConfigured,
  } = useAuth();


  const [
    email,
    setEmail,
  ] = useState("");

  const [
    password,
    setPassword,
  ] = useState("");

  const [
    showPassword,
    setShowPassword,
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
    loading,
    setLoading,
  ] = useState(false);

  const [
    resetLoading,
    setResetLoading,
  ] = useState(false);


  async function handleForgotPassword() {
    setError("");
    setMessage("");


    if (!email.trim()) {
      setError(
        "Please enter your email address first."
      );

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


    setResetLoading(true);


    try {
      const {
        error: resetError,
      } =
        await supabase.auth
          .resetPasswordForEmail(
            email.trim(),
            {
              redirectTo:
                `${window.location.origin}/reset-password`,
            }
          );


      if (resetError) {
        throw resetError;
      }


      setMessage(
        "Password reset email sent successfully. Please check your inbox."
      );
    } catch (resetError) {
      console.error(
        "Password reset error:",
        resetError
      );


      setError(
        resetError?.message ||
          "Unable to send password reset email."
      );
    } finally {
      setResetLoading(false);
    }
  }


  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    setError("");
    setMessage("");


    if (
      !email.trim() ||
      !password
    ) {
      setError(
        "Please enter your email and password."
      );

      return;
    }


    setLoading(true);


    try {
      const result =
        await signIn({
          email:
            email.trim(),

          password,
        });


      const role =
        result.profile?.role ||
        "customer";


      const requestedPath =
        location.state?.from;


      if (requestedPath) {
        navigate(
          requestedPath,
          {
            replace: true,
          }
        );

        return;
      }


      if (role === "admin") {
        navigate(
          "/admin",
          {
            replace: true,
          }
        );

        return;
      }


      if (
        role ===
        "hotel_owner"
      ) {
        navigate(
          "/owner",
          {
            replace: true,
          }
        );

        return;
      }


      navigate(
        "/",
        {
          replace: true,
        }
      );
    } catch (loginError) {
      setError(
        loginError?.message ||
          "Unable to sign in."
      );
    } finally {
      setLoading(false);
    }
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
                SECURE LOGIN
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


      <main className="mx-auto grid min-h-[calc(100vh-76px)] max-w-[1350px] items-center gap-12 px-5 py-12 lg:grid-cols-2 lg:px-10">

        <div className="hidden lg:block">

          <div
            className="relative overflow-hidden rounded-[38px] p-12 text-white"
            style={{
              background:
                "linear-gradient(135deg, var(--primary), var(--primary-dark))",
            }}
          >

            <div className="relative z-10">

              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                <ShieldCheck
                  size={28}
                />
              </div>


              <h2 className="mt-8 max-w-lg text-5xl font-black leading-tight tracking-tight">
                Manage your stay
                experience from one
                secure account.
              </h2>


              <p className="mt-6 max-w-xl text-lg leading-8 text-white/75">
                Customers, hotel
                partners and platform
                administrators can
                securely access their
                dedicated dashboards.
              </p>


              <div className="mt-10 grid gap-4">

                <Feature
                  icon={
                    Building2
                  }
                  title="Hotel Partner Portal"
                  text="Manage your property and bookings."
                />


                <Feature
                  icon={
                    ShieldCheck
                  }
                  title="Secure Access"
                  text="Role-based platform access."
                />

              </div>

            </div>


            <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/10" />

            <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-white/5" />

          </div>

        </div>


        <div className="mx-auto w-full max-w-[520px]">

          <p
            className="text-sm font-extrabold uppercase tracking-[0.16em]"
            style={{
              color:
                "var(--primary)",
            }}
          >
            Welcome back
          </p>


          <h1 className="mt-3 text-4xl font-black tracking-tight">
            Sign in to your account
          </h1>


          <p className="mt-3 text-gray-500">
            Enter your account information to continue.
          </p>


          {!isSupabaseConfigured && (
            <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-4">

              <p className="font-extrabold text-amber-800">
                Supabase is not connected yet
              </p>

              <p className="mt-1 text-sm leading-6 text-amber-700">
                Add your project URL and publishable key inside{" "}
                <strong>
                  .env.local
                </strong>{" "}
                before using real login.
              </p>

            </div>
          )}


          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}


          {message && (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
              {message}
            </div>
          )}


          <form
            onSubmit={
              handleSubmit
            }
            className="mt-8 space-y-5"
          >

            <div>

              <label className="text-sm font-extrabold text-gray-700">
                Email Address
              </label>


              <div className="relative mt-2">

                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />


                <input
                  type="email"
                  value={email}
                  onChange={(
                    event
                  ) =>
                    setEmail(
                      event.target
                        .value
                    )
                  }
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-2xl border border-gray-200 bg-white py-4 pl-12 pr-4 outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                />

              </div>

            </div>


            <div>

              <div className="flex items-center justify-between">

                <label className="text-sm font-extrabold text-gray-700">
                  Password
                </label>


                <button
                  type="button"
                  onClick={
                    handleForgotPassword
                  }
                  disabled={
                    resetLoading
                  }
                  className="text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    color:
                      "var(--primary)",
                  }}
                >
                  {resetLoading
                    ? "Sending..."
                    : "Forgot password?"}
                </button>

              </div>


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
                  value={password}
                  onChange={(
                    event
                  ) =>
                    setPassword(
                      event.target
                        .value
                    )
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-2xl border border-gray-200 bg-white py-4 pl-12 pr-12 outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
                />


                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      (current) =>
                        !current
                    )
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPassword ? (
                    <EyeOff
                      size={19}
                    />
                  ) : (
                    <Eye
                      size={19}
                    />
                  )}
                </button>

              </div>

            </div>


            <button
              type="submit"
              disabled={
                loading ||
                resetLoading ||
                !isSupabaseConfigured
              }
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 font-extrabold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor:
                  "var(--primary)",
              }}
            >
              <LogIn
                size={19}
              />

              {loading
                ? "Signing in..."
                : "Sign In"}
            </button>

          </form>


          <p className="mt-7 text-center text-sm text-gray-500">
            Don't have an account?{" "}

            <Link
              to="/register"
              className="font-extrabold"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Create account
            </Link>
          </p>

        </div>

      </main>

    </div>
  );
}


function Feature({
  icon: Icon,
  title,
  text,
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 backdrop-blur">

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
        <Icon size={21} />
      </div>


      <div>

        <p className="font-extrabold">
          {title}
        </p>

        <p className="mt-1 text-sm text-white/65">
          {text}
        </p>

      </div>

    </div>
  );
}
