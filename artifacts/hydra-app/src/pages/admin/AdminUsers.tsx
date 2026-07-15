import * as React from "react"
import { useListUsers, useCreateUser, useDeleteUser, useUpdateUser } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Trash2, UserPlus, ShieldAlert, MoreVertical } from "lucide-react";

export function AdminUsers() {
  const { data: users, isLoading } = useListUsers({
    query: { queryKey: ["/api/users"] }
  });
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [formData, setFormData] = React.useState({
    name: "", email: "", password: "", turma: "", isAdmin: false
  });

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createUser.mutate({ data: formData }, {
      onSuccess: () => {
        toast({ title: "Usuário criado com sucesso!" });
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
        setIsCreateOpen(false);
        setFormData({ name: "", email: "", password: "", turma: "", isAdmin: false });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja remover este usuário?")) {
      deleteUser.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Usuário removido." });
          queryClient.invalidateQueries({ queryKey: ["/api/users"] });
          queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
        }
      });
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-end">
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><UserPlus className="w-4 h-4" /> Novo Membro</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Membro</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <Input 
                placeholder="Nome Completo" 
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required 
              />
              <Input 
                type="email"
                placeholder="E-mail" 
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                required 
              />
              <Input 
                placeholder="Turma (ex: T1, T2)" 
                value={formData.turma}
                onChange={e => setFormData({ ...formData, turma: e.target.value })}
                required 
              />
              <Input 
                type="password"
                placeholder="Senha temporária" 
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                required 
              />
              <div className="flex items-center justify-between p-3 rounded-lg border border-card-border">
                <div>
                  <p className="font-medium">Administrador</p>
                  <p className="text-xs text-muted-foreground">Pode gerenciar o sistema</p>
                </div>
                <Switch 
                  checked={formData.isAdmin}
                  onCheckedChange={checked => setFormData({ ...formData, isAdmin: checked })}
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createUser.isPending} className="w-full">
                  Criar Usuário
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
        ) : users?.map(user => (
          <Card key={user.id} className="border-card-border overflow-hidden">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar>
                    <AvatarImage src={user.avatarUrl || undefined} />
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                  {user.isAdmin && (
                    <div className="absolute -bottom-1 -right-1 bg-yellow-500 rounded-full p-0.5 text-black">
                      <ShieldAlert className="w-3 h-3" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-bold text-sm">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.turma} • {user.email}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDelete(user.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}