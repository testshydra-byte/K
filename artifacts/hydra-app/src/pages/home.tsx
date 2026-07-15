import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useGetInstallmentSummary, useGetInstallments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Link } from "wouter";
import { ArrowRight, Wallet, ShieldAlert } from "lucide-react";

export default function Home() {
  const { user } = useAuth();
  
  const { data: summary, isLoading: isLoadingSummary } = useGetInstallmentSummary({
    query: {
      queryKey: ["/api/installments/summary"],
    }
  });

  const { data: installments, isLoading: isLoadingInstallments } = useGetInstallments({
    query: {
      queryKey: ["/api/installments"],
    }
  });

  const pendingInstallments = installments?.filter(i => i.status === 'pending' || i.status === 'overdue') || [];
  const nextInstallment = pendingInstallments.length > 0 ? pendingInstallments.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0] : null;

  return (
    <div className="flex-1 p-6 pb-24 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 mt-4"
      >
        <h1 className="text-3xl font-extrabold tracking-tight">Salve, {user?.name.split(' ')[0]}!</h1>
        <p className="text-muted-foreground mt-1 text-lg">Sua contribuição fortalece a Hydra.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card className="mb-6 border-primary/20 bg-card/60 overflow-visible relative">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-[40px] pointer-events-none" />
          
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Wallet className="w-5 h-5 text-primary" /> Meu Plano
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-full" />
              </div>
            ) : summary ? (
              <div className="space-y-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Valor Mensal</p>
                  <p className="text-4xl font-bold text-white tracking-tight">{formatCurrency(summary.monthlyAmount)}</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Progresso ({summary.paidCount}/{summary.totalInstallments})</span>
                    <span className="text-primary">{Math.round(summary.progressPercent)}%</span>
                  </div>
                  <Progress value={summary.progressPercent} />
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">Não foi possível carregar os dados.</p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <h2 className="text-xl font-bold mb-4">Próximo Vencimento</h2>
        
        {isLoadingInstallments ? (
          <Skeleton className="h-24 w-full rounded-2xl" />
        ) : nextInstallment ? (
          <Card className={`border-${nextInstallment.status === 'overdue' ? 'destructive' : 'card-border'}/50`}>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  Parcela {nextInstallment.number}
                </p>
                <p className="text-xl font-bold">{formatCurrency(nextInstallment.amount)}</p>
                {nextInstallment.status === 'overdue' && (
                  <p className="text-xs text-destructive flex items-center gap-1 mt-1 font-medium">
                    <ShieldAlert className="w-3 h-3" /> Atrasada
                  </p>
                )}
              </div>
              
              <Link href="/contributions" className="h-10 px-4 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-medium shadow-[0_0_15px_rgba(11,95,255,0.3)] hover:shadow-[0_0_20px_rgba(11,95,255,0.5)] transition-all">
                Pagar <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </CardContent>
          </Card>
        ) : installments && installments.length > 0 ? (
          <Card className="border-green-500/20 bg-green-500/5">
            <CardContent className="p-5 text-center">
              <p className="text-green-500 font-medium">Você está em dia com a Hydra!</p>
            </CardContent>
          </Card>
        ) : (
           <Card className="border-card-border">
            <CardContent className="p-5 text-center">
              <p className="text-muted-foreground">Nenhuma parcela encontrada.</p>
            </CardContent>
          </Card>
        )}
      </motion.div>
    </div>
  );
}