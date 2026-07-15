import { motion } from "framer-motion";
import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import hydraLogo from "@/assets/hydra-logo-nobg.png";
import { BASE_URL } from "@/lib/api";

function formatCpfInput(value: string): string {
  const digits = value.replace(/\D/g, "").substring(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

export default function Signup() {
  const [form, setForm] = useState({ name: "", cpf: "", turma: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const set = (field: string, value: string) => setForm(f => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast({ title: "Senhas não coincidem", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}auth/signup`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          cpf: form.cpf.replace(/\D/g, ""),
          turma: form.turma,
          password: form.password,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Erro ao criar conta");
      }
      toast({ title: "Conta criada com sucesso! Bem-vindo à Hydra." });
      window.location.href = "/";
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        className="w-full max-w-sm z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="flex flex-col items-center mb-8">
          <img
            src={hydraLogo}
            alt="Hydra"
            className="w-24 h-24 object-contain drop-shadow-[0_0_20px_rgba(11,95,255,0.5)] mb-3"
          />
          <h1 className="text-2xl font-extrabold tracking-tight">Criar Conta</h1>
          <p className="text-muted-foreground mt-1 text-sm">Junte-se à equipe Hydra</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            placeholder="Nome completo"
            value={form.name}
            onChange={e => set("name", e.target.value)}
            required
            className="h-13 bg-card/60 backdrop-blur-sm border-card-border"
          />
          <Input
            type="text"
            inputMode="numeric"
            placeholder="CPF (000.000.000-00)"
            value={form.cpf}
            onChange={e => set("cpf", formatCpfInput(e.target.value))}
            required
            className="h-13 bg-card/60 backdrop-blur-sm border-card-border"
          />
          <Input
            placeholder="Turma (ex: T1, T2)"
            value={form.turma}
            onChange={e => set("turma", e.target.value)}
            className="h-13 bg-card/60 backdrop-blur-sm border-card-border"
          />
          <Input
            type="password"
            placeholder="Senha"
            value={form.password}
            onChange={e => set("password", e.target.value)}
            required
            className="h-13 bg-card/60 backdrop-blur-sm border-card-border"
          />
          <Input
            type="password"
            placeholder="Confirmar senha"
            value={form.confirm}
            onChange={e => set("confirm", e.target.value)}
            required
            className="h-13 bg-card/60 backdrop-blur-sm border-card-border"
          />
          <Button
            type="submit"
            className="w-full h-14 mt-2 text-lg font-bold"
            disabled={loading}
          >
            {loading ? "Criando conta..." : "Criar Conta"}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <p className="text-muted-foreground text-sm">
            Já tem conta?{" "}
            <Link href="/login" className="text-primary font-semibold hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
