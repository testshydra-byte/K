import * as React from "react"
import { useListAllInstallments, useUpdateInstallment } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

export function AdminContributions() {
  const { data: installments, isLoading } = useListAllInstallments({
    query: { queryKey: ["/api/installments/all"] }
  });
  
  const updateInstallment = useUpdateInstallment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleUpdateStatus = (id: number, status: 'paid' | 'pending' | 'overdue') => {
    updateInstallment.mutate({
      id,
      data: { status, paidAt: status === 'paid' ? new Date().toISOString() : null }
    }, {
      onSuccess: () => {
        toast({ title: "Status atualizado com sucesso" });
        queryClient.invalidateQueries({ queryKey: ["/api/installments/all"] });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      }
    });
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'paid': return { color: 'success', label: 'Paga', icon: CheckCircle2 };
      case 'pending': return { color: 'default', label: 'Pendente', icon: Clock };
      case 'overdue': return { color: 'destructive', label: 'Atrasada', icon: AlertCircle };
      default: return { color: 'outline', label: status, icon: Clock };
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)
        ) : installments?.map(inst => {
          const config = getStatusConfig(inst.status);
          const StatusIcon = config.icon;
          
          return (
            <Card key={inst.id} className={`border-${config.color === 'success' ? 'green-500' : config.color === 'destructive' ? 'destructive' : 'card-border'}/20`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-bold text-sm">{inst.userName}</p>
                    <p className="text-xs text-muted-foreground">Parcela {inst.number} • {formatCurrency(inst.amount)}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Vence: {formatDate(inst.dueDate)}</p>
                  </div>
                  <Badge variant={config.color as any} className="flex items-center gap-1">
                    <StatusIcon className="w-3 h-3" /> {config.label}
                  </Badge>
                </div>
                
                <div className="flex gap-2 pt-2 border-t border-card-border/50">
                  {inst.status !== 'paid' && (
                    <Button 
                      size="sm" 
                      className="flex-1 bg-green-500/20 text-green-500 hover:bg-green-500/30"
                      onClick={() => handleUpdateStatus(inst.id, 'paid')}
                      disabled={updateInstallment.isPending}
                    >
                      Marcar Paga
                    </Button>
                  )}
                  {inst.status === 'pending' && (
                    <Button 
                      size="sm" 
                      variant="destructive"
                      className="flex-1 bg-destructive/20 text-destructive hover:bg-destructive/30"
                      onClick={() => handleUpdateStatus(inst.id, 'overdue')}
                      disabled={updateInstallment.isPending}
                    >
                      Marcar Atraso
                    </Button>
                  )}
                  {inst.status !== 'pending' && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="flex-1 border-primary/20 text-primary hover:bg-primary/10"
                      onClick={() => handleUpdateStatus(inst.id, 'pending')}
                      disabled={updateInstallment.isPending}
                    >
                      Voltar Pendente
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}