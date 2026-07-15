import * as React from "react"
import { useGetConfig, useUpdateConfig } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings, Save } from "lucide-react";

export function AdminConfig() {
  const { data: config, isLoading } = useGetConfig({
    query: { queryKey: ["/api/config"] }
  });
  
  const updateConfig = useUpdateConfig();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [formData, setFormData] = React.useState({
    monthlyAmount: 0,
    totalInstallments: 0
  });

  React.useEffect(() => {
    if (config) {
      setFormData({
        monthlyAmount: config.monthlyAmount,
        totalInstallments: config.totalInstallments
      });
    }
  }, [config]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfig.mutate({ data: {
      monthlyAmount: Number(formData.monthlyAmount),
      totalInstallments: Number(formData.totalInstallments)
    }}, {
      onSuccess: () => {
        toast({ title: "Configurações atualizadas." });
        queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="border-card-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" /> Parâmetros Financeiros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Valor Mensal (R$)</label>
              <Input 
                type="number" 
                step="0.01"
                value={formData.monthlyAmount}
                onChange={e => setFormData({ ...formData, monthlyAmount: parseFloat(e.target.value) })}
                required 
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Total de Parcelas Anuais</label>
              <Input 
                type="number" 
                value={formData.totalInstallments}
                onChange={e => setFormData({ ...formData, totalInstallments: parseInt(e.target.value, 10) })}
                required 
              />
            </div>
            
            <Button type="submit" disabled={updateConfig.isPending} className="w-full gap-2 mt-4">
              <Save className="w-4 h-4" /> Salvar Configurações
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}