import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { useUserStore, type User } from "@/stores/userStore";
import { api, ApiRequestError } from "@/lib/api";
import { useLiveUpdates } from "@/lib/socket";
import Index from "./pages/Index";

// The landing page ships in the main bundle; every other page loads when first opened
const Signup = lazy(() => import("./pages/Signup"));
const Login = lazy(() => import("./pages/Login"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Timeline = lazy(() => import("./pages/Timeline"));
const Ghost = lazy(() => import("./pages/Ghost"));
const Paradoxes = lazy(() => import("./pages/Paradoxes"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function AppContent() {
  const { token, setUser } = useUserStore();
  // Set during render, not in an effect: pages' queries start in their own effects,
  // which run before this component's, and must already carry the token.
  api.setToken(token);
  useLiveUpdates(token);

  useEffect(() => {
    if (!token) return;
    api
      .get<User>("/user/profile")
      .then((user) => setUser(user))
      .catch((error) => {
        // Only a rejected token logs you out; a server that's down or slow doesn't
        if (error instanceof ApiRequestError && error.status === 401) {
          useUserStore.getState().logout();
        }
      });
  }, [token, setUser]);

  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <p role="status" className="min-h-screen bg-stock px-8 py-16 font-serif text-xl text-graphite">
            Loading…
          </p>
        }
      >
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
      </Suspense>
    </BrowserRouter>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <Toaster />
    <AppContent />
  </QueryClientProvider>
);

export default App;
