import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL?.trim();

const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseKey &&
    !supabaseUrl.includes("YOUR_") &&
    !supabaseKey.includes("YOUR_")
);

export const supabase =
  isSupabaseConfigured
    ? createClient(
        supabaseUrl,
        supabaseKey
      )
    : null;