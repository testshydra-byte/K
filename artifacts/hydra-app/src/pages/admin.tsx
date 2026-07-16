import { useAuth } from "@/context/AuthContext";
import { Redirect } from "wouter";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { ShieldAlert, LogOut } from "lucide-react";
import { useLogout } from "@workspace/api-client-react";
import { AdminUsers } from "./admin/AdminUsers";
import hydraLogo from "@/assets/hydra-logo-nobg.png";

function StatsBar() {
  const { data: stats, isLoading } = useGetDashboardStats({
    query: { queryKey: ["/api/admin/stats"] }
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-4 gap-2 mb-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-2 mb-4">
      <Card className="bg-primary/10 border-primary/20">
        <CardContent className="p-3 text-center">
          <p className="text-base font-extrabold text-primary">{formatCurrency(stats?.totalCollected ?? 0)}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Caixa total</p>
        </CardContent>
      </Card>
      <Card className="bg-green-500/10 border-green-500/20">
        <CardContent className="p-3 text-center">
          <p className="text-base font-extrabold text-green-400">{formatCurrency(stats?.paidThisMonth ?? 0)}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Mês atual</p>
        </CardContent>
      </Card>
      <Card className="bg-card border-card-border">
        <CardContent className="p-3 text-center">
          <p className="text-base font-extrabold">{stats?.totalUsers ?? 0}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Membros</p>
        </CardContent>
      </Card>
      <Card className="bg-destructive/10 border-destructive/20">
        <CardContent className="p-3 text-center">
          <p className="text-base font-extrabold text-destructive">{stats?.defaultersCount ?? 0}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Inadimp.</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Admin() {
  const { isAdmin, isLoading, user } = useAuth();
  const logoutMutation = useLogout();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => { window.location.href = "/login"; }
    });
  };

  if (isLoading) return null;
  if (!isAdmin) return <Redirect to="/" />;

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] bg-background pb-safe">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl border-b border-card-border px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-1">
          <img src={hydraLogo} alt="Hydra" className="w-8 h-8 object-contain" />
          <div className="flex-1">
            <h1 className="text-lg font-extrabold leading-tight">Painel Hydra</h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" /> {user?.name}
            </p>
          </div>
          <button
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        {/* Stats row always visible at top */}
        <StatsBar />

        <AdminUsers />
      </div>
    </div>
  );
}
