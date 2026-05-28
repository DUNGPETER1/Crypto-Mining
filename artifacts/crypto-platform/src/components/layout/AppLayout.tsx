import { useLocation, Link } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import {
  LayoutDashboard, TrendingUp, ArrowDownCircle, ArrowUpCircle,
  History, Shield, Users, CreditCard, Settings, LogOut,
  Wallet, Home, List, UserCircle,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useGetMe, useGetAdminStats } from "@workspace/api-client-react";
import LanguagePicker from "@/i18n/LanguagePicker";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data: dbUser } = useGetMe();

  const isAdmin = dbUser?.role === "admin";
  const { data: adminStats } = useGetAdminStats({ query: { enabled: isAdmin, queryKey: ["admin-stats-layout"] } });
  const pendingCount = isAdmin ? ((adminStats?.pendingDeposits ?? 0) + (adminStats?.pendingWithdrawals ?? 0)) : 0;

  const memberNav = [
    { href: "/dashboard",    label: t("nav_dashboard"), icon: LayoutDashboard },
    { href: "/invest",       label: t("nav_invest"),    icon: TrendingUp },
    { href: "/deposit",      label: t("nav_deposit"),   icon: ArrowDownCircle },
    { href: "/withdraw",     label: t("nav_withdraw"),  icon: ArrowUpCircle },
    { href: "/transactions", label: t("nav_history"),   icon: History },
    { href: "/profile",      label: t("nav_profile"),   icon: UserCircle },
  ];

  const adminNav = [
    { href: "/admin",              label: t("nav_admin"),       icon: Shield },
    { href: "/admin/users",        label: t("nav_admin_users"), icon: Users },
    { href: "/admin/transactions", label: t("nav_admin_txs"),   icon: CreditCard },
    { href: "/admin/plans",        label: t("nav_admin_plans"), icon: Settings },
  ];

  const bottomNavMember = [
    { href: "/dashboard",    label: t("nav_dashboard"), icon: Home },
    { href: "/invest",       label: t("nav_invest"),    icon: TrendingUp },
    { href: "/deposit",      label: t("nav_deposit"),   icon: ArrowDownCircle },
    { href: "/transactions", label: t("nav_history"),   icon: List },
    { href: "/withdraw",     label: t("nav_withdraw"),  icon: Wallet },
  ];

  const bottomNavAdmin = [
    { href: "/dashboard",    label: t("nav_dashboard"), icon: Home },
    { href: "/invest",       label: t("nav_invest"),    icon: TrendingUp },
    { href: "/admin",        label: "Admin",            icon: Shield },
    { href: "/transactions", label: t("nav_history"),   icon: List },
    { href: "/admin/users",  label: t("nav_admin_users").split(" ")[0], icon: Users },
  ];

  const bottomTabs = isAdmin ? bottomNavAdmin : bottomNavMember;

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="p-4 border-b border-[#1f2937]">
        <div className="flex items-center gap-3">
          <div className="bg-white rounded-xl p-1.5">
            <img src="/logo.svg" alt="Crypto Mining" className="w-8 h-8" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">Crypto Mining</p>
            <p className="text-[#9ca3af] text-xs">Investment Platform</p>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="text-[#6b7280] text-xs uppercase tracking-widest font-semibold px-3 py-2">{t("nav_member")}</p>
        {memberNav.map(({ href, label, icon: Icon }) => {
          const active = location === href;
          return (
            <Link key={href} href={href} onClick={() => setSidebarOpen(false)}>
              <div data-testid={`nav-${href.replace("/", "").replace("/", "-")}`}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${active ? "bg-[#f59e0b]/15 text-[#f59e0b]" : "text-[#9ca3af] hover:bg-[#1f2937] hover:text-white"}`}>
                <Icon size={17} />
                <span className="text-sm font-medium">{label}</span>
              </div>
            </Link>
          );
        })}

        {isAdmin && (
          <>
            <p className="text-[#6b7280] text-xs uppercase tracking-widest font-semibold px-3 py-2 mt-3">{t("nav_admin_section")}</p>
            {adminNav.map(({ href, label, icon: Icon }) => {
              const active = location === href;
              const showBadge = (href === "/admin/transactions" || href === "/admin") && pendingCount > 0;
              return (
                <Link key={href} href={href} onClick={() => setSidebarOpen(false)}>
                  <div data-testid={`nav-admin-${href.replace("/admin/", "").replace("/admin", "dashboard")}`}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${active ? "bg-[#f59e0b]/15 text-[#f59e0b]" : "text-[#9ca3af] hover:bg-[#1f2937] hover:text-white"}`}>
                    <Icon size={17} />
                    <span className="text-sm font-medium flex-1">{label}</span>
                    {showBadge && (
                      <span className="bg-[#ef4444] text-white text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center">
                        {pendingCount > 9 ? "9+" : pendingCount}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* Language picker + User / sign out */}
      <div className="p-3 border-t border-[#1f2937] space-y-1">
        <LanguagePicker />
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-[#f59e0b]/20 flex items-center justify-center flex-shrink-0">
            <span className="text-[#f59e0b] text-xs font-bold">
              {(user?.firstName?.[0] || user?.username?.[0] || user?.emailAddresses?.[0]?.emailAddress?.[0] || "U").toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">
              {user?.firstName && user?.lastName
                ? `${user.firstName} ${user.lastName}`
                : user?.firstName || dbUser?.username || user?.username || "User"}
            </p>
            <p className="text-[#6b7280] text-[10px] truncate">{user?.emailAddresses?.[0]?.emailAddress}</p>
            {isAdmin && <p className="text-[#f59e0b] text-[10px] font-medium">⚡ Admin</p>}
          </div>
        </div>
        <button data-testid="btn-signout" onClick={() => signOut()}
          className="flex items-center gap-2 px-3 py-2 w-full text-[#9ca3af] hover:text-[#ef4444] hover:bg-[#1f2937] rounded-xl transition-all text-sm">
          <LogOut size={15} />
          {t("nav_signout")}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#080d18] flex w-full overflow-x-hidden">

      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex flex-col w-56 bg-[#0d1117] border-r border-[#1f2937] fixed inset-y-0 left-0 z-30">
        <SidebarContent />
      </aside>

      {/* ── Mobile sidebar drawer (overlay) ── */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex flex-col w-64 bg-[#0d1117] border-r border-[#1f2937] z-50 shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* ── Main content area ── */}
      <div className="flex-1 md:ml-56 flex flex-col min-h-screen w-full overflow-x-hidden">

        {/* Mobile top bar */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#0d1117]/95 backdrop-blur border-b border-[#1f2937] w-full">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="" className="w-6 h-6" />
            <span className="text-white font-bold text-sm tracking-wide">Crypto Mining</span>
          </div>
          <button data-testid="btn-mobile-menu" onClick={() => setSidebarOpen(true)}
            className="text-[#9ca3af] hover:text-white p-1.5 rounded-lg hover:bg-[#1f2937] transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 w-full max-w-5xl mx-auto pb-24 md:pb-6 overflow-x-hidden">
          {children}
        </main>

        {/* ── Mobile bottom navigation bar ── */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0d1117] border-t border-[#1f2937]"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          <div className="flex items-stretch h-16">
            {bottomTabs.map(({ href, label, icon: Icon }) => {
              const active = location === href ||
                (href === "/admin" && location.startsWith("/admin/") === false && location.startsWith("/admin"));
              const showPendingBadge = href === "/admin" && pendingCount > 0;
              return (
                <Link key={href} href={href} className="flex-1">
                  <div data-testid={`bottom-nav-${href.replace("/", "").replace("/", "-")}`}
                    className={`flex flex-col items-center justify-center gap-1 h-full transition-all ${active ? "text-[#f59e0b]" : "text-[#6b7280] hover:text-[#9ca3af]"}`}>
                    <div className={`relative flex items-center justify-center w-10 h-7 rounded-xl transition-all ${active ? "bg-[#f59e0b]/15" : ""}`}>
                      <Icon size={19} strokeWidth={active ? 2.5 : 1.8} />
                      {active && (
                        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#f59e0b]" />
                      )}
                      {showPendingBadge && (
                        <span className="absolute -top-1 -right-1 bg-[#ef4444] text-white text-[8px] font-extrabold min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5">
                          {pendingCount > 9 ? "9+" : pendingCount}
                        </span>
                      )}
                    </div>
                    <span className={`text-[10px] font-semibold tracking-wide truncate max-w-[56px] ${active ? "text-[#f59e0b]" : ""}`}>{label}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </nav>

      </div>
    </div>
  );
}
