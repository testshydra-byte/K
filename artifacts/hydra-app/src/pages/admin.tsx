import { useAuth } from "@/context/AuthContext";
import { Redirect, useLocation } from "wouter";
import { ChevronLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

// Import actual components instead of stubs
import { AdminUsers } from "./admin/AdminUsers";
import { AdminContributions } from "./admin/AdminContributions";
import { AdminConfig } from "./admin/AdminConfig";

function AdminDashboard() {
  const { data: stats, isLoading } = useGetDashboardStats({
    query: { queryKey: ["/api/admin/stats"] }
  });

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-primary/10 border-primary/20">
              <CardContent className="p-4">
                <p className="text-xs text-primary font-bold uppercase tracking-wider mb-1">Arrecadado Mês</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.paidThisMonth)}</p>
                <p className="text-xs text-muted-foreground mt-1">de {formatCurrency(stats.totalExpected)}</p>
              </CardContent>
            </Card>
            
            <Card className="bg-destructive/10 border-destructive/20">
              <CardContent className="p-4">
                <p className="text-xs text-destructive font-bold uppercase tracking-wider mb-1">Inadimplentes</p>
                <p className="text-2xl font-bold text-destructive">{stats.defaultersCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Usuários com atraso</p>
              </CardContent>
            </Card>
            
            <Card className="bg-card border-card-border">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-1">Membros</p>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
              </CardContent>
            </Card>
            
            <Card className="bg-card border-card-border">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-1">Total Caixa</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalCollected)}</p>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function Admin() {
  const { isAdmin, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  if (isLoading) return null;
  if (!isAdmin) return <Redirect to="/" />;

  const currentTab = location === "/admin" ? "dashboard" : location.replace("/admin/", "");

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background pb-safe">
      <div className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-card-border p-4 flex items-center gap-3">
        <Link href="/profile">
          <button className="w-10 h-10 flex items-center justify-center rounded-full bg-card/50 border border-card-border text-foreground hover:bg-card transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </Link>
        <div>
          <h1 className="text-xl font-bold leading-tight">Admin</h1>
          <p className="text-xs text-muted-foreground">Visão Geral do Sistema</p>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <Tabs value={currentTab} onValueChange={(val) => setLocation(val === 'dashboard' ? '/admin' : `/admin/${val}`)} className="w-full">
          <TabsList className="w-full bg-card/50 border border-card-border h-14 mb-6">
            <TabsTrigger value="dashboard" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Visão
            </TabsTrigger>
            <TabsTrigger value="users" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Membros
            </TabsTrigger>
            <TabsTrigger value="contributions" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Caixa
            </TabsTrigger>
            <TabsTrigger value="config" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Ajustes
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="dashboard" className="m-0 focus-visible:outline-none">
            <AdminDashboard />
          </TabsContent>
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