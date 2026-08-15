import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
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
  supabase,
} from "../../lib/supabase";


export default function ResetPasswordPage() {
  const navigate =
    useNavigate();

  const [
    password,
    setPassword,
  ] = useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    checkingSession,
    setCheckingSession,
  ] = useState(true);

  const [
    hasSession,
    setHasSession,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState(false);


  useEffect(() => {
    if (!supabase) {
      setError(
        "Supabase is not connected."
      );

      setCheckingSession(false);
      return;
    }


    let mounted = true;


    async function checkSession() {
      const {
        data,
      } =
        await supabase.auth
          .getSession();


      if (!mounted) {
        return;
      }


      setHasSession(
        Boolean(
          data?.session
        )
      );

      setCheckingSession(
        false
      );
    }


    void checkSession();


    const {
      data: listener,
    } =
      supabase.auth
        .onAuthStateChange(
          (
            event,
            session
          ) => {
            if (!mounted) {
              return;
            }


            if (
              event ===
                "PASSWORD_RECOVERY" ||
              session
            ) {
              setHasSession(
                true
              );

              setCheckingSession(
                false
              );
            }
          }
        );


    return () => {
      mounted = false;

      listener
        ?.subscription
        ?.unsubscribe();
    };
  }, []);


  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    setError("");


    if (
      password.length < 8
    ) {
      setError(
        "Password must be at least 8 characters."
      );

      return;
    }


    if (
      password !==
      confirmPassword
    ) {
      setError(
        "Passwords do not match."
      );

      return;
    }


    if (!supabase) {
      return;
    }


    setLoading(true);


    const {
      error:
        updateError,
    } =
      await supabase.auth
        .updateUser({
          password,
        });


    if (updateError) {
      console.error(
        "Password update error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to update password."
      );

      setLoading(false);
      return;
    }


    setSuccess(true);
    setLoading(false);


    setTimeout(() => {
      navigate(
        "/login",
        {
          replace: true,
        }
      );
    }, 1800);
  }


  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">

        <div className="text-center">

          <Loader2
            size={36}
            className="mx-auto animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />

          <p className="mt-4 text-sm font-bold text-gray-500">
            Verifying password link...
          </p>

        </div>

      </div>
    );
  }


  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">

      <div className="w-full max-w-md rounded-[30px] border border-gray-100 bg-white p-7 shadow-sm sm:p-9">

        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{
            color:
              "var(--primary)",
            backgroundColor:
              "var(--primary-soft)",
          }}
        >
          {success ? (
            <CheckCircle2
              size={27}
            />
          ) : (
            <KeyRound
              size={27}
            />
          )}
        </div>


        {success ? (
          <div className="text-center">

            <h1 className="mt-6 text-2xl font-black text-gray-900">
              Password Updated
            </h1>

            <p className="mt-3 text-sm font-semibold leading-6 text-gray-500">
              Your new password has been saved successfully.
            </p>

            <p className="mt-3 text-xs font-bold text-gray-400">
              Redirecting to login...
            </p>

          </div>
        ) : (
          <>

            <div className="text-center">

              <p
                className="mt-5 text-xs font-black uppercase tracking-[0.14em]"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                StaySaudi Account
              </p>

              <h1 className="mt-2 text-2xl font-black text-gray-900">
                Set Your Password
              </h1>

              <p className="mt-3 text-sm font-semibold leading-6 text-gray-500">
                Create a secure password for your StaySaudi account.
              </p>

            </div>


            {!hasSession && (
              <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-700">
                This password link is invalid or expired. Please request a new password email.
              </div>
            )}


            {error && (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
                {error}
              </div>
            )}


            {hasSession && (
              <form
                onSubmit={
                  handleSubmit
                }
                className="mt-7 space-y-5"
              >

                <label className="block">

                  <span className="mb-2 block text-sm font-extrabold text-gray-700">
                    New Password
                  </span>


                  <div className="relative">

                    <input
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      value={
                        password
                      }
                      onChange={
                        (event) =>
                          setPassword(
                            event.target
                              .value
                          )
                      }
                      placeholder="Minimum 8 characters"
                      className="form-input pr-12"
                    />


                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(
                          (current) =>
                            !current
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword ? (
                        <EyeOff
                          size={18}
                        />
                      ) : (
                        <Eye
                          size={18}
                        />
                      )}
                    </button>

                  </div>

                </label>


                <label className="block">

                  <span className="mb-2 block text-sm font-extrabold text-gray-700">
                    Confirm Password
                  </span>

                  <input
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={
                      confirmPassword
                    }
                    onChange={
                      (event) =>
                        setConfirmPassword(
                          event.target
                            .value
                        )
                    }
                    placeholder="Enter password again"
                    className="form-input"
                  />

                </label>


                <button
                  type="submit"
                  disabled={
                    loading
                  }
                  className="primary-btn w-full justify-center"
                >

                  {loading ? (
                    <>
                      <Loader2
                        size={17}
                        className="mr-2 animate-spin"
                      />

                      Saving...
                    </>
                  ) : (
                    <>
                      <KeyRound
                        size={17}
                        className="mr-2"
                      />

                      Set Password
                    </>
                  )}

                </button>

              </form>
            )}


            <div className="mt-6 text-center">

              <Link
                to="/login"
                className="text-sm font-black"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                Back to Login
              </Link>

            </div>

          </>
        )}

      </div>

    </div>
  );
}
