import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Eye, EyeOff, ArrowDownCircle, ArrowUpCircle, TrendingUp, Settings, History, CheckCircle, Clock, AlertCircle, Cpu, Zap, RefreshCw } from "lucide-react";
import { useGetPortfolio, useGetInvestmentPlans, useGetMyInvestments } from "@workspace/api-client-react";
import { useTranslation } from "react-i18next";
import AppLayout from "@/components/layout/AppLayout";
import { useLivePrices } from "@/hooks/useLivePrices";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function useLiveMiningEarnings(investments: { amount: number; expectedReturn: number; startDate: string; endDate: string; status: string }[]) {
  const [liveEarnings, setLiveEarnings] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const active = investments.filter(inv => inv.status === "active");

    const tick = () => {
      const now = Date.now();
      let total = 0;
      for (const inv of active) {
        const start = new Date(inv.startDate).getTime();
        const end = new Date(inv.endDate).getTime();
        const duration = end - start;
        if (duration <= 0) continue;
        const elapsed = Math.min(now - start, duration);
        const profit = inv.expectedReturn - inv.amount;
        total += (elapsed / duration) * profit;
      }
      setLiveEarnings(total);
      rafRef.current = requestAnimationFrame(tick);
    };

    if (active.length > 0) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      setLiveEarnings(0);
    }
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [investments]);

  return liveEarnings;
}

type PlanTab = "daily" | "weekly";

export default function Dashboard() {
  const { t } = useTranslation();
  const [hideBalance, setHideBalance] = useState(false);
  const [, setLocation] = useLocation();
  const [planTab, setPlanTab] = useState<PlanTab>("daily");
  const { data: portfolio } = useGetPortfolio();
  const { data: allPlans } = useGetInvestmentPlans();
  const { data: myInvestments } = useGetMyInvestments();
  const { prices, lastUpdated } = useLivePrices();

  const balance = portfolio?.totalBalance ?? 0;
  const earnings = portfolio?.totalEarnings ?? 0;

  const activeInvestments = (myInvestments ?? []).filter(inv => inv.status === "active");
  const liveEarnings = useLiveMiningEarnings(activeInvestments);

  const totalLocked = activeInvestments.reduce((s, inv) => s + inv.amount, 0);
  const totalExpected = activeInvestments.reduce((s, inv) => s + inv.expectedReturn, 0);

  const dailyPlans = (allPlans ?? []).filter(p => p.durationDays === 1);
  const weeklyPlans = (allPlans ?? []).filter(p => p.durationDays === 7);
  const plans = planTab === "daily" ? dailyPlans : weeklyPlans;

  const quickActions = [
    { label: t("common_deposit"), icon: ArrowDownCircle, href: "/deposit", gold: false },
    { label: t("nav_withdraw"),   icon: ArrowUpCircle,   href: "/withdraw", gold: false },
    { label: t("nav_invest"),     icon: TrendingUp,      href: "/invest",   gold: true  },
    { label: "Mining",            icon: Settings,        href: "/invest",   gold: false },
    { label: t("nav_history"),    icon: History,         href: "/transactions", gold: false },
  ];

  const FLOOR_LABELS = ["1ST","2ND","3RD","4TH","5TH","6TH"];
  const MINERS_DAILY  = ["Antminer S9","Antminer S17","Antminer S19","Antminer S19 Pro","Antminer S19 XP","Antminer S21"];
  const MINERS_WEEKLY = ["Antminer S9","Antminer S17","Antminer S19","Antminer S19 Pro","Antminer S19 XP"];

  const cryptoAssets = [
    {
      symbol: "USDT", network: "Tron",
      price: `$${formatMoney(prices.usdt.usd)}`,
      change: `${prices.usdt.usd_24h_change >= 0 ? "+" : ""}${prices.usdt.usd_24h_change.toFixed(2)}%`,
      changePos: prices.usdt.usd_24h_change >= 0,
      color: "#26a17b", letter: "₮",
    },
    {
      symbol: "BTC", network: "Bitcoin",
      price: `$${formatMoney(prices.btc.usd)}`,
      change: `${prices.btc.usd_24h_change >= 0 ? "+" : ""}${prices.btc.usd_24h_change.toFixed(2)}%`,
      changePos: prices.btc.usd_24h_change >= 0,
      color: "#f7931a", letter: "₿",
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-5 w-full max-w-full">
        {/* Wallet header */}
        <div className="bg-gradient-to-br from-[#1a2a1a] via-[#0d1117] to-[#0a0f1e] rounded-2xl p-5 border border-[#1f2937]">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[#9ca3af] text-xs font-medium tracking-wide">{t("dash_wallet")} · Home</p>
            <button className="w-9 h-9 rounded-xl bg-[#1f2937] flex items-center justify-center text-[#9ca3af] hover:text-white transition-colors">
              <Settings size={16} />
            </button>
          </div>

          <div className="mb-1 flex items-center gap-3">
            <h2 data-testid="balance-display" className="text-4xl font-extrabold text-white tracking-tight">
              {hideBalance ? "••••••••" : `$${formatMoney(balance)}`}
            </h2>
            <button data-testid="btn-toggle-balance" onClick={() => setHideBalance(!hideBalance)} className="text-[#9ca3af] hover:text-white transition-colors mt-1">
              {hideBalance ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          <div className="flex items-center gap-2 text-sm mb-5 flex-wrap">
            <span className="text-[#9ca3af]">{t("dash_account_balance")}</span>
            <span className="text-[#9ca3af]">·</span>
            <span className="text-[#9ca3af]">{t("dash_alltime_profit")}</span>
            <span className="text-[#22c55e] font-semibold">${formatMoney(earnings)}</span>
          </div>

          <div className="flex justify-between gap-2">
            {quickActions.map(({ label, icon: Icon, href, gold }) => (
              <button key={label} data-testid={`btn-action-${label.toLowerCase()}`}
                onClick={() => setLocation(href)}
                className="flex flex-col items-center gap-2 flex-1 group">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 ${gold ? "gold-gradient shadow-lg shadow-amber-500/20" : "bg-[#1a2235] border border-[#2d3748]"}`}>
                  <Icon size={20} className={gold ? "text-[#0a0f1e]" : "text-white"} />
                </div>
                <span className="text-[#9ca3af] text-xs font-medium group-hover:text-white transition-colors text-center leading-tight">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Live Mining Earnings Widget ─────────────────────────────── */}
        {activeInvestments.length > 0 && (
          <div className="bg-gradient-to-br from-[#0f2a10] via-[#0d1117] to-[#0a0f1e] rounded-2xl border border-[#22c55e]/30 p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#22c55e]/5 blur-2xl" />
            <div className="absolute bottom-0 left-0 w-20 h-20 rounded-full bg-[#f59e0b]/5 blur-xl" />

            <div className="flex items-center gap-2 mb-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse" />
                <Cpu size={15} className="text-[#22c55e]" />
              </div>
              <p className="text-[#22c55e] text-xs font-bold uppercase tracking-wider">{t("dash_live_mining")} — {activeInvestments.length} {t("dash_active")}</p>
            </div>

            <div className="mb-4">
              <p className="text-[#9ca3af] text-xs mb-1">{t("dash_profit_so_far")}</p>
              <p className="text-[#22c55e] font-extrabold text-3xl tracking-tight tabular-nums">
                +${formatMoney(liveEarnings)}
              </p>
              <div className="flex items-center gap-3 mt-1 text-xs text-[#6b7280]">
                <span>${formatMoney(totalLocked)} {t("dash_locked")}</span>
                <span>·</span>
                <span>{t("dash_total_expected")}: <span className="text-[#22c55e] font-semibold">${formatMoney(totalExpected - totalLocked)}</span> {t("dash_profit")}</span>
              </div>
            </div>

            <div className="space-y-2">
              {activeInvestments.slice(0, 3).map(inv => {
                const start = new Date(inv.startDate).getTime();
                const end = new Date(inv.endDate).getTime();
                const pct = Math.min(100, Math.max(0, ((Date.now() - start) / (end - start)) * 100));
                return (
                  <div key={inv.id}>
                    <div className="flex justify-between text-[10px] text-[#6b7280] mb-1">
                      <span className="truncate max-w-[140px]">{inv.planName}</span>
                      <span className="text-[#22c55e] font-semibold">{pct.toFixed(1)}%</span>
                    </div>
                    <div className="h-1 bg-[#1f2937] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#22c55e] to-[#16a34a] rounded-full transition-none" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <button onClick={() => setLocation("/invest")}
              className="mt-4 w-full py-2.5 rounded-xl border border-[#22c55e]/30 text-[#22c55e] text-sm font-semibold hover:bg-[#22c55e]/10 transition-colors">
              {t("dash_view_details")}
            </button>
          </div>
        )}

        {/* Live Crypto Prices */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] overflow-hidden">
          <div className="px-5 pt-4 pb-2 flex items-center justify-between">
            <button className="text-white font-bold text-base border-b-2 border-[#22c55e] pb-1">{t("dash_crypto")}</button>
            {lastUpdated && (
              <div className="flex items-center gap-1 text-[10px] text-[#6b7280]">
                <RefreshCw size={9} className="text-[#22c55e]" />
                <span className="text-[#22c55e]">Live</span>
              </div>
            )}
          </div>
          <div className="divide-y divide-[#1f2937]">
            {cryptoAssets.map((asset) => (
              <div key={asset.symbol} className="flex items-center gap-3 px-5 py-3.5">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0" style={{ backgroundColor: asset.color }}>
                  {asset.letter}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-semibold text-sm">{asset.symbol}</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ backgroundColor: asset.color + "33", color: asset.color }}>{asset.network}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[#9ca3af] text-xs">{asset.price}</span>
                    <span className={`text-xs font-medium ${asset.changePos ? "text-[#22c55e]" : "text-[#ef4444]"}`}>{asset.change}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold text-sm">0.00</p>
                  <p className="text-[#9ca3af] text-xs">$0.00</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mining plans with Daily/Weekly tabs */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">💰</span>
            <h3 className="text-white font-bold text-lg">{t("dash_plans_title")}</h3>
          </div>
          <p className="text-[#9ca3af] text-sm mb-4">{t("dash_plans_sub")}</p>

          <div className="flex bg-[#111827] border border-[#1f2937] rounded-xl p-1 gap-1 mb-4 w-fit">
            <button data-testid="dash-tab-daily" onClick={() => setPlanTab("daily")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${planTab === "daily" ? "gold-gradient text-[#0a0f1e]" : "text-[#9ca3af] hover:text-white"}`}>
              ⚡ {t("common_24h")}
            </button>
            <button data-testid="dash-tab-weekly" onClick={() => setPlanTab("weekly")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${planTab === "weekly" ? "gold-gradient text-[#0a0f1e]" : "text-[#9ca3af] hover:text-white"}`}>
              📅 {t("common_weekly")}
            </button>
          </div>

          <button data-testid="btn-view-all-plans" onClick={() => setLocation("/invest")}
            className="border border-[#f59e0b] text-[#f59e0b] px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-[#f59e0b]/10 transition-colors mb-4">
            {t("dash_view_all")}
          </button>

          {plans.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {plans.slice(0, 4).map((plan, i) => {
                const floor = FLOOR_LABELS[i] || `${i+1}TH`;
                const miner = planTab === "daily" ? (MINERS_DAILY[i] || "Antminer S9") : (MINERS_WEEKLY[i] || "Antminer S9");
                return (
                  <div key={plan.id} data-testid={`dash-plan-card-${plan.id}`}
                    className="bg-[#111827] rounded-2xl p-3 border border-[#1f2937] w-full min-w-0 cursor-pointer hover:border-[#f59e0b]/40 transition-colors"
                    onClick={() => setLocation("/invest")}>
                    <div className="flex items-center justify-between mb-2 flex-wrap gap-1">
                      <p className="text-[#9ca3af] text-[10px] font-bold uppercase tracking-wider">{floor} FLR</p>
                      {i === 0 && <span className="bg-[#22c55e]/20 text-[#22c55e] text-[10px] font-bold px-1.5 py-0.5 rounded">START</span>}
                      {i === 1 && <span className="bg-[#3b82f6]/20 text-[#3b82f6] text-[10px] font-bold px-1.5 py-0.5 rounded">HOT</span>}
                    </div>
                    <p className="text-white font-semibold text-xs mb-2 truncate">{miner}</p>
                    <div className="bg-[#0d1117] rounded-lg px-2 py-1.5 mb-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[#9ca3af] text-xs">${formatMoney(plan.minAmount)}</span>
                        <span className="text-[#9ca3af] text-[10px]">→</span>
                        <span className="text-[#22c55e] font-bold text-xs">${formatMoney(plan.maxAmount)}</span>
                      </div>
                      <p className="text-[#6b7280] text-[10px] mt-0.5 text-center">{plan.durationDays === 1 ? t("inv_24h_cycle") : t("inv_7d_cycle")}</p>
                    </div>
                    <button className="w-full gold-gradient text-[#0a0f1e] font-bold py-2 rounded-xl text-xs hover:opacity-90 transition-opacity">
                      {t("dash_activate")}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[#6b7280] text-sm">{t("inv_no_plans")}</p>
          )}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 w-full">
          <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
            <p className="text-[#6b7280] text-xs uppercase tracking-wider font-semibold mb-2">{t("dash_total_balance")}</p>
            <p data-testid="stat-balance" className="text-white font-bold text-xl">${formatMoney(balance)}</p>
            <p className="text-[#22c55e] text-xs mt-1 flex items-center gap-1"><CheckCircle size={12} /> {t("dash_active_account")}</p>
          </div>
          <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
            <p className="text-[#6b7280] text-xs uppercase tracking-wider font-semibold mb-2">{t("dash_total_invested")}</p>
            <p data-testid="stat-invested" className="text-white font-bold text-xl">${formatMoney(portfolio?.totalInvested ?? 0)}</p>
            <p className="text-[#9ca3af] text-xs mt-1">{portfolio?.activeInvestments ?? 0} {t("dash_active")}</p>
          </div>
          <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
            <p className="text-[#6b7280] text-xs uppercase tracking-wider font-semibold mb-2">{t("dash_pending")}</p>
            <p data-testid="stat-pending" className="text-white font-bold text-xl">{portfolio?.pendingTransactions ?? 0}</p>
            {(portfolio?.pendingTransactions ?? 0) > 0
              ? <p className="text-[#ef4444] text-xs mt-1 flex items-center gap-1"><Clock size={12} /> {t("common_awaiting")}</p>
              : <p className="text-[#22c55e] text-xs mt-1 flex items-center gap-1"><CheckCircle size={12} /> {t("common_all_clear")}</p>
            }
          </div>
          <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
            <p className="text-[#6b7280] text-xs uppercase tracking-wider font-semibold mb-2">{t("dash_live_mining")}</p>
            <p className="text-[#22c55e] font-bold text-xl">
              {activeInvestments.length > 0 ? `+$${formatMoney(liveEarnings)}` : "$0.00"}
            </p>
            {activeInvestments.length > 0
              ? <p className="text-[#22c55e] text-xs mt-1 flex items-center gap-1"><Zap size={12} className="animate-pulse" /> {t("dash_mining_active")}</p>
              : <p className="text-[#6b7280] text-xs mt-1">{t("dash_no_active")}</p>
            }
          </div>
        </div>

        {/* Bitcoin Returns banner */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-white font-bold text-lg mb-1">{t("dash_btc_title")}</h3>
              <p className="text-[#9ca3af] text-sm mb-3">{t("dash_btc_desc")}</p>
              <div className="flex items-center gap-2">
                <AlertCircle size={14} className="text-[#f59e0b]" />
                <span className="text-[#f59e0b] font-bold text-lg">${formatMoney(prices.btc.usd)}</span>
                <span className={`text-xs font-semibold ${prices.btc.usd_24h_change >= 0 ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                  {prices.btc.usd_24h_change >= 0 ? "+" : ""}{prices.btc.usd_24h_change.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="flex-shrink-0 ml-4">
              <svg width="80" height="60" viewBox="0 0 80 60">
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polyline points="0,55 10,45 20,40 30,32 40,22 50,28 60,12 70,18 80,4" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <polygon points="0,60 0,55 10,45 20,40 30,32 40,22 50,28 60,12 70,18 80,4 80,60" fill="url(#chartGrad)" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
