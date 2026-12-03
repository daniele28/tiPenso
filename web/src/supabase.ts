import { createClient } from "@supabase/supabase-js";

// Valori pubblici, passati in fase di build (.env.local in locale, variabili del repo su GitHub).
export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined,
  vapidPublicKey: import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined,
};

export const configured = Boolean(config.supabaseUrl && config.supabaseKey);

export const db = createClient(config.supabaseUrl ?? "http://localhost", config.supabaseKey ?? "missing");
