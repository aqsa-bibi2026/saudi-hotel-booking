import {
  useEffect,
  useState,
} from "react";

import AuthContext from "./AuthContext";

import {
  isSupabaseConfigured,
  supabase,
} from "../lib/supabase";


function profileFromUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: user.id,

    email:
      user.email || "",

    full_name:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      "",

    role:
      user.user_metadata?.role ||
      "customer",

    hotel_id:
      user.user_metadata?.hotel_id ||
      null,
  };
}


async function getDatabaseProfile(user) {
  if (!supabase || !user?.id) {
    return profileFromUser(user);
  }

  const fallback =
    profileFromUser(user);

  const {
    data,
    error,
  } = await supabase
    .from("profiles")
    .select(
      `
        id,
        full_name,
        email,
        role,
        hotel_id,
        is_active
      `
    )
    .eq("id", user.id)
    .maybeSingle();


  if (error) {
    console.error(
      "Profile loading error:",
      error.message
    );

    return fallback;
  }


  if (!data) {
    return fallback;
  }


  return {
    ...fallback,
    ...data,

    email:
      data.email ||
      user.email ||
      "",
  };
}


export default function AuthProvider({
  children,
}) {
  const [user, setUser] =
    useState(null);

  const [profile, setProfile] =
    useState(null);

  const [loading, setLoading] =
    useState(
      () =>
        isSupabaseConfigured
    );


  /*
   * INITIAL AUTH LOAD
   *
   * Important:
   * loading tab tak false nahi hoga
   * jab tak database profile bhi
   * load na ho jaye.
   */
  useEffect(() => {
    if (!supabase) {
      return;
    }


    let active = true;


    async function initializeAuth() {
      try {
        const {
          data,
          error,
        } =
          await supabase.auth.getSession();


        if (!active) {
          return;
        }


        if (error) {
          throw error;
        }


        const authUser =
          data?.session?.user ||
          null;


        if (!authUser) {
          setUser(null);
          setProfile(null);
          setLoading(false);

          return;
        }


        /*
         * Database role pehle load hoga.
         */
        const databaseProfile =
          await getDatabaseProfile(
            authUser
          );


        if (!active) {
          return;
        }


        setUser(authUser);

        setProfile(
          databaseProfile
        );

        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }


        console.error(
          "Unable to initialize auth:",
          error
        );


        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    }


    void initializeAuth();


    /*
     * AUTH CHANGES
     */
    const {
      data: authListener,
    } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!active) {
            return;
          }


          /*
           * Initial session ko upar
           * initializeAuth handle karta hai.
           */
          if (
            event ===
            "INITIAL_SESSION"
          ) {
            return;
          }


          const authUser =
            session?.user ||
            null;


          if (
            event ===
              "SIGNED_OUT" ||
            !authUser
          ) {
            setUser(null);
            setProfile(null);
            setLoading(false);

            return;
          }


          /*
           * Token refresh mein profile
           * dubara load karna zaroori nahi.
           */
          if (
            event ===
            "TOKEN_REFRESHED"
          ) {
            setUser(authUser);

            return;
          }


          /*
           * Login / user update par
           * database profile load hogi.
           */
          setLoading(true);


          window.setTimeout(
            async () => {
              const databaseProfile =
                await getDatabaseProfile(
                  authUser
                );


              if (!active) {
                return;
              }


              setUser(authUser);

              setProfile(
                databaseProfile
              );

              setLoading(false);
            },
            0
          );
        }
      );


    return () => {
      active = false;

      authListener.subscription.unsubscribe();
    };
  }, []);


  /*
   * LOGIN
   */
  async function signIn({
    email,
    password,
  }) {
    if (!supabase) {
      throw new Error(
        "Supabase is not configured yet."
      );
    }


    const {
      data,
      error,
    } =
      await supabase.auth.signInWithPassword(
        {
          email,
          password,
        }
      );


    if (error) {
      throw error;
    }


    const databaseProfile =
      await getDatabaseProfile(
        data.user
      );


    setUser(data.user);

    setProfile(
      databaseProfile
    );

    setLoading(false);


    return {
      ...data,

      profile:
        databaseProfile,
    };
  }


  /*
   * REGISTER
   */
  async function signUp({
    fullName,
    email,
    password,
    role,
  }) {
    if (!supabase) {
      throw new Error(
        "Supabase is not configured yet."
      );
    }


    const safeRole =
      role === "hotel_owner"
        ? "hotel_owner"
        : "customer";


    const {
      data,
      error,
    } =
      await supabase.auth.signUp(
        {
          email,
          password,

          options: {
            data: {
              full_name:
                fullName,

              role:
                safeRole,
            },
          },
        }
      );


    if (error) {
      throw error;
    }


    return data;
  }


  /*
   * LOGOUT
   */
  async function signOut() {
    if (!supabase) {
      return;
    }


    const {
      error,
    } =
      await supabase.auth.signOut();


    if (error) {
      throw error;
    }


    setUser(null);
    setProfile(null);
    setLoading(false);
  }


  /*
   * REFRESH DATABASE PROFILE
   */
  async function refreshProfile() {
    if (!user) {
      return null;
    }


    const databaseProfile =
      await getDatabaseProfile(
        user
      );


    setProfile(
      databaseProfile
    );


    return databaseProfile;
  }


  const value = {
    user,
    profile,
    loading,

    isSupabaseConfigured,

    signIn,
    signUp,
    signOut,
    refreshProfile,
  };


  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
}