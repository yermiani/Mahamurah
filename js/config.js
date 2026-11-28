import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://zeelcrtiqsdeioarwhht.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_xGAe4_QdDcWpvqc7Ba-2yQ_DC8FBpN-";

export const STORAGE_BUCKET_MAHAMURAH = "mahamurah-assets";

export const ORDER_TYPES = {
  READY: "ready",
  PO: "po",
};

export const DELIVERY_METHODS = {
  PICKUP: "pickup",
  DELIVERY: "delivery",
};

export const ORDER_STATUS = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SIAP_DIANTAR: "Siap / Diantar",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
