"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { signIn } from "@/lib/auth";

export type LoginState = {
  error: string | null;
  /** true kur fjalëkalimi është i saktë dhe duhet kodi nga aplikacioni authenticator. */
  needsCode?: boolean;
  email?: string;
};

const ERROR_MESSAGES: Record<string, string> = {
  "2fa_invalid": "Kodi i verifikimit është i pasaktë ose ka skaduar.",
  rate_limited: "Shumë prova të pasakta. Prit 15 minuta dhe provo përsëri, ose rivendos fjalëkalimin.",
  trial_expired:
    "Periudha provuese 14-ditore ka përfunduar. Zgjidh një paketë te /pricing ose na kontakto për ta vazhduar.",
  inactive: "Llogaria është e çaktivizuar. Kontakto kontabilistin ose administratorin e platformës.",
};

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = formData.get("password");
  const code = formData.get("code");

  try {
    await signIn("credentials", {
      email,
      password,
      code: code ? String(code) : "",
      redirectTo: "/",
    });
    return { error: null };
  } catch (err) {
    if (err instanceof CredentialsSignin) {
      if (err.code === "2fa_required") return { error: null, needsCode: true, email };
      const message = ERROR_MESSAGES[err.code];
      if (message) return { error: message, needsCode: err.code === "2fa_invalid", email };
      return { error: "Email ose fjalëkalim i pasaktë.", email };
    }
    if (err instanceof AuthError) {
      return { error: "Email ose fjalëkalim i pasaktë.", email };
    }
    throw err;
  }
}
