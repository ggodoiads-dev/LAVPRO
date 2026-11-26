"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { APP_URL } from "@/lib/supabase/env";
import {
  atualizarMembershipSchema,
  conviteSchema,
} from "@/lib/validators";

export interface ActionState {
  error?: string;
  ok?: string;
}

/**
 * Convida um usuário para a empresa ativa com o perfil escolhido.
 *
 * - Se o e-mail já existe em auth.users, apenas cria/atualiza o membership.
 * - Se não existe, dispara convite via supabase.auth.admin.inviteUserByEmail
 *   (o Supabase manda e-mail com link de setup de senha) e cria o membership
 *   assim que o user_id é retornado.
 */
export async function inviteUser(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = conviteSchema.safeParse({
    email: form.get("email"),
    nome: form.get("nome"),
    perfil: form.get("perfil"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const session = await getSession();
  const supabase = createServerSupabase();
  if (!supabase || !session.activeTenant) {
    return { error: "Configure o Supabase e esteja logado em uma empresa." };
  }

  // Apenas superadmin, proprietário ou gerente podem convidar.
  const perfilAtual = session.activeMembership?.perfil;
  if (!perfilAtual || !["superadmin", "proprietario", "gerente"].includes(perfilAtual)) {
    return { error: "Seu perfil não permite convidar novos usuários." };
  }
  if (perfilAtual === "gerente" && parsed.data.perfil === "proprietario") {
    return { error: "Um gerente não pode convidar outro proprietário." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { error: "Service role do Supabase não configurado no servidor." };
  }

  // 1. Tenta localizar user existente por email (varre a listagem paginada).
  let userId: string | null = null;
  try {
    const { data: list } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    userId =
      list?.users.find(
        (u) => (u.email ?? "").toLowerCase() === parsed.data.email.toLowerCase(),
      )?.id ?? null;
  } catch {
    // ignora; vamos tentar convidar
  }

  // 2. Se não existe, dispara convite por e-mail. Supabase cria o user.
  if (!userId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(
      parsed.data.email,
      {
        redirectTo: `${APP_URL}/login`,
        data: parsed.data.nome ? { nome: parsed.data.nome } : undefined,
      },
    );
    if (error) {
      return { error: `Falha ao enviar convite: ${error.message}` };
    }
    userId = data.user?.id ?? null;
  }

  if (!userId) {
    return {
      error:
        "Não foi possível obter o id do usuário convidado. Peça pra pessoa checar o e-mail e tentar novamente.",
    };
  }

  // 3. Garante o profile (necessário pela FK em memberships).
  await admin
    .from("profiles")
    .upsert(
      {
        id: userId,
        nome: parsed.data.nome ?? parsed.data.email.split("@")[0],
        email: parsed.data.email,
      },
      { onConflict: "id" },
    );

  // 4. Cria / atualiza a membership para a empresa ativa.
  const { error: memErr } = await admin.from("memberships").upsert(
    {
      tenant_id: session.activeTenant.id,
      user_id: userId,
      perfil: parsed.data.perfil,
      ativo: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "tenant_id,user_id" },
  );

  if (memErr) {
    return { error: `Convite feito mas membership falhou: ${memErr.message}` };
  }

  revalidatePath("/configuracoes/equipe");
  return {
    ok: `${parsed.data.email} convidado(a) como ${parsed.data.perfil}. ${
      parsed.data.email ? "Checa o e-mail dele(a) para setup da senha." : ""
    }`,
  };
}

/**
 * Altera o perfil de uma membership existente.
 * Uso em <form action={...}>: ignora o retorno.
 */
export async function changeRole(form: FormData): Promise<void> {
  const parsed = atualizarMembershipSchema.safeParse({
    membership_id: form.get("membership_id"),
    perfil: form.get("perfil"),
  });
  if (!parsed.success) return;

  const session = await getSession();
  const supabase = createServerSupabase();
  if (!supabase || !session.activeTenant) return;

  const perfilAtual = session.activeMembership?.perfil;
  if (!perfilAtual || !["superadmin", "proprietario"].includes(perfilAtual)) {
    return;
  }

  await supabase
    .from("memberships")
    .update({ perfil: parsed.data.perfil, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.membership_id)
    .eq("tenant_id", session.activeTenant.id);

  revalidatePath("/configuracoes/equipe");
}

/**
 * Desativa (não deleta) uma membership. Mantém histórico de auditoria.
 */
export async function deactivateMembership(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const session = await getSession();
  const supabase = createServerSupabase();
  if (!supabase || !session.activeTenant) return;
  const perfilAtual = session.activeMembership?.perfil;
  if (!perfilAtual || !["superadmin", "proprietario"].includes(perfilAtual)) {
    return;
  }

  await supabase
    .from("memberships")
    .update({ ativo: false, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("tenant_id", session.activeTenant.id);

  revalidatePath("/configuracoes/equipe");
}

/**
 * Reativa uma membership previamente desativada.
 */
export async function reactivateMembership(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const session = await getSession();
  const supabase = createServerSupabase();
  if (!supabase || !session.activeTenant) return;
  const perfilAtual = session.activeMembership?.perfil;
  if (!perfilAtual || !["superadmin", "proprietario"].includes(perfilAtual)) {
    return;
  }

  await supabase
    .from("memberships")
    .update({ ativo: true, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("tenant_id", session.activeTenant.id);

  revalidatePath("/configuracoes/equipe");
}
