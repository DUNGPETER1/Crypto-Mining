import { useLocation, Link } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import { LayoutDashboard, TrendingUp, ArrowDownCircle, ArrowUpCircle, History, Shield, Users, CreditCard, Settings, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { useGetMe } from "@workspace/api-client-react";

interface AppLayoutProps {
  children: React.ReactNode;
}

const memberNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invest", label: "Mining Plans", icon: TrendingUp },
  { href: "/deposit", label: "Deposit", icon: ArrowDownCircle },
  { href: "/withdraw", label: "Withdraw", icon: ArrowUpCircle },
  { href: "/transactions", label: "History", icon: History },
];

const adminNav = [
  { href: "/admin", label: "Admin Overview", icon: Shield },
  { href: "/admin/users", label: "Manage Users", icon: Users },
  { href: "/admin/transactions", label: "Transactions", icon: CreditCard },
  { href: "/admin/plans", label: "Mining Plans", icon: Settings },
];

export default function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: dbUser } = useGetMe();

  const isAdmin = dbUser?.role === "admin";

  const navItems = isAdmin
    ? [...memberNav, ...adminNav]
    : memberNav;

  const NavContent = () => (
    <>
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

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {isAdmin && (
          <p className="text-[#6b7280] text-xs uppercase tracking-widest font-semibold px-3 py-2 mt-1">Member</p>
        )}
        {memberNav.map(({ href, label, icon: Icon }) => {
          const active = location === href;
          return (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)}>
              <div data-testid={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${active ? "bg-[#f59e0b]/15 text-[#f59e0b]" : "text-[#9ca3af] hover:bg-[#1f2937] hover:text-white"}`}>
                <Icon size={18} />
                <span className="text-sm font-medium">{label}</span>
              </div>
            </Link>
          );
        })}
        {isAdmin && (
          <>
            <p className="text-[#6b7280] text-xs uppercase tracking-widest font-semibold px-3 py-2 mt-3">Admin</p>
            {adminNav.map(({ href, label, icon: Icon }) => {
              const active = location === href;
              return (
                <Link key={href} href={href} onClick={() => setMobileOpen(false)}>
                  <div data-testid={`nav-admin-${label.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${active ? "bg-[#f59e0b]/15 text-[#f59e0b]" : "text-[#9ca3af] hover:bg-[#1f2937] hover:text-white"}`}>
                    <Icon size={18} />
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                </Link>
              );
            })}
          </>
        )}
      </nav>

      <div className="p-3 border-t border-[#1f2937]">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-[#f59e0b]/20 flex items-center justify-center">
            <span className="text-[#f59e0b] text-xs font-bold">{user?.username?.[0]?.toUpperCase() || user?.emailAddresses?.[0]?.emailAddress?.[0]?.toUpperCase() || "U"}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">{user?.username || user?.emailAddresses?.[0]?.emailAddress}</p>
            {isAdmin && <p className="text-[#f59e0b] text-[10px] font-medium">Admin</p>}
          </div>
        </div>
        <button data-testid="btn-signout" onClick={() => signOut()}
          className="flex items-center gap-2 px-3 py-2 w-full text-[#9ca3af] hover:text-[#ef4444] hover:bg-[#1f2937] rounded-xl transition-all text-sm">
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#080d18] flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-[#0d1117] border-r border-[#1f2937] fixed inset-y-0 left-0 z-30">
        <NavContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex flex-col w-64 bg-[#0d1117] border-r border-[#1f2937] z-50">
            <NavContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 md:ml-56 flex flex-col min-h-screen">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-[#0d1117] border-b border-[#1f2937] sticky top-0 z-20">
          <button data-testid="btn-mobile-menu" onClick={() => setMobileOpen(true)} className="text-[#9ca3af] hover:text-white">
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="" className="w-6 h-6" />
            <span className="text-white font-bold text-sm">Crypto Mining</span>
          </div>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-5xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
