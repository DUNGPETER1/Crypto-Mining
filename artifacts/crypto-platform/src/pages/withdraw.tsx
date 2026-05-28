import { useState } from "react";
import { CheckCircle, ArrowUpCircle, AlertCircle } from "lucide-react";
import { useCreateTransaction, useGetPortfolio, getGetMyTransactionsQueryKey, getGetPortfolioQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

export default function WithdrawPage() {
  const { t } = useTranslation();
  const [amount, setAmount] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const createTransaction = useCreateTransaction();
  const qc = useQueryClient();
  const { data: portfolio } = useGetPortfolio();

  const balance = portfolio?.totalBalance ?? 0;

  const handleWithdraw = () => {
    setError("");
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0) {
      setError(t("common_err_amount"));
      return;
    }
    if (!walletAddress.trim()) {
      setError(t("wd_err_wallet"));
      return;
    }
    if (amt > balance) {
      setError(t("wd_err_balance"));
      return;
    }
    createTransaction.mutate(
      { data: { type: "withdrawal", amount: amt, walletAddress, notes: notes || null } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetMyTransactionsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
          toast.success(t("wd_success_title"), { description: t("wd_success_desc") });
          setSuccess(true);
        },
        onError: () => {
          toast.error("Failed to submit withdrawal. Please try again.");
        },
      }
    );
  };

  if (success) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="w-20 h-20 rounded-full bg-[#f59e0b]/20 flex items-center justify-center mb-5">
            <CheckCircle size={40} className="text-[#f59e0b]" />
          </div>
          <h2 className="text-white text-2xl font-bold mb-2">{t("wd_success_title")}</h2>
          <p className="text-[#9ca3af] mb-2">{t("wd_success_desc")}</p>
          <p className="text-[#6b7280] text-sm mb-8">{t("wd_success_note")}</p>
          <button data-testid="btn-back-from-withdraw" onClick={() => { setSuccess(false); setAmount(""); setWalletAddress(""); setNotes(""); }}
            className="gold-gradient text-[#0a0f1e] font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-opacity">
            {t("wd_another")}
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-md space-y-5">
        <div>
          <h1 className="text-white text-2xl font-bold">{t("wd_title")}</h1>
          <p className="text-[#9ca3af] text-sm mt-1">{t("wd_sub")}</p>
        </div>

        {/* Balance */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4 flex items-center justify-between">
          <div>
            <p className="text-[#9ca3af] text-xs">{t("common_balance")}</p>
            <p data-testid="withdraw-balance" className="text-white font-bold text-xl">${formatMoney(balance)}</p>
          </div>
          <ArrowUpCircle size={22} className="text-[#ef4444]" />
        </div>

        {/* Warning */}
        <div className="bg-[#f59e0b]/10 border border-[#f59e0b]/30 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-[#f59e0b] flex-shrink-0 mt-0.5" />
          <p className="text-[#f59e0b] text-sm">{t("wd_warn")}</p>
        </div>

        {/* Form */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5 space-y-4">
          <div>
            <label className="block text-[#9ca3af] text-sm font-medium mb-2">{t("common_amount")}</label>
            <div className="flex gap-3">
              <input data-testid="input-withdraw-amount"
                type="number" value={amount} onChange={e => { setAmount(e.target.value); setError(""); }}
                placeholder={t("common_enter_amount")}
                className="flex-1 bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]" />
              <button onClick={() => setAmount(balance.toString())}
                className="px-3 text-[#f59e0b] text-xs font-bold border border-[#f59e0b]/30 rounded-xl hover:bg-[#f59e0b]/10 transition-colors">{t("common_max")}</button>
            </div>
          </div>
          <div>
            <label className="block text-[#9ca3af] text-sm font-medium mb-2">{t("wd_wallet_label")}</label>
            <input data-testid="input-withdraw-wallet"
              type="text" value={walletAddress} onChange={e => { setWalletAddress(e.target.value); setError(""); }}
              placeholder={t("wd_wallet_ph")}
              className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]" />
          </div>
          <div>
            <label className="block text-[#9ca3af] text-sm font-medium mb-2">{t("common_notes")}</label>
            <textarea data-testid="input-withdraw-notes"
              value={notes} onChange={e => setNotes(e.target.value)}
              placeholder={t("common_notes_ph")}
              rows={2}
              className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b] resize-none" />
          </div>
          {error && <p className="text-[#ef4444] text-sm">{error}</p>}
          <button data-testid="btn-submit-withdraw"
            onClick={handleWithdraw}
            disabled={createTransaction.isPending}
            className="w-full gold-gradient text-[#0a0f1e] font-bold py-4 rounded-2xl text-base hover:opacity-90 transition-opacity disabled:opacity-50">
            {createTransaction.isPending ? t("common_submitting") : t("wd_submit")}
          </button>
          <p className="text-[#6b7280] text-xs text-center">{t("wd_footer")}</p>
        </div>
      </div>
    </AppLayout>
  );
}
