"use client";

import * as React from "react";
import { MoreVertical, UserCog, UserX, UserCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  changeRole,
  deactivateMembership,
  reactivateMembership,
} from "@/app/(app)/configuracoes/equipe/actions";

const PERFIS: { value: string; label: string }[] = [
  { value: "proprietario", label: "Proprietário" },
  { value: "gerente",      label: "Gerente" },
  { value: "recepcao",     label: "Recepção" },
  { value: "operacional",  label: "Operacional" },
  { value: "financeiro",   label: "Financeiro" },
];

export function RoleActions({
  membershipId,
  perfil,
  ativo,
  isSelf,
}: {
  membershipId: string;
  perfil: string;
  ativo: boolean;
  isSelf: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Opções do membro">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Trocar perfil
        </div>
        {PERFIS.map((p) => (
          <form key={p.value} action={changeRole}>
            <input type="hidden" name="membership_id" value={membershipId} />
            <input type="hidden" name="perfil" value={p.value} />
            <DropdownMenuItem asChild>
              <button
                type="submit"
                className="w-full text-left"
                disabled={p.value === perfil}
              >
                <UserCog className="h-4 w-4" />
                {p.label}
                {p.value === perfil ? (
                  <span className="ml-auto text-[10px] text-muted-foreground">
                    atual
                  </span>
                ) : null}
              </button>
            </DropdownMenuItem>
          </form>
        ))}

        {isSelf ? null : (
          <>
            <DropdownMenuSeparator />
            {ativo ? (
              <form action={deactivateMembership}>
                <input type="hidden" name="id" value={membershipId} />
                <DropdownMenuItem asChild>
                  <button
                    type="submit"
                    className="w-full text-left text-destructive"
                  >
                    <UserX className="h-4 w-4" /> Desativar acesso
                  </button>
                </DropdownMenuItem>
              </form>
            ) : (
              <form action={reactivateMembership}>
                <input type="hidden" name="id" value={membershipId} />
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full text-left">
                    <UserCheck className="h-4 w-4" /> Reativar acesso
                  </button>
                </DropdownMenuItem>
              </form>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
