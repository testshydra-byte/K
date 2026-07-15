import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AuthProvider } from '@/context/AuthContext';
import { Shell } from '@/components/layout/Shell';

// Pages
import Login from '@/pages/login';
import Signup from '@/pages/signup';
import Home from '@/pages/home';
import Contributions from '@/pages/contributions';
import Ranking from '@/pages/ranking';
import Profile from '@/pages/profile';
import Admin from '@/pages/admin';

const queryClient = new QueryClient();

function Router() {
  return (
    <Shell>
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route path="/" component={Home} />
        <Route path="/contributions" component={Contributions} />
        <Route path="/ranking" component={Ranking} />
        <Route path="/profile" component={Profile} />
        <Route path="/admin/:rest*" component={Admin} />
        <Route path="/admin" component={Admin} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;