import { motion } from "framer-motion";
import { useState } from "react";
import { useLogin } from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import hydraLogo from "@/assets/hydra-logo-nobg.png";

function formatCpfInput(value: string): string {
  const digits = value.replace(/\D/g, "").substring(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

export default function Login() {
  const [cpf, setCpf] = useState("");
  const [password, setPassword] = useState("");
  const loginMutation = useLogin();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCpf(formatCpfInput(e.target.value));
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(
      { data: { cpf: cpf.replace(/\D/g, ""), password } },
      {
        onSuccess: () => {
          window.location.href = "/";
        },
        onError: () => {
          toast({
            title: "Erro ao entrar",
            description: "CPF ou senha inválidos. Tente novamente.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-[80px] pointer-events-none" />

      <motion.div
        className="w-full max-w-sm z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="flex flex-col items-center mb-10">
          <motion.div
            className="mb-2"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, type: "spring" }}
          >
            <img
              src={hydraLogo}
              alt="Hydra"
              className="w-40 h-40 object-contain drop-shadow-[0_0_30px_rgba(11,95,255,0.6)]"
            />
          </motion.div>
          <h1 className="text-3xl font-extrabold tracking-tight">HYDRA</h1>
          <p className="text-muted-foreground mt-1 font-medium">Financial Tracker</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            type="text"
            inputMode="numeric"
            placeholder="CPF (000.000.000-00)"
            value={cpf}
            onChange={handleCpfChange}
            required
            className="h-14 bg-card/60 backdrop-blur-sm border-card-border text-base"
          />
          <Input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="h-14 bg-card/60 backdrop-blur-sm border-card-border text-base"
          />
          <Button
            type="submit"
            className="w-full h-14 mt-4 text-lg font-bold"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Entrando..." : "Entrar"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-muted-foreground text-sm">
            Não tem conta?{" "}
            <Link href="/signup" className="text-primary font-semibold hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
