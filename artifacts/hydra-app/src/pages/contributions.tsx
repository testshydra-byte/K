import { motion, AnimatePresence } from "framer-motion";
import { useGetInstallments, useUpdateInstallment } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { QrCode, FileText, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Contributions() {
  const { data: installments, isLoading } = useGetInstallments({
    query: {
      queryKey: ["/api/installments"],
    }
  });

  const updateInstallment = useUpdateInstallment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSimulatePayment = (id: number) => {
    updateInstallment.mutate({
      id,
      data: { status: 'paid', paidAt: new Date().toISOString() }
    }, {
      onSuccess: () => {
        toast({
          title: "Pagamento confirmado!",
          description: "Sua contribuição fortalece a Hydra.",
          className: "bg-green-500 text-white border-green-600",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/installments"] });
        queryClient.invalidateQueries({ queryKey: ["/api/installments/summary"] });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      }
    });
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'paid':
        return { color: 'success', label: 'Paga', icon: CheckCircle2 };
      case 'pending':
        return { color: 'default', label: 'Pendente', icon: Clock };
      case 'overdue':
        return { color: 'destructive', label: 'Atrasada', icon: AlertCircle };
      default:
        return { color: 'outline', label: status, icon: Clock };
    }
  };

  return (
    <div className="flex-1 p-6 pb-24 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 mt-4"
      >
        <h1 className="text-3xl font-extrabold tracking-tight">Contribuições</h1>
        <p className="text-muted-foreground mt-1">Acompanhe seu histórico de apoio.</p>
      </motion.div>

      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))
        ) : (
          <AnimatePresence>
            {installments?.sort((a, b) => a.number - b.number).map((inst, index) => {
              const config = getStatusConfig(inst.status);
              const StatusIcon = config.icon;
              
              return (
                <motion.div
                  key={inst.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  layout
                >
                  <Card className={`border-${config.color === 'success' ? 'green-500' : config.color === 'destructive' ? 'destructive' : 'card-border'}/20 overflow-hidden`}>
                    <CardContent className="p-0">
                      <div className="p-5 flex items-start justify-between border-b border-card-border/50">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-bold text-lg">Parcela {inst.number}</span>
                            <Badge variant={config.color as any} className="flex items-center gap-1">
                              <StatusIcon className="w-3 h-3" /> {config.label}
                            </Badge>
                          </div>
                          <p className="text-2xl font-bold text-white tracking-tight">{formatCurrency(inst.amount)}</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Vence em {formatDate(inst.dueDate)}
                          </p>
                          {inst.paidAt && (
                            <p className="text-xs text-green-400 mt-1">
                              Paga em {formatDate(inst.paidAt)}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {(inst.status === 'pending' || inst.status === 'overdue') && (
                        <div className="bg-black/20 p-4 flex gap-3">
                          <Button 
                            className="flex-1 gap-2" 
                            onClick={() => handleSimulatePayment(inst.id)}
                            disabled={updateInstallment.isPending}
                          >
                            <QrCode className="w-4 h-4" /> PIX
                          </Button>
                          <Button 
                            variant="outline" 
                            className="flex-1 gap-2 border-primary/30"
                            onClick={() => handleSimulatePayment(inst.id)}
                            disabled={updateInstallment.isPending}
                          >
                            <FileText className="w-4 h-4" /> Boleto
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}