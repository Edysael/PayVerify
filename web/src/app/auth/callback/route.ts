import { createSupabaseServerClient } from "../../../lib/supabase-server";
import { redirectTo } from "../../../lib/redirect";
import { safeNextPath } from "../../../lib/safe-next";

// Recibe los enlaces de Supabase (confirmación de cuenta y recuperación de contraseña).
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return redirectTo(next);
    }
  }
  return redirectTo("/sign-in?error=auth_callback");
}
