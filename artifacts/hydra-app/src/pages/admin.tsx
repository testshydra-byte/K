import { useAuth } from "@/context/AuthContext";
import { Redirect } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, LayoutDashboard, ListChecks, Settings, ShieldAlert } from "lucide-react";
import { AdminUsers } from "./admin/AdminUsers";
import { AdminContributions } from "./admin/AdminContributions";
import { AdminConfig } from "./admin/AdminConfig";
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

  if (isLoading) return null;
  if (!isAdmin) return <Redirect to="/" />;

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] bg-background pb-safe">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl border-b border-card-border px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-1">
          <img src={hydraLogo} alt="Hydra" className="w-8 h-8 object-contain" />
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Painel Hydra</h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" /> {user?.name}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        {/* Stats row always visible at top */}
        <StatsBar />

        {/* Tabs: Membros first (default), then Caixa and Ajustes */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="w-full bg-card/50 border border-card-border h-12 mb-5">
            <TabsTrigger value="users" className="flex-1 gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Users className="w-3.5 h-3.5" /> Membros
            </TabsTrigger>
            <TabsTrigger value="contributions" className="flex-1 gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <ListChecks className="w-3.5 h-3.5" /> Parcelas
            </TabsTrigger>
            <TabsTrigger value="config" className="flex-1 gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Settings className="w-3.5 h-3.5" /> Ajustes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="m-0 focus-visible:outline-none">
            <AdminUsers />
          </TabsContent>
          <TabsContent value="contributions" className="m-0 focus-visible:outline-none">
            <AdminContributions />
          </TabsContent>
          <TabsContent value="config" className="m-0 focus-visible:outline-none">
            <AdminConfig />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
