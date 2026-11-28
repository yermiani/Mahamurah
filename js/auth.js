import { supabase } from "./config.js";

function resolveAdminLoginUrl(fromSubfolder = false) {
  return fromSubfolder ? "login.html" : "login.html";
}

function resolveAdminDashboardUrl(fromSubfolder = false) {
  return fromSubfolder ? "./index.html" : "./admin/index.html";
}

export async function getAdminProfileByUserId(userId) {
  if (!userId) return null;

  const { data, error } = await supabase
    .from("admin_profiles")
    .select("id, nama_lengkap, no_wa, role, aktif, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Gagal mengambil profil admin:", error.message);
    return null;
  }

  return data || null;
}

export async function getCurrentAdminSession() {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return null;
  }

  const profil = await getAdminProfileByUserId(session.user.id);
  if (!profil || profil.aktif !== true) {
    return {
      user: session.user,
      session,
      profil: null,
      isAuthorizedAdmin: false,
    };
  }

  return {
    user: session.user,
    session,
    profil,
    isAuthorizedAdmin: true,
  };
}

export async function loginAdmin(email, password) {
  const cleanEmail = String(email || "").trim();
  const cleanPassword = String(password || "");

  if (!cleanEmail || !cleanPassword) {
    throw new Error("Email administrator dan kata sandi wajib diisi.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPassword,
  });

  if (error) {
    throw new Error(error.message || "Email atau kata sandi tidak valid.");
  }

  const user = data?.user;
  if (!user) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const profil = await getAdminProfileByUserId(user.id);
  if (!profil || profil.aktif !== true) {
    await supabase.auth.signOut();
    throw new Error(
      "Akun ini tidak terdaftar sebagai administrator aktif di MahaMurah.",
    );
  }

  return {
    user,
    session: data.session,
    profil,
  };
}

export async function logoutAdmin(redirect = true, fromSubfolder = false) {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error("Gagal keluar dari sesi admin:", error.message);
  }

  if (redirect && typeof window !== "undefined") {
    window.location.replace(resolveAdminLoginUrl(fromSubfolder));
  }
}

export async function requireAdminAuth({ fromSubfolder = false } = {}) {
  const info = await getCurrentAdminSession();

  if (!info || !info.isAuthorizedAdmin) {
    if (info?.user) {
      await supabase.auth.signOut();
    }
    if (typeof window !== "undefined") {
      window.location.replace(resolveAdminLoginUrl(fromSubfolder));
    }
    return null;
  }

  return info;
}

export function redirectIfAdminLoggedIn({ fromSubfolder = false } = {}) {
  return getCurrentAdminSession().then((info) => {
    if (info?.isAuthorizedAdmin && typeof window !== "undefined") {
      window.location.replace(resolveAdminDashboardUrl(fromSubfolder));
      return true;
    }
    return false;
  });
}

export function onAdminAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    if (!session?.user) {
      callback?.(event, null);
      return;
    }
    const profil = await getAdminProfileByUserId(session.user.id);
    const isAuthorizedAdmin = Boolean(profil && profil.aktif === true);
    callback?.(event, {
      user: session.user,
      session,
      profil,
      isAuthorizedAdmin,
    });
  });
}
