import { createClient } from "@supabase/supabase-js";
import {
  IS_SUPABASE_CONFIGURED,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_URL,
} from "./env";

/**
 * Cliente admin (service role). Usado por fluxos privilegiados do servidor
 * — ex.: convidar usuários via supabase.auth.admin.inviteUserByEmail.
 *
 * NUNCA importar em código client-side. Só server actions / route handlers.
 */
export function createAdminClient() {
  if (!IS_SUPABASE_CONFIGURED || !SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
