import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSession } from "@/lib/auth/session";
import { listMembershipsDoTenant } from "@/lib/data/queries";
import { InviteForm } from "@/components/forms/invite-form";
import { RoleActions } from "@/components/forms/role-actions";
import { formatDate, initials } from "@/lib/utils";

export const metadata = { title: "Equipe & permissões" };

const PERFIS_LABEL: Record<string, string> = {
  superadmin: "Superadmin",
  proprietario: "Proprietário",
  gerente: "Gerente",
  recepcao: "Recepção",
  operacional: "Operacional",
  financeiro: "Financeiro",
};

const PERFIS_VARIANT: Record<
  string,
  "default" | "secondary" | "success" | "warning" | "outline"
> = {
  superadmin: "default",
  proprietario: "success",
  gerente: "secondary",
  recepcao: "outline",
  operacional: "outline",
  financeiro: "secondary",
};

export default async function EquipePage() {
  const [session, memberships] = await Promise.all([
    getSession(),
    listMembershipsDoTenant(),
  ]);

  const podeEscrever =
    !!session.activeMembership &&
    ["superadmin", "proprietario", "gerente"].includes(
      session.activeMembership.perfil,
    );
  const podeTrocarPerfil =
    !!session.activeMembership &&
    ["superadmin", "proprietario"].includes(session.activeMembership.perfil);

  const ativos = memberships.filter((m) => m.ativo).length;

  return (
    <div>
      <PageHeader
        title="Equipe & permissões"
        description="Convide pessoas para a sua empresa e defina o que cada perfil pode fazer."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/configuracoes">
              <ArrowLeft className="h-4 w-4" /> Voltar
            </Link>
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Usuários ativos
            </div>
            <div className="mt-2 text-2xl font-semibold">{ativos}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Perfis disponíveis
            </div>
            <div className="mt-2 text-2xl font-semibold">6</div>
            <div className="text-xs text-muted-foreground">
              Permissões reforçadas no banco (RLS).
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Seu perfil
            </div>
            <div className="mt-2 text-xl font-semibold capitalize">
              {session.activeMembership?.perfil ?? "—"}
            </div>
          </CardContent>
        </Card>
      </div>

      {podeEscrever ? (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-secondary" />
              Convidar novo usuário
            </CardTitle>
          </CardHeader>
          <CardContent>
            <InviteForm />
          </CardContent>
        </Card>
      ) : (
        <Card className="mb-6 border-warning/40 bg-warning/5">
          <CardContent className="p-5 text-sm text-muted-foreground">
            Seu perfil atual não permite convidar novos usuários. Peça para o
            proprietário da empresa.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Membros da empresa</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>Perfil</TableHead>
                <TableHead>Última atualização</TableHead>
                <TableHead className="text-right">Status</TableHead>
                {podeTrocarPerfil ? <TableHead className="w-10" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {memberships.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {initials(m.profile_nome ?? m.profile_email ?? "?")}
                      </div>
                      <div>
                        <div className="font-medium">
                          {m.profile_nome ?? "(sem nome)"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {m.profile_email ?? "—"}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={PERFIS_VARIANT[m.perfil] ?? "outline"}
                      className="capitalize"
                    >
                      {PERFIS_LABEL[m.perfil] ?? m.perfil}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(m.updated_at, { dateStyle: "short" })}
                  </TableCell>
                  <TableCell className="text-right">
                    {m.ativo ? (
                      <Badge variant="success">Ativo</Badge>
                    ) : (
                      <Badge variant="secondary">Inativo</Badge>
                    )}
                  </TableCell>
                  {podeTrocarPerfil ? (
                    <TableCell className="text-right">
                      <RoleActions
                        membershipId={m.id}
                        perfil={m.perfil}
                        ativo={m.ativo}
                        isSelf={m.user_id === session.user?.id}
                      />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
              {memberships.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={podeTrocarPerfil ? 5 : 4}
                    className="text-center text-sm text-muted-foreground"
                  >
                    Nenhum membro ainda. Convide o primeiro acima.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">O que cada perfil pode fazer</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 text-sm">
          <div>
            <div className="font-medium">Proprietário</div>
            <div className="text-xs text-muted-foreground">
              Tudo da empresa: cadastros, operação, financeiro, campanhas, equipe.
            </div>
          </div>
          <div>
            <div className="font-medium">Gerente</div>
            <div className="text-xs text-muted-foreground">
              Operação + gestão. Pode convidar recepção, operacional, financeiro.
            </div>
          </div>
          <div>
            <div className="font-medium">Recepção</div>
            <div className="text-xs text-muted-foreground">
              Clientes, veículos, agenda, abertura de OS, recebimentos.
            </div>
          </div>
          <div>
            <div className="font-medium">Operacional</div>
            <div className="text-xs text-muted-foreground">
              Visualização e execução de OS atribuídas.
            </div>
          </div>
          <div>
            <div className="font-medium">Financeiro</div>
            <div className="text-xs text-muted-foreground">
              Contas a pagar/receber, DRE, comissões, relatórios financeiros.
            </div>
          </div>
          <div>
            <div className="font-medium">Superadmin</div>
            <div className="text-xs text-muted-foreground">
              Acesso a <code>/admin</code>: todas as empresas, assinaturas, MRR,
              webhooks. Não é um perfil de empresa, é da plataforma.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
