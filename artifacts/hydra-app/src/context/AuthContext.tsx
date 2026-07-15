import React, { createContext, useContext, useEffect } from 'react';
import { useGetMe, UserProfile } from '@workspace/api-client-react';
import { useLocation } from 'wouter';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  isAdmin: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetMe({
    query: {
      retry: false,
      refetchOnWindowFocus: false,
    }
  });

  useEffect(() => {
    if (!isLoading) {
      const publicRoutes = ['/login', '/signup'];
      if (isError || !user) {
        if (!publicRoutes.includes(location)) {
          setLocation('/login');
        }
      } else {
        // Admins live in /admin — never show them the regular app
        if (user.isAdmin) {
          if (!location.startsWith('/admin')) {
            setLocation('/admin');
          }
        } else {
          if (publicRoutes.includes(location)) {
            setLocation('/');
          }
        }
      }
    }
  }, [isLoading, isError, user, location, setLocation]);

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        isAuthenticated: !!user,
        isAdmin: !!user?.isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
