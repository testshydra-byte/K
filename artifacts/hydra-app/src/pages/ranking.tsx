import { motion } from "framer-motion";
import { useGetRanking } from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Trophy, Medal, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Ranking() {
  const { data: ranking, isLoading } = useGetRanking({
    query: {
      queryKey: ["/api/ranking"],
    }
  });

  const top3 = ranking?.slice(0, 3) || [];
  const rest = ranking?.slice(3) || [];

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const renderPodiumItem = (user: any, position: number) => {
    if (!user) return null;
    
    const isFirst = position === 1;
    const isSecond = position === 2;
    const isThird = position === 3;
    
    const heightClass = isFirst ? "h-40" : isSecond ? "h-32" : "h-28";
    const bgClass = isFirst ? "bg-gradient-to-t from-yellow-500/20 to-yellow-500/5 border-yellow-500/30" : 
                    isSecond ? "bg-gradient-to-t from-slate-300/20 to-slate-300/5 border-slate-300/30" : 
                    "bg-gradient-to-t from-amber-700/20 to-amber-700/5 border-amber-700/30";
    
    const colorClass = isFirst ? "text-yellow-500" : isSecond ? "text-slate-300" : "text-amber-700";

    return (
      <div className="flex flex-col items-center justify-end flex-1 px-1">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: isFirst ? 0.2 : isSecond ? 0.3 : 0.4 }}
          className="flex flex-col items-center mb-4 relative z-10"
        >
          {isFirst && <Crown className="w-8 h-8 text-yellow-500 mb-2 drop-shadow-[0_0_10px_rgba(234,179,8,0.8)]" />}
          <div className="relative">
            <Avatar className={cn("border-2 shadow-lg", isFirst ? "w-20 h-20 border-yellow-500" : "w-16 h-16 border-card-border")}>
              <AvatarImage src={user.avatarUrl || undefined} />
              <AvatarFallback className="text-lg bg-card text-foreground">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className={cn(
              "absolute -bottom-3 -right-2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border-2 border-background",
              isFirst ? "bg-yellow-500 text-black" : isSecond ? "bg-slate-300 text-black" : "bg-amber-700 text-white"
            )}>
              {position}
            </div>
          </div>
          <p className="font-bold text-sm mt-4 text-center truncate w-24">{user.name.split(' ')[0]}</p>
          <p className="text-xs text-muted-foreground font-medium">{user.points} pts</p>
        </motion.div>
        
        <motion.div 
          initial={{ height: 0 }}
          animate={{ height: "100%" }}
          transition={{ duration: 0.6, delay: 0.1, type: "spring" }}
          className={cn("w-full rounded-t-xl border-t border-x relative overflow-hidden", heightClass, bgClass)}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
        </motion.div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden relative">
      {/* Background decoration */}
      <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none" />
      
      <div className="p-6 pb-4 pt-10 z-10 shrink-0 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center justify-center gap-2">
          <Trophy className="w-8 h-8 text-yellow-500" /> Ranking
        </h1>
        <p className="text-muted-foreground mt-2 font-medium">Os maiores guerreiros da Hydra.</p>
      </div>

      {isLoading ? (
        <div className="flex-1 p-6 space-y-4">
          <div className="flex justify-center items-end h-64 gap-4 mb-8">
            <Skeleton className="w-1/3 h-40 rounded-t-xl" />
            <Skeleton className="w-1/3 h-56 rounded-t-xl" />
            <Skeleton className="w-1/3 h-32 rounded-t-xl" />
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {top3.length > 0 && (
            <div className="flex items-end justify-center h-72 px-4 shrink-0 z-10 mt-4 mb-6">
              {renderPodiumItem(top3[1], 2)}
              {renderPodiumItem(top3[0], 1)}
              {renderPodiumItem(top3[2], 3)}
            </div>
          )}

          <div className="flex-1 bg-card/40 rounded-t-3xl border-t border-x border-card-border overflow-y-auto p-4 pb-24 z-10 backdrop-blur-xl">
            <div className="w-12 h-1.5 bg-card-border rounded-full mx-auto mb-6" />
            <div className="space-y-3">
              {rest.map((user, index) => (
                <motion.div
                  key={user.userId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <Card className="bg-black/20 border-transparent hover:bg-black/30 transition-colors">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <span className="font-bold text-muted-foreground w-6 text-center">{user.position}</span>
                        <Avatar className="w-12 h-12 border border-card-border">
                          <AvatarImage src={user.avatarUrl || undefined} />
                          <AvatarFallback className="bg-secondary">{getInitials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-bold">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.turma || 'Sem turma'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-primary">{user.points}</p>
                        <p className="text-xs text-muted-foreground">pts</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
              
              {rest.length === 0 && top3.length === 0 && (
                <div className="text-center p-8 text-muted-foreground">
                  Nenhum usuário no ranking ainda.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}