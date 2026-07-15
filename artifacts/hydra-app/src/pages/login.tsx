import { motion } from "framer-motion";
import { useState } from "react";
import hydraLogo from "@assets/IMG_1075_1784139904311.png";
import { useLogin } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const loginMutation = useLogin();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(
      { data: { email, password } },
      {
        onSuccess: () => {
          window.location.href = "/"; // Force full reload to re-run getMe
        },
        onError: () => {
          toast({
            title: "Erro ao entrar",
            description: "Verifique suas credenciais e tente novamente.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-[80px] pointer-events-none" />
      
      <motion.div 
        className="w-full max-w-sm z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="flex flex-col items-center mb-12">
          <motion.div
            className="mb-6 w-28 h-28 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(11,95,255,0.5)] flex items-center justify-center bg-white"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, type: "spring" }}
          >
            {/* Crop out the screenshot chrome — logo occupies center of the white area */}
            <img
              src={hydraLogo}
              alt="Hydra"
              className="w-full"
              style={{
                objectFit: "cover",
                objectPosition: "50% 42%",
                height: "160%",
                marginTop: "-10%",
              }}
            />
          </motion.div>
          <h1 className="text-3xl font-extrabold tracking-tight">HYDRA</h1>
          <p className="text-muted-foreground mt-1 font-medium">Financial Tracker</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <Input
              type="email"
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-14 bg-card/60 backdrop-blur-sm border-card-border"
              data-testid="input-email"
            />
          </div>
          <div className="space-y-2">
            <Input
              type="password"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-14 bg-card/60 backdrop-blur-sm border-card-border"
              data-testid="input-password"
            />
          </div>
          <div className="flex justify-end pt-1">
            <button type="button" className="text-sm text-primary hover:text-primary/80 transition-colors font-medium">
              Esqueci minha senha
            </button>
          </div>
          <Button 
            type="submit" 
            className="w-full h-14 mt-4 text-lg font-bold"
            disabled={loginMutation.isPending}
            data-testid="button-submit-login"
          >
            {loginMutation.isPending ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
