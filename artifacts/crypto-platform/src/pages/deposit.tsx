import { useState } from "react";
import { CheckCircle, Copy, ArrowDownCircle } from "lucide-react";
import { useCreateTransaction, getGetMyTransactionsQueryKey, getGetPortfolioQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import AppLayout from "@/components/layout/AppLayout";

const WALLET_ADDRESS = "TRx9K8mNpQ1vLdEfGhJkLmNoPqRsTuVwX";

export default function DepositPage() {
  const { t } = useTranslation();
  const [amount, setAmount] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const createTransaction = useCreateTransaction();
  const qc = useQueryClient();

  const handleCopy = () => {
    navigator.clipboard.writeText(WALLET_ADDRESS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeposit = () => {
    setError("");
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0) {
      setError(t("common_err_amount"));
      return;
    }
    createTransaction.mutate(
      { data: { type: "deposit", amount: amt, walletAddress: walletAddress || null, notes: notes || null } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetMyTransactionsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
          toast.success(t("dep_success_title"), { description: t("dep_success_desc") });
          setSuccess(true);
        },
        onError: () => {
          toast.error("Failed to submit deposit. Please try again.");
        },
      }
    );
  };

  if (success) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="w-20 h-20 rounded-full bg-[#22c55e]/20 flex items-center justify-center mb-5">
            <CheckCircle size={40} className="text-[#22c55e]" />
          </div>
          <h2 className="text-white text-2xl font-bold mb-2">{t("dep_success_title")}</h2>
          <p className="text-[#9ca3af] mb-2">{t("dep_success_desc")}</p>
          <p className="text-[#6b7280] text-sm mb-8">{t("dep_success_note")}</p>
          <button data-testid="btn-back-from-deposit" onClick={() => { setSuccess(false); setAmount(""); setWalletAddress(""); setNotes(""); }}
            className="gold-gradient text-[#0a0f1e] font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-opacity">
            {t("dep_another")}
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-md space-y-5">
        <div>
          <h1 className="text-white text-2xl font-bold">{t("dep_title")}</h1>
          <p className="text-[#9ca3af] text-sm mt-1">{t("dep_sub")}</p>
        </div>

        {/* Platform wallet */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5">
          <div className="flex items-center gap-2 mb-3">
            <ArrowDownCircle size={18} className="text-[#22c55e]" />
            <h3 className="text-white font-semibold">{t("dep_send_to")}</h3>
          </div>
          <div className="bg-[#111827] rounded-xl p-3 flex items-center justify-between gap-2 mb-1">
            <p data-testid="wallet-address" className="text-[#f59e0b] text-xs font-mono break-all flex-1">{WALLET_ADDRESS}</p>
            <button data-testid="btn-copy-address" onClick={handleCopy}
              className="flex-shrink-0 text-[#9ca3af] hover:text-white transition-colors">
              {copied ? <CheckCircle size={16} className="text-[#22c55e]" /> : <Copy size={16} />}
            </button>
          </div>
          <p className="text-[#6b7280] text-xs">{t("dep_network_warn")}</p>
        </div>

        {/* Form */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5 space-y-4">
          <div>
            <label className="block text-[#9ca3af] text-sm font-medium mb-2">{t("common_amount")}</label>
            <input data-testid="input-deposit-amount"
              type="number" value={amount} onChange={e => { setAmount(e.target.value); setError(""); }}
              placeholder={t("common_enter_amount")}
              className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]" />
          </div>
          <div>
            <label className="block text-[#9ca3af] text-sm font-medium mb-2">{t("dep_wallet_label")}</label>
            <input data-testid="input-wallet-address"
              type="text" value={walletAddress} onChange={e => setWalletAddress(e.target.value)}
              placeholder={t("dep_wallet_ph")}
              className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]" />
          </div>
          <div>
            <label className="block text-[#9ca3af] text-sm font-medium mb-2">{t("common_notes")}</label>
            <textarea data-testid="input-deposit-notes"
              value={notes} onChange={e => setNotes(e.target.value)}
              placeholder={t("common_notes_ph")}
              rows={2}
              className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b] resize-none" />
          </div>
          {error && <p className="text-[#ef4444] text-sm">{error}</p>}
          <button data-testid="btn-submit-deposit"
            onClick={handleDeposit}
            disabled={createTransaction.isPending}
            className="w-full gold-gradient text-[#0a0f1e] font-bold py-4 rounded-2xl text-base hover:opacity-90 transition-opacity disabled:opacity-50">
            {createTransaction.isPending ? t("common_submitting") : t("dep_submit")}
          </button>
          <p className="text-[#6b7280] text-xs text-center">{t("dep_footer")}</p>
        </div>
      </div>
    </AppLayout>
  );
}
