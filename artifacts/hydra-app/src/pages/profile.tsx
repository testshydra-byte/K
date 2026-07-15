import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useLogout } from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LogOut, Edit2, Key, ShieldAlert, GraduationCap, CreditCard, Medal, Coins } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Link } from "wouter";

export default function Profile() {
  const { user } = useAuth();
  const logoutMutation = useLogout();

  if (!user) return null;

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        window.location.href = "/login";
      }
    });
  };

  return (
    <div className="flex-1 p-6 pb-24 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 mt-4 text-center"
      >
        <div className="relative inline-block mb-4">
          <Avatar className="w-28 h-28 border-4 border-card bg-background shadow-xl">
            <AvatarImage src={user.avatarUrl || undefined} />
            <AvatarFallback className="text-3xl bg-primary text-white font-bold">{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          {user.isAdmin && (
             <div className="absolute bottom-0 right-0 bg-yellow-500 text-black p-1.5 rounded-full border-2 border-background shadow-lg" title="Administrador">
               <ShieldAlert className="w-4 h-4" />
             </div>
          )}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">{user.name}</h1>
        <p className="text-muted-foreground flex items-center justify-center gap-1 mt-1">
          <GraduationCap className="w-4 h-4" /> {user.turma || "Sem Turma"}
        </p>
      </motion.div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="bg-card/40 border-primary/20">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Medal className="w-6 h-6 text-primary mb-2" />
              <p className="text-2xl font-bold">{user.points}</p>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Pontos</p>
            </CardContent>
          </Card>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card className="bg-card/40 border-green-500/20">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Coins className="w-6 h-6 text-green-500 mb-2" />
              <p className="text-2xl font-bold">{formatCurrency(user.totalContributed)}</p>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Pago</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="space-y-4"
      >
        <Card>
          <CardContent className="p-0 divide-y divide-card-border/50">
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">CPF</p>
                  <p className="text-xs text-muted-foreground font-mono">
                    {(user as any).cpf?.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") ?? "—"}
                  </p>
                </div>
              </div>
            </div>
            
            <button className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors text-left">
              <div className="flex items-center gap-3">
                <Edit2 className="w-5 h-5 text-muted-foreground" />
                <p className="text-sm font-medium">Editar Perfil</p>
              </div>
            </button>
            
            <button className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors text-left">
              <div className="flex items-center gap-3">
                <Key className="w-5 h-5 text-muted-foreground" />
                <p className="text-sm font-medium">Mudar Senha</p>
              </div>
            </button>
          </CardContent>
        </Card>

        {user.isAdmin && (
          <Link href="/admin">
            <Button variant="outline" className="w-full justify-start gap-2 h-14 border-primary/30 text-primary mt-4 mb-2">
              <ShieldAlert className="w-5 h-5" /> Painel de Administração
            </Button>
          </Link>
        )}

        <Button 
          variant="destructive" 
          className="w-full justify-start gap-2 h-14 bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20"
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
        >
          <LogOut className="w-5 h-5" /> Sair da conta
        </Button>
      </motion.div>
    </div>
  );
}