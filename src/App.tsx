import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { useUserStore, type User } from "@/stores/userStore";
import { api } from "@/lib/api";
import { useLiveUpdates } from "@/lib/socket";
import Index from "./pages/Index";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import Timeline from "./pages/Timeline";
import Ghost from "./pages/Ghost";
import Paradoxes from "./pages/Paradoxes";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function AppContent() {
  const { token, setUser } = useUserStore();
  useLiveUpdates(token);

  useEffect(() => {
    if (token) {
      api.setToken(token);
      // Optionally fetch user profile
      api.get<User>('/user/profile')
        .then((user) => setUser(user))
        .catch(() => {
          // Token might be invalid, clear it
          useUserStore.getState().logout();
        });
    }
  }, [token, setUser]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/ghost" element={<Ghost />} />
        <Route path="/paradoxes" element={<Paradoxes />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AppContent />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
