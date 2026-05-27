import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { CheckCircle, Clock, TrendingUp, Zap, Cpu, Lock } from "lucide-react";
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
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

function useCountdown(endDate: string) {
  const [timeLeft, setTimeLeft] = useState("");
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const tick = () => {
      const end = new Date(endDate).getTime();
      const now = Date.now();
      const diff = end - now;
      if (diff <= 0) {
        setTimeLeft("Complete");
        setPct(100);
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [endDate]);

  return { timeLeft, pct };
}

const TIER_BADGES_DAILY = [
  { label: "Starter", color: "#22c55e" },
  { label: "Popular", color: "#3b82f6" },
  { label: "Advanced", color: "#8b5cf6" },
  { label: "Pro", color: "#f59e0b" },
  { label: "Elite", color: "#ef4444" },
  { label: "Master", color: "#ec4899" },
];

const TIER_BADGES_WEEKLY = [
  { label: "Starter", color: "#22c55e" },
  { label: "Popular", color: "#3b82f6" },
  { label: "Advanced", color: "#8b5cf6" },
  { label: "Pro", color: "#f59e0b" },
  { label: "Elite", color: "#ef4444" },
  { label: "High-Value", color: "#ec4899" },
  { label: "Premium", color: "#f97316" },
  { label: "Executive", color: "#06b6d4" },
  { label: "VIP", color: "#a855f7" },
  { label: "Ultra", color: "#f59e0b" },
];

const MINERS_DAILY = ["Antminer S9", "Antminer S17", "Antminer S19", "Antminer S19 Pro", "Antminer S19 XP", "Antminer S21"];
const MINERS_WEEKLY = ["Antminer S9", "Antminer S17", "Antminer S19", "Antminer S19 Pro", "Antminer S19 XP",
  "Antminer S19 Pro+", "Antminer S21", "Antminer S21 Pro", "Antminer S21 XP", "Antminer S21 Ultra"];

type Tab = "daily" | "weekly";

function MiningCard({ inv }: { inv: { id: number; planName: string; amount: number; expectedReturn: number; startDate: string; endDate: string; status: string } }) {
  const { timeLeft } = useCountdown(inv.endDate);
  const start = new Date(inv.startDate).getTime();
  const end = new Date(inv.endDate).getTime();
  const now = Date.now();
  const progress = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const isComplete = timeLeft === "Complete";

  return (
    <div className={`bg-[#0d1117] rounded-2xl border p-4 ${isComplete ? "border-[#22c55e]/50" : "border-[#f59e0b]/40"}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isComplete ? "bg-[#22c55e]/20" : "bg-[#f59e0b]/20"}`}>
            <Cpu size={16} className={isComplete ? "text-[#22c55e]" : "text-[#f59e0b]"} />
          </div>
          <div>
            <p className="text-white text-sm font-semibold">{inv.planName}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {isComplete ? (
                <span className="bg-[#22c55e]/20 text-[#22c55e] text-[10px] font-bold px-1.5 py-0.5 rounded">COMPLETE</span>
              ) : (
                <span className="bg-[#f59e0b]/20 text-[#f59e0b] text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
                  MINING
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[#9ca3af]">
          <Lock size={12} />
          <span className="text-[10px] font-medium">Locked</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="h-1.5 bg-[#1f2937] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${isComplete ? "bg-[#22c55e]" : "bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="text-[#6b7280] text-[10px]">{Math.round(progress)}% mined</span>
          <span className={`text-[10px] font-semibold ${isComplete ? "text-[#22c55e]" : "text-[#f59e0b]"}`}>
            {isComplete ? "Ready to collect" : `⏱ ${timeLeft}`}
          </span>
        </div>
      </div>

      {/* Amounts */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-[#111827] rounded-xl p-2.5">
          <p className="text-[#6b7280] text-[10px] uppercase tracking-wide">Locked Amount</p>
          <p className="text-white font-bold text-sm">${formatMoney(inv.amount)}</p>
        </div>
        <div className="bg-[#111827] rounded-xl p-2.5">
          <p className="text-[#6b7280] text-[10px] uppercase tracking-wide">Expected Return</p>
          <p className="text-[#22c55e] font-bold text-sm">${formatMoney(inv.expectedReturn)}</p>
        </div>
      </div>
    </div>
  );
}

export default function InvestPage() {
  const { data: allPlans, isLoading } = useGetInvestmentPlans();
  const { data: portfolio } = useGetPortfolio();
  const { data: myInvestments } = useGetMyInvestments();
  const createInvestment = useCreateInvestment();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<Tab>("daily");
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const balance = portfolio?.totalBalance ?? 0;

  const dailyPlans = (allPlans ?? []).filter(p => p.durationDays === 1);
  const weeklyPlans = (allPlans ?? []).filter(p => p.durationDays === 7);
  const plans = tab === "daily" ? dailyPlans : weeklyPlans;
  const badges = tab === "daily" ? TIER_BADGES_DAILY : TIER_BADGES_WEEKLY;
  const miners = tab === "daily" ? MINERS_DAILY : MINERS_WEEKLY;

  const activeInvestments = (myInvestments ?? []).filter(inv => inv.status === "active");

  const handleTabChange = (t: Tab) => {
    setTab(t);
    setSelectedPlan(null);
    setAmount("");
    setError("");
  };

  const handleInvest = async () => {
    if (!selectedPlan || !amount) return;
    setError("");
    const plan = plans?.find((p) => p.id === selectedPlan);
    if (!plan) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < plan.minAmount) {
      setError(`Minimum investment is $${plan.minAmount}`);
      return;
    }
    if (amt > plan.maxAmount) {
      setError(`Maximum investment is $${plan.maxAmount}`);
      return;
    }
    if (amt > balance) {
      setError("Insufficient balance. Please deposit funds first.");
      return;
    }
    createInvestment.mutate({ data: { planId: selectedPlan, amount: amt } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
        qc.invalidateQueries({ queryKey: getGetMyInvestmentsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setSuccess(true);
        setSelectedPlan(null);
        setAmount("");
      },
      onError: () => setError("Investment failed. Please try again."),
    });
  };

  if (success) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="w-20 h-20 rounded-full bg-[#22c55e]/20 flex items-center justify-center mb-5">
            <Cpu size={40} className="text-[#f59e0b] animate-pulse" />
          </div>
          <h2 className="text-white text-2xl font-bold mb-2">Mining Started! ⚡</h2>
          <p className="text-[#9ca3af] mb-1">Your funds are now locked and mining is active.</p>
          <p className="text-[#6b7280] text-sm mb-6">Returns will be credited automatically at the end of the cycle.</p>
          <button data-testid="btn-back-dashboard" onClick={() => { setSuccess(false); }}
            className="gold-gradient text-[#0a0f1e] font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-opacity mb-3">
            View My Mining
          </button>
          <button onClick={() => setLocation("/dashboard")}
            className="text-[#9ca3af] text-sm hover:text-white transition-colors">
            Back to Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-5 w-full max-w-full">
        {/* Header */}
        <div>
          <h1 className="text-white text-2xl font-bold">Mining Plans</h1>
          <p className="text-[#9ca3af] text-sm mt-1">Choose a plan and start earning. Profits paid at end of each cycle.</p>
        </div>

        {/* Balance */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4 flex items-center justify-between">
          <div>
            <p className="text-[#9ca3af] text-xs">Available Balance</p>
            <p data-testid="invest-balance" className="text-white font-bold text-xl">${formatMoney(balance)}</p>
          </div>
          <Zap size={20} className="text-[#f59e0b]" />
        </div>

        {/* Active Mining Section */}
        {activeInvestments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-[#f59e0b] animate-pulse" />
              <h2 className="text-white font-bold text-sm uppercase tracking-wider">Active Mining ({activeInvestments.length})</h2>
            </div>
            <div className="space-y-3">
              {activeInvestments.map(inv => (
                <MiningCard key={inv.id} inv={inv} />
              ))}
            </div>
            <div className="mt-3 bg-[#111827] rounded-xl px-4 py-3 border border-[#1f2937]">
              <div className="flex items-center gap-2">
                <Lock size={13} className="text-[#f59e0b]" />
                <p className="text-[#9ca3af] text-xs">
                  <span className="text-white font-semibold">${formatMoney(activeInvestments.reduce((s, i) => s + i.amount, 0))}</span> locked in mining · 
                  Expected returns: <span className="text-[#22c55e] font-semibold">${formatMoney(activeInvestments.reduce((s, i) => s + i.expectedReturn, 0))}</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Daily / Weekly tabs */}
        <div className="flex bg-[#0d1117] border border-[#1f2937] rounded-2xl p-1 gap-1">
          <button
            data-testid="tab-daily"
            onClick={() => handleTabChange("daily")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === "daily" ? "gold-gradient text-[#0a0f1e] shadow" : "text-[#9ca3af] hover:text-white"}`}>
            ⚡ 24-Hour Plans
          </button>
          <button
            data-testid="tab-weekly"
            onClick={() => handleTabChange("weekly")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === "weekly" ? "gold-gradient text-[#0a0f1e] shadow" : "text-[#9ca3af] hover:text-white"}`}>
            📅 Weekly Plans
          </button>
        </div>

        {/* Description strip */}
        <div className="flex items-center gap-2 px-1">
          {tab === "daily" ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#22c55e]" />
              <p className="text-[#9ca3af] text-xs">Profit paid out at the end of each <span className="text-white font-semibold">24-hour cycle</span></p>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-[#3b82f6]" />
              <p className="text-[#9ca3af] text-xs">Profit paid out at the end of each <span className="text-white font-semibold">7-day cycle</span></p>
            </>
          )}
        </div>

        {/* Plan cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 w-full">
            {[1,2,3,4].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-56 animate-pulse" />)}
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center py-12 text-[#6b7280]">No plans available</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 w-full">
            {plans.map((plan, i) => {
              const badge = badges[i] || badges[badges.length - 1];
              const miner = miners[i] || "Antminer S21";
              const floorNum = i + 1;
              const floorSuffix = ["ST","ND","RD","TH","TH","TH","TH","TH","TH","TH"][i] || "TH";
              const floorLabel = `${floorNum}${floorSuffix} FLOOR`;
              const isSelected = selectedPlan === plan.id;
              const canAfford = balance >= plan.minAmount;
              return (
                <div key={plan.id} data-testid={`plan-card-${plan.id}`}
                  onClick={() => { setSelectedPlan(plan.id); setAmount(plan.minAmount.toString()); setError(""); }}
                  className={`bg-[#0d1117] rounded-2xl border-2 p-5 cursor-pointer transition-all ${isSelected ? "border-[#f59e0b] bg-[#f59e0b]/5" : "border-[#1f2937] hover:border-[#2d3748]"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[#9ca3af] text-xs font-bold uppercase tracking-wider">{floorLabel}</p>
                    <div className="flex items-center gap-1.5">
                      {tab === "weekly" && (
                        <span className="bg-[#3b82f6]/20 text-[#3b82f6] text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">Weekly</span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase" style={{ backgroundColor: badge.color + "25", color: badge.color }}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                  <p className="text-white font-bold text-base mb-1">{miner}</p>
                  <p className="text-[#9ca3af] text-xs mb-3 line-clamp-2">{plan.description}</p>

                  {/* Investment → Profit display */}
                  <div className="bg-[#111827] rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                    <div className="text-center">
                      <p className="text-[#9ca3af] text-[10px] uppercase tracking-wide mb-0.5">Deposit</p>
                      <p className="text-white font-bold text-base">${formatMoney(plan.minAmount)}</p>
                    </div>
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="flex items-center gap-1">
                        <div className="h-px w-6 bg-[#374151]" />
                        <TrendingUp size={12} className="text-[#f59e0b]" />
                        <div className="h-px w-6 bg-[#374151]" />
                      </div>
                      <span className="text-[#f59e0b] text-[10px] font-bold">{plan.returnRate}%</span>
                    </div>
                    <div className="text-center">
                      <p className="text-[#9ca3af] text-[10px] uppercase tracking-wide mb-0.5">Profit</p>
                      <p className="text-[#22c55e] font-bold text-base">${formatMoney(plan.maxAmount)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#6b7280] mb-4">
                    <span className="flex items-center gap-1"><Clock size={11} /> {plan.durationDays === 1 ? "24 hours" : `${plan.durationDays} days`}</span>
                    {!canAfford && (
                      <span className="text-[#ef4444] text-[10px] flex items-center gap-1">
                        <Lock size={10} /> Insufficient balance
                      </span>
                    )}
                  </div>

                  <button data-testid={`btn-select-plan-${plan.id}`}
                    className={`w-full font-bold py-3 rounded-xl text-sm transition-all ${
                      isSelected
                        ? "gold-gradient text-[#0a0f1e]"
                        : canAfford
                          ? "bg-[#1a2235] border border-[#2d3748] text-white hover:bg-[#1f2d45]"
                          : "bg-[#1a2235] border border-[#1f2937] text-[#4b5563] cursor-not-allowed"
                    }`}>
                    {isSelected ? "✓ Selected" : canAfford ? "Activate & Mine" : "Deposit Funds First"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Investment form */}
        {selectedPlan && (
          <div className="bg-[#0d1117] rounded-2xl border border-[#f59e0b]/30 p-5">
            <h3 className="text-white font-bold text-lg mb-1">Confirm Investment</h3>
            {(() => {
              const plan = plans.find(p => p.id === selectedPlan);
              return plan ? (
                <>
                  <p className="text-[#9ca3af] text-sm mb-4">
                    <span className="text-white font-semibold">{plan.name}</span>
                    {" · "}Deposit <span className="text-white">${formatMoney(plan.minAmount)}</span>
                    {" → "}Profit <span className="text-[#22c55e] font-semibold">${formatMoney(plan.maxAmount)}</span>
                    {" · "}{plan.durationDays === 1 ? "24h cycle" : `${plan.durationDays}-day cycle`}
                  </p>
                  <div className="bg-[#111827] rounded-xl px-4 py-3 mb-4 flex items-start gap-2">
                    <Lock size={14} className="text-[#f59e0b] mt-0.5 flex-shrink-0" />
                    <p className="text-[#9ca3af] text-xs">
                      Your investment amount will be <span className="text-white font-semibold">locked and frozen</span> for the full duration. 
                      Funds cannot be withdrawn until the mining cycle completes.
                    </p>
                  </div>
                  <label className="block text-[#9ca3af] text-sm mb-2 font-medium">Investment Amount (USD)</label>
                  <div className="flex gap-3 mb-4">
                    <input data-testid="input-invest-amount"
                      type="number" value={amount} onChange={e => { setAmount(e.target.value); setError(""); }}
                      placeholder={`Min $${plan.minAmount}`}
                      className="flex-1 bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]" />
                    <button onClick={() => setAmount(Math.min(balance, plan.maxAmount).toString())}
                      className="px-3 text-[#f59e0b] text-xs font-bold border border-[#f59e0b]/30 rounded-xl hover:bg-[#f59e0b]/10 transition-colors">MAX</button>
                  </div>
                  {amount && !isNaN(parseFloat(amount)) && (
                    <div className="bg-[#111827] rounded-xl p-3 mb-4 text-sm space-y-1.5">
                      <div className="flex justify-between text-[#9ca3af]">
                        <span>You invest (locked)</span>
                        <span className="text-white font-semibold">${formatMoney(parseFloat(amount))}</span>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <span>Expected return</span>
                        <span className="text-[#22c55e] font-semibold">${formatMoney(parseFloat(amount) * (1 + plan.returnRate / 100))}</span>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <span>Duration</span>
                        <span className="text-white">{plan.durationDays === 1 ? "24 hours" : `${plan.durationDays} days`}</span>
                      </div>
                      <div className="flex justify-between text-[#9ca3af] border-t border-[#1f2937] pt-1.5">
                        <span>Remaining balance</span>
                        <span className={`font-semibold ${balance - parseFloat(amount) < 0 ? "text-[#ef4444]" : "text-white"}`}>
                          ${formatMoney(Math.max(0, balance - parseFloat(amount)))}
                        </span>
                      </div>
                    </div>
                  )}
                  {error && <p className="text-[#ef4444] text-sm mb-3">{error}</p>}
                  <button data-testid="btn-confirm-invest"
                    onClick={handleInvest}
                    disabled={createInvestment.isPending}
                    className="w-full gold-gradient text-[#0a0f1e] font-bold py-3.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50">
                    {createInvestment.isPending ? "Starting Mining..." : "⚡ Start Mining"}
                  </button>
                </>
              ) : null;
            })()}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
