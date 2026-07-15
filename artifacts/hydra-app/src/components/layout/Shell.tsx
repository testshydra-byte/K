import React from "react";
import { useAuth } from "@/context/AuthContext";
import { BottomNav } from "./BottomNav";
import { useLocation } from "wouter";

export function Shell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isAdmin } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const isLoginPage = location === "/login";
  const isAdminPage = location.startsWith("/admin");
  const showBottomNav = isAuthenticated && !isLoginPage && !isAdminPage && !isAdmin;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col pb-safe">
      <main className="flex-1 flex flex-col">
        {children}
      </main>
      {showBottomNav && <BottomNav />}
    </div>
  );
}
