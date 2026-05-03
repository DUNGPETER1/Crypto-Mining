import { useState } from "react";
import { useLocation } from "wouter";
import { CheckCircle, Clock, TrendingUp, Zap } from "lucide-react";
import {
  useGetInvestmentPlans,
  useGetPortfolio,
  useCreateInvestment,
  getGetPortfolioQueryKey,
  getGetMyInvestmentsQueryKey,
  getGetMeQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

const TIER_LABELS = ["1ST FLOOR", "2ND FLOOR", "3RD FLOOR", "4TH FLOOR", "5TH FLOOR", "6TH FLOOR"];
const TIER_BADGES = [
  { label: "Starter", color: "#22c55e" },
  { label: "Popular", color: "#3b82f6" },
  { label: "Advanced", color: "#8b5cf6" },
  { label: "Pro", color: "#f59e0b" },
  { label: "Elite", color: "#ef4444" },
  { label: "Master", color: "#ec4899" },
];
const MINERS = ["Antminer S9", "Antminer S17", "Antminer S19", "Antminer S19 Pro", "Antminer S19 XP", "Antminer S21"];

export default function InvestPage() {
  const { data: plans, isLoading } = useGetInvestmentPlans();
  const { data: portfolio } = useGetPortfolio();
  const createInvestment = useCreateInvestment();
  const qc = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const balance = portfolio?.totalBalance ?? 0;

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
            <CheckCircle size={40} className="text-[#22c55e]" />
          </div>
          <h2 className="text-white text-2xl font-bold mb-2">Investment Started!</h2>
          <p className="text-[#9ca3af] mb-6">Your mining plan is now active. Returns will be credited at each cycle.</p>
          <button data-testid="btn-back-dashboard" onClick={() => setSuccess(false)}
            className="gold-gradient text-[#0a0f1e] font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-opacity">
            View More Plans
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Header */}
        <div>
          <h1 className="text-white text-2xl font-bold">Mining Plans</h1>
          <p className="text-[#9ca3af] text-sm mt-1">Choose a plan and start earning. Profits paid every 12-hour cycle.</p>
        </div>

        {/* Balance bar */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4 flex items-center justify-between">
          <div>
            <p className="text-[#9ca3af] text-xs">Available Balance</p>
            <p data-testid="invest-balance" className="text-white font-bold text-xl">${formatMoney(balance)}</p>
          </div>
          <Zap size={20} className="text-[#f59e0b]" />
        </div>

        {/* Plan cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-56 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans?.map((plan, i) => {
              const tier = TIER_LABELS[i] || `${i+1}TH FLOOR`;
              const badge = TIER_BADGES[i] || TIER_BADGES[0];
              const miner = MINERS[i] || "Antminer S9";
              const isSelected = selectedPlan === plan.id;
              return (
                <div key={plan.id} data-testid={`plan-card-${plan.id}`}
                  onClick={() => { setSelectedPlan(plan.id); setAmount(plan.minAmount.toString()); setError(""); }}
                  className={`bg-[#0d1117] rounded-2xl border-2 p-5 cursor-pointer transition-all ${isSelected ? "border-[#f59e0b] bg-[#f59e0b]/5" : "border-[#1f2937] hover:border-[#2d3748]"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[#9ca3af] text-xs font-bold uppercase tracking-wider">{tier}</p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase" style={{ backgroundColor: badge.color + "25", color: badge.color }}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-white font-bold text-base mb-1">{miner}</p>
                  <p className="text-[#9ca3af] text-xs mb-3 line-clamp-2">{plan.description}</p>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-[#9ca3af] text-sm">${formatMoney(plan.minAmount)}</span>
                    <span className="text-[#9ca3af]">→</span>
                    <span className="text-[#22c55e] font-bold text-sm">${formatMoney(plan.maxAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#9ca3af] mb-4">
                    <span className="flex items-center gap-1"><TrendingUp size={12} className="text-[#f59e0b]" /> {plan.returnRate}% return</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {plan.durationDays} days</span>
                  </div>
                  <button data-testid={`btn-select-plan-${plan.id}`}
                    className={`w-full font-bold py-3 rounded-xl text-sm transition-all ${isSelected ? "gold-gradient text-[#0a0f1e]" : "bg-[#1a2235] border border-[#2d3748] text-white hover:bg-[#1f2d45]"}`}>
                    {isSelected ? "Selected" : "Activate & Deposit"}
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
              const plan = plans?.find(p => p.id === selectedPlan);
              return plan ? (
                <>
                  <p className="text-[#9ca3af] text-sm mb-4">Plan: <span className="text-white font-semibold">{plan.name}</span> · {plan.returnRate}% return over {plan.durationDays} days</p>
                  <label className="block text-[#9ca3af] text-sm mb-2 font-medium">Investment Amount (USD)</label>
                  <div className="flex gap-3 mb-4">
                    <input data-testid="input-invest-amount"
                      type="number" value={amount} onChange={e => { setAmount(e.target.value); setError(""); }}
                      placeholder={`Min $${plan.minAmount}`}
                      className="flex-1 bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]" />
                    <button onClick={() => setAmount(balance.toString())} className="px-3 text-[#f59e0b] text-xs font-bold border border-[#f59e0b]/30 rounded-xl hover:bg-[#f59e0b]/10 transition-colors">MAX</button>
                  </div>
                  {amount && !isNaN(parseFloat(amount)) && (
                    <div className="bg-[#111827] rounded-xl p-3 mb-4 text-sm">
                      <div className="flex justify-between text-[#9ca3af] mb-1.5">
                        <span>Expected return</span>
                        <span className="text-[#22c55e] font-semibold">${formatMoney(parseFloat(amount) * (1 + plan.returnRate / 100))}</span>
                      </div>
                      <div className="flex justify-between text-[#9ca3af]">
                        <span>Duration</span>
                        <span className="text-white">{plan.durationDays} days</span>
                      </div>
                    </div>
                  )}
                  {error && <p className="text-[#ef4444] text-sm mb-3">{error}</p>}
                  <button data-testid="btn-confirm-invest"
                    onClick={handleInvest}
                    disabled={createInvestment.isPending}
                    className="w-full gold-gradient text-[#0a0f1e] font-bold py-3.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50">
                    {createInvestment.isPending ? "Processing..." : "Confirm Investment"}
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
