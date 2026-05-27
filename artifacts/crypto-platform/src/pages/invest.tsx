import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { TrendingUp, Zap, Cpu, Lock, X, ChevronRight, CheckCircle, Sparkles } from "lucide-react";
import {
  useGetInvestmentPlans,
  useGetPortfolio,
  useCreateInvestment,
  useGetMyInvestments,
  getGetPortfolioQueryKey,
  getGetMyInvestmentsQueryKey,
  getGetMeQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function useCountdown(endDate: string) {
  const [timeLeft, setTimeLeft] = useState("");
  useEffect(() => {
    const tick = () => {
      const diff = new Date(endDate).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Complete"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endDate]);
  return timeLeft;
}

function useLiveProfitTicker(inv: { amount: number; expectedReturn: number; startDate: string; endDate: string }) {
  const [earned, setEarned] = useState(0);
  const rafRef = useRef<number>(0);
  useEffect(() => {
    const profit = inv.expectedReturn - inv.amount;
    const tick = () => {
      const start = new Date(inv.startDate).getTime();
      const end = new Date(inv.endDate).getTime();
      const pct = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
      setEarned(pct * profit);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [inv.amount, inv.expectedReturn, inv.startDate, inv.endDate]);
  return earned;
}

const TIER = [
  { label: "Starter",    color: "#22c55e", glow: "#22c55e" },
  { label: "Popular",    color: "#3b82f6", glow: "#3b82f6" },
  { label: "Advanced",   color: "#8b5cf6", glow: "#8b5cf6" },
  { label: "Pro",        color: "#f59e0b", glow: "#f59e0b" },
  { label: "Elite",      color: "#ef4444", glow: "#ef4444" },
  { label: "Master",     color: "#ec4899", glow: "#ec4899" },
  { label: "High-Value", color: "#f97316", glow: "#f97316" },
  { label: "Premium",    color: "#06b6d4", glow: "#06b6d4" },
  { label: "VIP",        color: "#a855f7", glow: "#a855f7" },
  { label: "Ultra",      color: "#fbbf24", glow: "#fbbf24" },
];

const MINERS_DAILY  = ["Antminer S9","Antminer S17","Antminer S19","Antminer S19 Pro","Antminer S19 XP","Antminer S21"];
const MINERS_WEEKLY = ["Antminer S9","Antminer S17","Antminer S19","Antminer S19 Pro","Antminer S19 XP",
  "Antminer S19 Pro+","Antminer S21","Antminer S21 Pro","Antminer S21 XP","Antminer S21 Ultra"];

type Tab = "daily" | "weekly";
type Plan = { id: number; name: string; description: string; minAmount: number; maxAmount: number; returnRate: number; durationDays: number };

function ActiveMiningCard({ inv }: { inv: { id: number; planName: string; amount: number; expectedReturn: number; startDate: string; endDate: string; status: string } }) {
  const timeLeft = useCountdown(inv.endDate);
  const earned = useLiveProfitTicker(inv);
  const start = new Date(inv.startDate).getTime();
  const end = new Date(inv.endDate).getTime();
  const pct = Math.min(100, Math.max(0, ((Date.now() - start) / (end - start)) * 100));
  const profit = inv.expectedReturn - inv.amount;
  const isComplete = timeLeft === "Complete";

  return (
    <div className={`rounded-2xl border p-4 relative overflow-hidden ${isComplete ? "bg-[#0f2a10] border-[#22c55e]/50" : "bg-[#0d1117] border-[#f59e0b]/30"}`}>
      {!isComplete && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-[#f59e0b]/5 blur-2xl" />
        </div>
      )}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isComplete ? "bg-[#22c55e]/20" : "bg-[#f59e0b]/15"}`}>
            <Cpu size={15} className={isComplete ? "text-[#22c55e]" : "text-[#f59e0b]"} />
          </div>
          <div>
            <p className="text-white text-sm font-bold">{inv.planName}</p>
            {isComplete ? (
              <span className="bg-[#22c55e]/20 text-[#22c55e] text-[10px] font-bold px-1.5 py-0.5 rounded">✓ COMPLETE</span>
            ) : (
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#f59e0b]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-pulse" /> MINING
              </span>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="text-[#6b7280] text-[10px]">Live profit</p>
          <p className="text-[#22c55e] font-extrabold text-sm tabular-nums">+${formatMoney(earned)}</p>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-[10px] mb-1.5">
          <span className="text-[#6b7280]">{pct.toFixed(1)}% mined</span>
          <span className={`font-semibold ${isComplete ? "text-[#22c55e]" : "text-[#f59e0b]"}`}>
            {isComplete ? "Profit credited!" : `⏱ ${timeLeft}`}
          </span>
        </div>
        <div className="h-2 bg-[#1f2937] rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${isComplete ? "bg-[#22c55e]" : "bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]"}`}
            style={{ width: `${pct}%`, transition: "none" }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#111827] rounded-xl p-2 text-center">
          <p className="text-[#6b7280] text-[9px] uppercase">Locked</p>
          <p className="text-white font-bold text-xs">${formatMoney(inv.amount)}</p>
        </div>
        <div className="bg-[#111827] rounded-xl p-2 text-center">
          <p className="text-[#6b7280] text-[9px] uppercase">Profit</p>
          <p className="text-[#22c55e] font-bold text-xs">${formatMoney(profit)}</p>
        </div>
        <div className="bg-[#111827] rounded-xl p-2 text-center">
          <p className="text-[#6b7280] text-[9px] uppercase">Total</p>
          <p className="text-[#f59e0b] font-bold text-xs">${formatMoney(inv.expectedReturn)}</p>
        </div>
      </div>
    </div>
  );
}

function InvestModal({
  plan, balance, tab, miners, tierIdx,
  onClose, onSuccess,
}: {
  plan: Plan; balance: number; tab: Tab; miners: string[]; tierIdx: number;
  onClose: () => void; onSuccess: () => void;
}) {
  const [amount, setAmount] = useState(plan.minAmount.toString());
  const [error, setError] = useState("");
  const createInvestment = useCreateInvestment();
  const qc = useQueryClient();

  const miner = miners[tierIdx] || "Antminer S21";
  const tier = TIER[tierIdx] || TIER[0];
  const amt = parseFloat(amount) || 0;
  const expectedReturn = amt > 0 ? amt * (1 + plan.returnRate / 100) : 0;
  const profit = expectedReturn - amt;
  const multiplier = (1 + plan.returnRate / 100).toFixed(1);
  const canAfford = balance >= plan.minAmount;
  const isValid = amt >= plan.minAmount && amt <= plan.maxAmount && amt <= balance;

  const handleInvest = () => {
    setError("");
    if (amt < plan.minAmount) { setError(`Minimum is $${plan.minAmount}`); return; }
    if (amt > plan.maxAmount) { setError(`Maximum is $${plan.maxAmount}`); return; }
    if (amt > balance) { setError("Insufficient balance. Please deposit first."); return; }

    createInvestment.mutate({ data: { planId: plan.id, amount: amt } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
        qc.invalidateQueries({ queryKey: getGetMyInvestmentsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetMeQueryKey() });
        onSuccess();
      },
      onError: (e: any) => setError(e?.response?.data?.error || "Investment failed. Try again."),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:justify-center md:items-center"
      onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <div className="relative bg-[#0d1117] md:rounded-3xl rounded-t-3xl border border-[#1f2937] w-full md:max-w-sm overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}>

        {/* Glow header strip */}
        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${tier.color}, ${tier.color}88)` }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#1f2937]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ backgroundColor: tier.color + "20" }}>
              <Cpu size={18} style={{ color: tier.color }} />
            </div>
            <div>
              <p className="text-white font-bold text-sm">{miner}</p>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: tier.color + "25", color: tier.color }}>
                {tier.label}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-[#1f2937] flex items-center justify-center text-[#6b7280] hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Profit showcase */}
        <div className="px-5 py-4 bg-gradient-to-br from-[#111827] to-[#0d1117]">
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="text-[#6b7280] text-[10px] uppercase tracking-wider">You Deposit</p>
              <p className="text-white font-extrabold text-2xl">${formatMoney(amt || plan.minAmount)}</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1 px-2 py-1 rounded-full" style={{ backgroundColor: tier.color + "20" }}>
                <Sparkles size={11} style={{ color: tier.color }} />
                <span className="text-xs font-extrabold" style={{ color: tier.color }}>{multiplier}x</span>
              </div>
              <div className="flex items-center mt-1">
                <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#374151] to-[#374151]" />
                <ChevronRight size={12} className="text-[#374151]" />
              </div>
            </div>
            <div className="text-right">
              <p className="text-[#6b7280] text-[10px] uppercase tracking-wider">You Receive</p>
              <p className="font-extrabold text-2xl" style={{ color: "#22c55e" }}>${formatMoney(expectedReturn || plan.minAmount * (1 + plan.returnRate / 100))}</p>
            </div>
          </div>
          <div className="flex justify-between text-xs text-[#6b7280] mt-1">
            <span>Pure profit: <span className="font-semibold" style={{ color: tier.color }}>${formatMoney(profit || plan.minAmount * plan.returnRate / 100)}</span></span>
            <span>{plan.durationDays === 1 ? "24-hour cycle" : `${plan.durationDays}-day cycle`}</span>
          </div>
        </div>

        <div className="px-5 pb-5 space-y-4">
          {/* Amount input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[#9ca3af] text-xs font-medium">Amount to invest (USD)</label>
              <span className="text-[#6b7280] text-[10px]">Balance: <span className="text-white font-semibold">${formatMoney(balance)}</span></span>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center bg-[#111827] border border-[#2d3748] rounded-xl px-3 focus-within:border-[#f59e0b] transition-colors">
                <span className="text-[#6b7280] text-sm mr-1">$</span>
                <input
                  data-testid="input-invest-amount"
                  type="number"
                  value={amount}
                  onChange={e => { setAmount(e.target.value); setError(""); }}
                  className="flex-1 bg-transparent py-3 text-white text-sm focus:outline-none"
                  placeholder={`${plan.minAmount}`}
                />
              </div>
              <button
                onClick={() => setAmount(Math.min(balance, plan.maxAmount).toString())}
                className="px-3 text-xs font-bold rounded-xl border transition-colors"
                style={{ color: tier.color, borderColor: tier.color + "50", backgroundColor: tier.color + "10" }}>
                MAX
              </button>
            </div>
            <div className="flex justify-between text-[10px] mt-1 text-[#6b7280]">
              <span>Min: ${formatMoney(plan.minAmount)}</span>
              <span>Max: ${formatMoney(plan.maxAmount)}</span>
            </div>
          </div>

          {/* Lock notice */}
          <div className="flex items-start gap-2 bg-[#f59e0b]/8 border border-[#f59e0b]/20 rounded-xl px-3 py-2.5">
            <Lock size={13} className="text-[#f59e0b] mt-0.5 flex-shrink-0" />
            <p className="text-[#9ca3af] text-xs">
              <span className="text-white font-semibold">${formatMoney(amt || 0)}</span> will be frozen &amp; mining starts instantly. Full payout at cycle end.
            </p>
          </div>

          {error && (
            <div className="bg-[#ef4444]/10 border border-[#ef4444]/30 rounded-xl px-3 py-2">
              <p className="text-[#ef4444] text-xs font-medium">{error}</p>
            </div>
          )}

          {!canAfford ? (
            <button
              onClick={onClose}
              className="w-full bg-[#1a2235] border border-[#2d3748] text-[#6b7280] font-bold py-4 rounded-2xl text-sm">
              Deposit Funds First
            </button>
          ) : (
            <button
              data-testid="btn-confirm-invest"
              onClick={handleInvest}
              disabled={createInvestment.isPending || !isValid}
              className="w-full font-extrabold py-4 rounded-2xl text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:scale-100"
              style={{ background: `linear-gradient(135deg, ${tier.color}, ${tier.color}cc)`, color: "#fff" }}>
              {createInvestment.isPending
                ? "⛏ Starting Mining..."
                : `⚡ Start Mining — Earn $${formatMoney(profit > 0 ? profit : plan.minAmount * plan.returnRate / 100)} Profit`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SuccessOverlay({ planName, invested, willReceive, onDone }: { planName: string; invested: number; willReceive: number; onDone: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080d18] px-6">
      <div className="relative">
        <div className="w-28 h-28 rounded-full bg-[#22c55e]/15 flex items-center justify-center mb-6 mx-auto">
          <div className="w-20 h-20 rounded-full bg-[#22c55e]/20 flex items-center justify-center">
            <CheckCircle size={48} className="text-[#22c55e]" />
          </div>
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#f59e0b]/20 flex items-center justify-center animate-bounce">
          <Zap size={14} className="text-[#f59e0b]" />
        </div>
      </div>

      <h2 className="text-white text-2xl font-extrabold mb-2 text-center">Mining Started! ⛏</h2>
      <p className="text-[#9ca3af] text-sm text-center mb-6">{planName} is now active and generating profit.</p>

      <div className="bg-[#0d1117] border border-[#1f2937] rounded-2xl p-5 w-full max-w-xs mb-6">
        <div className="flex justify-between items-center mb-3 pb-3 border-b border-[#1f2937]">
          <span className="text-[#9ca3af] text-sm">Locked amount</span>
          <span className="text-white font-bold">${formatMoney(invested)}</span>
        </div>
        <div className="flex justify-between items-center mb-3 pb-3 border-b border-[#1f2937]">
          <span className="text-[#9ca3af] text-sm">You will receive</span>
          <span className="text-[#22c55e] font-extrabold text-lg">${formatMoney(willReceive)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse" />
          <span className="text-[#22c55e] text-sm font-semibold">Profit generating now</span>
        </div>
      </div>

      <button onClick={onDone}
        className="w-full max-w-xs gold-gradient text-[#0a0f1e] font-extrabold py-4 rounded-2xl text-base hover:opacity-90 transition-opacity">
        View My Mining →
      </button>
    </div>
  );
}

export default function InvestPage() {
  const { data: allPlans, isLoading } = useGetInvestmentPlans();
  const { data: portfolio } = useGetPortfolio();
  const { data: myInvestments } = useGetMyInvestments();
  const [tab, setTab] = useState<Tab>("weekly");
  const [modalPlan, setModalPlan] = useState<{ plan: Plan; idx: number } | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ planName: string; invested: number; willReceive: number } | null>(null);

  const balance = portfolio?.totalBalance ?? 0;
  const dailyPlans = (allPlans ?? []).filter(p => p.durationDays === 1);
  const weeklyPlans = (allPlans ?? []).filter(p => p.durationDays === 7);
  const plans = tab === "daily" ? dailyPlans : weeklyPlans;
  const miners = tab === "daily" ? MINERS_DAILY : MINERS_WEEKLY;

  const activeInvestments = (myInvestments ?? []).filter(inv => inv.status === "active");

  const handleTabChange = (t: Tab) => { setTab(t); setModalPlan(null); };

  const handleSuccess = () => {
    if (!modalPlan) return;
    const inv = modalPlan.plan;
    const amt = inv.minAmount;
    setSuccessInfo({ planName: miners[modalPlan.idx] || inv.name, invested: amt, willReceive: amt * (1 + inv.returnRate / 100) });
    setModalPlan(null);
  };

  if (successInfo) {
    return <SuccessOverlay {...successInfo} onDone={() => setSuccessInfo(null)} />;
  }

  return (
    <AppLayout>
      <div className="space-y-5 w-full max-w-full">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white text-2xl font-extrabold">Mining Plans</h1>
            <p className="text-[#9ca3af] text-xs mt-0.5">Tap any plan to invest instantly</p>
          </div>
          <div className="bg-[#0d1117] border border-[#1f2937] rounded-xl px-3 py-2 text-right">
            <p className="text-[#6b7280] text-[10px]">Available</p>
            <p className="text-white font-bold text-sm">${formatMoney(balance)}</p>
          </div>
        </div>

        {/* Active Mining */}
        {activeInvestments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-[#f59e0b] animate-pulse" />
              <h2 className="text-white font-bold text-sm uppercase tracking-wider">Active Mining ({activeInvestments.length})</h2>
            </div>
            <div className="space-y-3">
              {activeInvestments.map(inv => <ActiveMiningCard key={inv.id} inv={inv} />)}
            </div>
            <div className="mt-3 bg-[#111827] rounded-xl px-4 py-2.5 border border-[#1f2937] flex items-center gap-2">
              <Lock size={12} className="text-[#f59e0b]" />
              <p className="text-[#9ca3af] text-xs">
                <span className="text-white font-semibold">${formatMoney(activeInvestments.reduce((s, i) => s + i.amount, 0))}</span> locked ·
                Expected payout: <span className="text-[#22c55e] font-semibold">${formatMoney(activeInvestments.reduce((s, i) => s + i.expectedReturn, 0))}</span>
              </p>
            </div>
          </div>
        )}

        {/* Tab switcher */}
        <div className="flex bg-[#0d1117] border border-[#1f2937] rounded-2xl p-1 gap-1">
          <button data-testid="tab-daily" onClick={() => handleTabChange("daily")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === "daily" ? "gold-gradient text-[#0a0f1e] shadow" : "text-[#9ca3af] hover:text-white"}`}>
            ⚡ 24-Hour
          </button>
          <button data-testid="tab-weekly" onClick={() => handleTabChange("weekly")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === "weekly" ? "gold-gradient text-[#0a0f1e] shadow" : "text-[#9ca3af] hover:text-white"}`}>
            📅 Weekly
          </button>
        </div>

        {/* Plan cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4">
            {[1,2,3].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-44 animate-pulse" />)}
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center py-12 text-[#6b7280]">No plans available</div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {plans.map((plan, i) => {
              const tier = TIER[i] || TIER[TIER.length - 1];
              const miner = miners[i] || "Antminer S21";
              const returnAmt = plan.minAmount * (1 + plan.returnRate / 100);
              const multiplier = (1 + plan.returnRate / 100).toFixed(1);
              const canAfford = balance >= plan.minAmount;

              return (
                <div key={plan.id}
                  data-testid={`plan-card-${plan.id}`}
                  onClick={() => setModalPlan({ plan, idx: i })}
                  className="relative bg-[#0d1117] rounded-2xl border-2 cursor-pointer overflow-hidden group transition-all hover:scale-[1.01] active:scale-[0.99]"
                  style={{ borderColor: tier.color + "40" }}>

                  {/* Glow on hover */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-2xl"
                    style={{ boxShadow: `inset 0 0 40px ${tier.color}15` }} />

                  {/* Top color strip */}
                  <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${tier.color}, transparent)` }} />

                  <div className="p-4">
                    {/* Row 1: Floor + Badges + Miner */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: tier.color + "20" }}>
                          <Cpu size={16} style={{ color: tier.color }} />
                        </div>
                        <div>
                          <p className="text-white font-bold text-sm leading-tight">{miner}</p>
                          <p className="text-[#6b7280] text-[10px]">{plan.durationDays === 1 ? "24-hour cycle" : "7-day cycle"}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!canAfford && (
                          <span className="text-[#ef4444] text-[10px] font-bold bg-[#ef4444]/10 px-1.5 py-0.5 rounded">Low balance</span>
                        )}
                        <span className="text-[10px] font-extrabold px-2 py-1 rounded-lg" style={{ backgroundColor: tier.color + "20", color: tier.color }}>
                          {tier.label}
                        </span>
                      </div>
                    </div>

                    {/* Row 2: Big deposit → profit */}
                    <div className="flex items-center justify-between bg-[#111827] rounded-xl px-4 py-3 mb-3">
                      <div>
                        <p className="text-[#6b7280] text-[10px] uppercase tracking-wide">Deposit</p>
                        <p className="text-white font-extrabold text-xl">${formatMoney(plan.minAmount)}</p>
                      </div>
                      <div className="flex flex-col items-center gap-0.5">
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ backgroundColor: tier.color + "20" }}>
                          <TrendingUp size={10} style={{ color: tier.color }} />
                          <span className="text-[10px] font-extrabold" style={{ color: tier.color }}>{multiplier}x</span>
                        </div>
                        <div className="flex items-center">
                          <div className="w-8 h-px" style={{ background: `linear-gradient(90deg, transparent, ${tier.color}60)` }} />
                          <ChevronRight size={10} style={{ color: tier.color }} />
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[#6b7280] text-[10px] uppercase tracking-wide">You get</p>
                        <p className="font-extrabold text-xl" style={{ color: "#22c55e" }}>${formatMoney(returnAmt)}</p>
                      </div>
                    </div>

                    {/* Row 3: Profit badge + CTA */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-[#22c55e]/10 border border-[#22c55e]/20 rounded-xl px-3 py-2">
                        <p className="text-[#6b7280] text-[9px] uppercase">Pure Profit</p>
                        <p className="text-[#22c55e] font-extrabold text-base">+${formatMoney(returnAmt - plan.minAmount)}</p>
                      </div>
                      <button
                        data-testid={`btn-select-plan-${plan.id}`}
                        className="flex items-center gap-2 px-4 py-3 rounded-xl font-extrabold text-sm transition-all"
                        style={{
                          background: canAfford ? `linear-gradient(135deg, ${tier.color}, ${tier.color}99)` : "#1a2235",
                          color: canAfford ? "#fff" : "#4b5563",
                          border: canAfford ? "none" : "1px solid #2d3748",
                        }}>
                        {canAfford ? (
                          <><Zap size={14} /> Invest</>
                        ) : (
                          <><Lock size={13} /> Deposit</>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom sheet modal */}
      {modalPlan && (
        <InvestModal
          plan={modalPlan.plan}
          balance={balance}
          tab={tab}
          miners={miners}
          tierIdx={modalPlan.idx}
          onClose={() => setModalPlan(null)}
          onSuccess={handleSuccess}
        />
      )}
    </AppLayout>
  );
}
