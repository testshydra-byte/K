import * as React from "react"
import { useListUsers, useCreateUser, useDeleteUser } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Trash2, UserPlus, ShieldAlert, ChevronRight, Eye, EyeOff, CheckCircle2, AlertCircle, Clock, X } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BASE_URL } from "@/lib/api";

type Installment = {
  id: number; number: number; amount: number;
  dueDate: string; status: string; paidAt: string | null;
};
type UserFull = {
  id: number; name: string; cpf: string; rawPassword?: string;
  turma: string; isAdmin: boolean; points: number;
  paidCount: number; overdueCount: number; totalContributed: number;
};

function formatCpfDisplay(cpf: string) {
  const d = cpf.replace(/\D/g, "");
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
}

function StatusBadge({ status }: { status: string }) {
  if (status === "paid") return <Badge variant="success" className="gap-1 text-[10px]"><CheckCircle2 className="w-2.5 h-2.5" /> Paga</Badge>;
  if (status === "overdue") return <Badge variant="destructive" className="gap-1 text-[10px]"><AlertCircle className="w-2.5 h-2.5" /> Atrasada</Badge>;
  return <Badge variant="outline" className="gap-1 text-[10px]"><Clock className="w-2.5 h-2.5" /> Pendente</Badge>;
}

function UserProfileModal({ user, onClose }: { user: UserFull; onClose: () => void }) {
  const [installments, setInstallments] = React.useState<Installment[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);

  React.useEffect(() => {
    fetch(`${BASE_URL}admin/users/${user.id}/installments`, { credentials: "include" })
      .then(r => r.json())
      .then(data => { setInstallments(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [user.id]);

  return (
    <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-card-border shrink-0">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10">
            <AvatarFallback className="bg-primary/20 text-primary font-bold">{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-bold">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.turma}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="w-5 h-5" /></Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-card border border-card-border rounded-xl p-3 text-center">
            <p className="text-2xl font-extrabold text-primary">{user.points}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Pontos</p>
          </div>
          <div className="bg-card border border-card-border rounded-xl p-3 text-center">
            <p className="text-2xl font-extrabold text-green-400">{user.paidCount}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Pagas</p>
          </div>
          <div className="bg-card border border-card-border rounded-xl p-3 text-center">
            <p className="text-2xl font-extrabold text-destructive">{user.overdueCount}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Atrasadas</p>
          </div>
        </div>

        {/* Credentials */}
        <Card className="border-card-border">
          <CardContent className="p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Acesso</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">CPF (login)</span>
              <span className="font-mono text-sm font-bold">{formatCpfDisplay(user.cpf)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Senha</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm">
                  {showPassword ? (user.rawPassword ?? "—") : "••••••••"}
                </span>
                <button onClick={() => setShowPassword(p => !p)} className="text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Total pago</span>
              <span className="font-bold text-green-400">{formatCurrency(user.totalContributed)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Installments */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Parcelas</p>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl mb-2" />)
          ) : (
            <div className="space-y-2">
              {installments.map(inst => (
                <div key={inst.id} className="flex items-center justify-between bg-card border border-card-border rounded-xl px-4 py-3">
                  <div>
                    <p className="text-sm font-bold">Parcela {inst.number}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Vence: {formatDate(inst.dueDate)}
                      {inst.paidAt && ` • Paga: ${formatDate(inst.paidAt)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{formatCurrency(inst.amount)}</span>
                    <StatusBadge status={inst.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminUsers() {
  const { data: users, isLoading } = useListUsers({ query: { queryKey: ["/api/users"] } });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();

  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<UserFull | null>(null);
  const [formData, setFormData] = React.useState({ name: "", cpf: "", password: "", turma: "", isAdmin: false });

  function formatCpfInput(value: string) {
    const d = value.replace(/\D/g, "").substring(0, 11);
    return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createUser.mutate({ data: { ...formData, cpf: formData.cpf.replace(/\D/g, "") } }, {
      onSuccess: () => {
        toast({ title: "Membro criado!" });
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        setIsCreateOpen(false);
        setFormData({ name: "", cpf: "", password: "", turma: "", isAdmin: false });
      },
      onError: (err: any) => {
        toast({ title: "Erro", description: err?.message ?? "Não foi possível criar o membro", variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Remover ${name}?`)) {
      deleteUser.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Membro removido." });
          queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        }
      });
    }
  };

  return (
    <>
      {selectedUser && (
        <UserProfileModal user={selectedUser} onClose={() => setSelectedUser(null)} />
      )}

      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex justify-end">
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><UserPlus className="w-4 h-4" /> Novo Membro</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Adicionar Membro</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <Input placeholder="Nome Completo" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                <Input
                  type="text" inputMode="numeric"
                  placeholder="CPF (000.000.000-00)"
                  value={formData.cpf}
                  onChange={e => setFormData({ ...formData, cpf: formatCpfInput(e.target.value) })}
                  required
                />
                <Input placeholder="Turma (ex: T1, T2)" value={formData.turma} onChange={e => setFormData({ ...formData, turma: e.target.value })} />
                <Input type="password" placeholder="Senha temporária" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} required />
                <div className="flex items-center justify-between p-3 rounded-lg border border-card-border">
                  <div>
                    <p className="font-medium">Administrador</p>
                    <p className="text-xs text-muted-foreground">Pode gerenciar o sistema</p>
                  </div>
                  <Switch checked={formData.isAdmin} onCheckedChange={checked => setFormData({ ...formData, isAdmin: checked })} />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createUser.isPending} className="w-full">Criar Membro</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
          ) : users?.map((user: any) => (
            <Card
              key={user.id}
              className="border-card-border overflow-hidden cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => setSelectedUser(user)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <Avatar>
                      <AvatarFallback className="bg-primary/20 text-primary font-bold text-sm">{getInitials(user.name)}</AvatarFallback>
                    </Avatar>
                    {user.isAdmin && (
                      <div className="absolute -bottom-1 -right-1 bg-yellow-500 rounded-full p-0.5 text-black">
                        <ShieldAlert className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.turma} • CPF: {formatCpfDisplay(user.cpf)}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-green-400 font-semibold">{user.paidCount} pagas</span>
                      {user.overdueCount > 0 && <span className="text-[10px] text-destructive font-semibold">{user.overdueCount} atrasadas</span>}
                      <span className="text-[10px] text-primary font-semibold">{user.points} pts</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost" size="icon"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={e => { e.stopPropagation(); handleDelete(user.id, user.name); }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
