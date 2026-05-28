import { ArrowDownCircle, ArrowUpCircle, Clock, CheckCircle, XCircle } from "lucide-react";
import { useGetMyTransactions } from "@workspace/api-client-react";
import { useTranslation } from "react-i18next";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function HistoryIcon({ size, className }: { size: number; className: string }) {
  return <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 .49-3.51"></path></svg>;
}

export default function TransactionsPage() {
  const { t } = useTranslation();
  const { data: transactions, isLoading } = useGetMyTransactions();

  const statusConfig = {
    pending:  { label: t("common_pending"),  color: "#f59e0b", bg: "#f59e0b20", icon: Clock },
    approved: { label: t("common_approved"), color: "#22c55e", bg: "#22c55e20", icon: CheckCircle },
    rejected: { label: t("common_rejected"), color: "#ef4444", bg: "#ef444420", icon: XCircle },
  };

  return (
    <AppLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-white text-2xl font-bold">{t("tx_title")}</h1>
          <p className="text-[#9ca3af] text-sm mt-1">{t("tx_sub")}</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-20 animate-pulse" />)}
          </div>
        ) : !transactions?.length ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-[#1a2235] flex items-center justify-center mb-4">
              <HistoryIcon size={28} className="text-[#6b7280]" />
            </div>
            <p className="text-white font-semibold mb-1">{t("tx_empty")}</p>
            <p className="text-[#9ca3af] text-sm">{t("tx_empty_desc")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => {
              const status = statusConfig[tx.status as keyof typeof statusConfig] ?? statusConfig.pending;
              const StatusIcon = status.icon;
              const typeLabel = tx.type === "deposit" ? t("common_deposit") : t("common_withdrawal");
              return (
                <div key={tx.id} data-testid={`tx-${tx.id}`}
                  className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4 flex items-center gap-4">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${tx.type === "deposit" ? "bg-[#22c55e]/15" : "bg-[#ef4444]/15"}`}>
                    {tx.type === "deposit"
                      ? <ArrowDownCircle size={22} className="text-[#22c55e]" />
                      : <ArrowUpCircle size={22} className="text-[#ef4444]" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm">{typeLabel}</p>
                    <p className="text-[#6b7280] text-xs mt-0.5 truncate">{formatDate(tx.createdAt)}</p>
                    {tx.walletAddress && <p className="text-[#6b7280] text-xs truncate">{tx.walletAddress}</p>}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`font-bold text-sm ${tx.type === "deposit" ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                      {tx.type === "deposit" ? "+" : "-"}${formatMoney(tx.amount)}
                    </p>
                    <div className="flex items-center gap-1 mt-1 justify-end">
                      <StatusIcon size={11} style={{ color: status.color }} />
                      <span className="text-[10px] font-semibold" style={{ color: status.color }}>{status.label}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
