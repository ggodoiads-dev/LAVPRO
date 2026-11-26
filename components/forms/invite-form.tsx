"use client";

import { useFormState, useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  inviteUser,
  type ActionState,
} from "@/app/(app)/configuracoes/equipe/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="electric" disabled={pending}>
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          <Send className="h-4 w-4" />
          Enviar convite
        </>
      )}
    </Button>
  );
}

export function InviteForm() {
  const [state, action] = useFormState<ActionState, FormData>(inviteUser, {});
  return (
    <form action={action} className="grid gap-4 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-end">
      <div className="space-y-2">
        <Label htmlFor="email">E-mail *</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="colaborador@suaempresa.com"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="nome">Nome (opcional)</Label>
        <Input id="nome" name="nome" placeholder="Ex.: Ana Silva" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="perfil">Perfil *</Label>
        <Select name="perfil" defaultValue="recepcao">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="proprietario">Proprietário</SelectItem>
            <SelectItem value="gerente">Gerente</SelectItem>
            <SelectItem value="recepcao">Recepção</SelectItem>
            <SelectItem value="operacional">Operacional</SelectItem>
            <SelectItem value="financeiro">Financeiro</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Submit />
      </div>

      {state.error ? (
        <div className="md:col-span-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4" />
          <span>{state.error}</span>
        </div>
      ) : null}
      {state.ok ? (
        <div className="md:col-span-4 flex items-start gap-2 rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4" />
          <span>{state.ok}</span>
        </div>
      ) : null}
    </form>
  );
}
