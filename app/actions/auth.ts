"use server";

import { encodedRedirect } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  if (!email || !password) {
    return encodedRedirect("error", "/login", "Ingresa email y contrasena.");
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return encodedRedirect(
      "error",
      "/login",
      "Faltan variables de entorno de Supabase. Revisa .env.local y reinicia el servidor.",
    );
  }

  let authErrorMessage: string | null = null;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      authErrorMessage = error.message;
    }
  } catch (error) {
    authErrorMessage =
      error instanceof Error ? error.message : "Error inesperado de autenticacion.";
  }

  if (authErrorMessage) {
    const normalized = authErrorMessage.toLowerCase();
    const safeMessage =
      normalized.includes("invalid login") ||
      normalized.includes("invalid credentials")
        ? "Credenciales invalidas."
        : `No pudimos iniciar sesion: ${authErrorMessage}`;

    return encodedRedirect("error", "/login", safeMessage);
  }

  revalidatePath("/", "layout");
  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function resetPasswordAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    return encodedRedirect(
      "error",
      "/forgot-password",
      "Ingresa tu email corporativo.",
    );
  }

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/update-password`,
  });

  if (error) {
    return encodedRedirect(
      "error",
      "/forgot-password",
      "No pudimos enviar el correo de recuperacion.",
    );
  }

  return encodedRedirect(
    "success",
    "/forgot-password",
    "Revisa tu correo para continuar.",
  );
}

export async function updatePasswordAction(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) {
    return encodedRedirect(
      "error",
      "/update-password",
      "La contrasena debe tener al menos 8 caracteres.",
    );
  }

  if (password !== confirmPassword) {
    return encodedRedirect(
      "error",
      "/update-password",
      "Las contrasenas no coinciden.",
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return encodedRedirect(
      "error",
      "/update-password",
      "No pudimos actualizar la contrasena.",
    );
  }

  redirect("/dashboard");
}
