import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { useSyncUser } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import InvestPage from "@/pages/invest";
import TransactionsPage from "@/pages/transactions";
import DepositPage from "@/pages/deposit";
import WithdrawPage from "@/pages/withdraw";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminTransactions from "@/pages/admin/transactions";
import AdminPlans from "@/pages/admin/plans";
import RecoverPage from "@/pages/recover";
import ProfilePage from "@/pages/profile";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#f59e0b",
    colorForeground: "#f9fafb",
    colorMutedForeground: "#9ca3af",
    colorDanger: "#ef4444",
    colorBackground: "#0a0f1e",
    colorInput: "#1a2235",
    colorInputForeground: "#f9fafb",
    colorNeutral: "#374151",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#111827] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#1f2937]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-white font-bold text-2xl",
    headerSubtitle: "text-[#9ca3af]",
    socialButtonsBlockButtonText: "text-white",
    formFieldLabel: "text-[#d1d5db] font-medium",
    footerActionLink: "text-[#f59e0b] hover:text-[#fbbf24] font-semibold",
    footerActionText: "text-[#9ca3af]",
    dividerText: "text-[#6b7280]",
    identityPreviewEditButton: "text-[#f59e0b]",
    formFieldSuccessText: "text-[#22c55e]",
    alertText: "text-white",
    logoBox: "mb-2",
    logoImage: "w-16 h-16 object-contain",
    socialButtonsBlockButton: "border-[#1f2937] bg-[#1a2235] hover:bg-[#1f2d45] text-white",
    formButtonPrimary: "gold-gradient text-[#0a0f1e] font-semibold hover:opacity-90 transition-opacity",
    formFieldInput: "bg-[#1a2235] border-[#1f2937] text-white focus:border-[#f59e0b] focus:ring-[#f59e0b]",
    footerAction: "bg-transparent",
    dividerLine: "bg-[#1f2937]",
    alert: "bg-[#1a2235] border-[#1f2937]",
    otpCodeFieldInput: "bg-[#1a2235] border-[#1f2937] text-white",
    formFieldRow: "",
    main: "",
  },
};

function UserSyncer() {
  const { isSignedIn } = useUser();
  const syncUser = useSyncUser();
  const synced = useRef(false);

  useEffect(() => {
    if (isSignedIn && !synced.current && !syncUser.isPending) {
      synced.current = true;
      syncUser.mutate();
    }
    if (!isSignedIn) {
      synced.current = false;
    }
  }, [isSignedIn]);

  return null;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsub = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsub;
  }, [addListener, qc]);

  return null;
}

function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{
      background: "linear-gradient(180deg, #1a2a1a 0%, #0d1117 40%, #0a0f1e 100%)"
    }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-block bg-white rounded-xl p-3 mb-4">
            <img src={`${basePath}/logo.svg`} alt="Crypto Mining" className="w-16 h-16" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Crypto Mining</h1>
          <p className="text-gray-400 text-sm max-w-xs mx-auto">Professional crypto mining powered by industrial-grade hardware. Grow your wealth the smart way.</p>
          <div className="flex justify-center gap-8 mt-5">
            <div className="text-center">
              <p className="text-white font-bold text-lg">5,000+</p>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Members</p>
            </div>
            <div className="text-center">
              <p className="text-white font-bold text-lg">$2M+</p>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Invested</p>
            </div>
            <div className="text-center">
              <p className="text-white font-bold text-lg">35%</p>
              <p className="text-gray-400 text-xs uppercase tracking-wide">Max Return</p>
            </div>
          </div>
        </div>
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
        <div className="text-center mt-4">
          <button onClick={() => window.location.href = `${basePath}/recover`}
            className="text-[#9ca3af] text-sm hover:text-[#f59e0b] transition-colors">
            Forgot password? Recover account →
          </button>
        </div>
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{
      background: "linear-gradient(180deg, #1a2a1a 0%, #0d1117 40%, #0a0f1e 100%)"
    }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-block bg-white rounded-xl p-3 mb-3">
            <img src={`${basePath}/logo.svg`} alt="Crypto Mining" className="w-12 h-12" />
          </div>
          <h1 className="text-2xl font-bold text-white">Join Crypto Mining</h1>
          <p className="text-gray-400 text-sm mt-1">Start earning with professional mining plans</p>
        </div>
        <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      </div>
    </div>
  );
}

function LandingPage() {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "linear-gradient(180deg, #1a2a1a 0%, #0d1117 30%, #0a0f1e 100%)" }}>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center py-16">
        <div className="bg-white rounded-2xl p-4 mb-6 shadow-2xl">
          <img src={`${basePath}/logo.svg`} alt="Crypto Mining" className="w-20 h-20" />
        </div>
        <h1 className="text-5xl font-extrabold text-white mb-4 leading-tight">Crypto Mining</h1>
        <p className="text-gray-300 text-lg max-w-md mb-8">Professional crypto mining powered by industrial-grade hardware. Grow your wealth the smart way.</p>
        <div className="flex gap-10 mb-10">
          <div><p className="text-3xl font-bold text-white">5,000+</p><p className="text-gray-400 text-xs uppercase tracking-widest mt-1">Members</p></div>
          <div><p className="text-3xl font-bold text-white">$2M+</p><p className="text-gray-400 text-xs uppercase tracking-widest mt-1">Invested</p></div>
          <div><p className="text-3xl font-bold text-white">35%</p><p className="text-gray-400 text-xs uppercase tracking-widest mt-1">Max Return</p></div>
        </div>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button data-testid="btn-signin" onClick={() => setLocation("/sign-in")} className="gold-gradient text-[#0a0f1e] font-bold py-4 rounded-2xl text-lg shadow-lg hover:opacity-90 transition-opacity">
            Sign In
          </button>
          <button data-testid="btn-signup" onClick={() => setLocation("/sign-up")} className="bg-[#1a2235] border border-[#2d3748] text-white font-semibold py-4 rounded-2xl text-lg hover:bg-[#1f2d45] transition-colors">
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
      <Show when="signed-out"><LandingPage /></Show>
    </>
  );
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <>
      <Show when="signed-in"><Component /></Show>
      <Show when="signed-out"><Redirect to="/" /></Show>
    </>
  );
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/dashboard"><ProtectedRoute component={Dashboard} /></Route>
      <Route path="/invest"><ProtectedRoute component={InvestPage} /></Route>
      <Route path="/transactions"><ProtectedRoute component={TransactionsPage} /></Route>
      <Route path="/deposit"><ProtectedRoute component={DepositPage} /></Route>
      <Route path="/withdraw"><ProtectedRoute component={WithdrawPage} /></Route>
      <Route path="/admin"><ProtectedRoute component={AdminDashboard} /></Route>
      <Route path="/admin/users"><ProtectedRoute component={AdminUsers} /></Route>
      <Route path="/admin/transactions"><ProtectedRoute component={AdminTransactions} /></Route>
      <Route path="/admin/plans"><ProtectedRoute component={AdminPlans} /></Route>
      <Route path="/profile"><ProtectedRoute component={ProfilePage} /></Route>
      <Route path="/recover" component={RecoverPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey!}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Welcome Back", subtitle: "Sign in to access your investment dashboard" } },
        signUp: { start: { title: "Create Account", subtitle: "Join thousands of crypto mining investors" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <UserSyncer />
        <AppRouter />
        <Toaster />
        <SonnerToaster theme="dark" position="top-center" richColors closeButton />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
