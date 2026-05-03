import { useState } from "react";
import { CheckCircle, XCircle, Clock, ArrowDownCircle, ArrowUpCircle, Filter } from "lucide-react";
import {
  useGetAdminTransactions,
  useUpdateAdminTransaction,
  getGetAdminTransactionsQueryKey,
  getGetAdminStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}
function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const statusConfig = {
  pending: { label: "Pending", color: "#f59e0b", bg: "#f59e0b20", icon: Clock },
  approved: { label: "Approved", color: "#22c55e", bg: "#22c55e20", icon: CheckCircle },
  rejected: { label: "Rejected", color: "#ef4444", bg: "#ef444420", icon: XCircle },
};

type FilterType = "all" | "pending" | "approved" | "rejected";

export default function AdminTransactions() {
  const { data: transactions, isLoading } = useGetAdminTransactions();
  const updateTx = useUpdateAdminTransaction();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<FilterType>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "deposit" | "withdrawal">("all");

  const handleAction = (txId: number, status: "approved" | "rejected") => {
    updateTx.mutate({ params: { transactionId: txId }, data: { status } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminTransactionsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
      },
    });
  };

  const filtered = (transactions ?? []).filter(tx => {
    const statusMatch = filter === "all" || tx.status === filter;
    const typeMatch = typeFilter === "all" || tx.type === typeFilter;
    return statusMatch && typeMatch;
  });

  return (
    <AppLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-white text-2xl font-bold">All Transactions</h1>
          <p className="text-[#9ca3af] text-sm mt-1">{filtered.length} transactions</p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {(["all", "pending", "approved", "rejected"] as FilterType[]).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              data-testid={`filter-${f}`}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${filter === f ? "gold-gradient text-[#0a0f1e]" : "bg-[#1a2235] border border-[#2d3748] text-[#9ca3af] hover:text-white"}`}>
              {f}
            </button>
          ))}
          <div className="ml-2 flex gap-2">
            {(["all", "deposit", "withdrawal"] as const).map(t => (
              <button key={t} onClick={() => setTypeFilter(t)}
                data-testid={`type-filter-${t}`}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${typeFilter === t ? "bg-[#1f2937] text-white border border-[#374151]" : "text-[#6b7280] hover:text-[#9ca3af]"}`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-24 animate-pulse" />)}
          </div>
        ) : !filtered.length ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Filter size={32} className="text-[#6b7280] mb-3" />
            <p className="text-white font-medium">No transactions found</p>
            <p className="text-[#6b7280] text-sm">Try changing your filters</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((tx) => {
              const status = statusConfig[tx.status as keyof typeof statusConfig];
              const StatusIcon = status.icon;
              return (
                <div key={tx.id} data-testid={`admin-tx-${tx.id}`}
                  className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${tx.type === "deposit" ? "bg-[#22c55e]/15" : "bg-[#f59e0b]/15"}`}>
                      {tx.type === "deposit"
                        ? <ArrowDownCircle size={18} className="text-[#22c55e]" />
                        : <ArrowUpCircle size={18} className="text-[#f59e0b]" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <p className="text-white font-semibold text-sm">{tx.username}</p>
                          <p className="text-[#9ca3af] text-xs capitalize">{tx.type} · {formatDate(tx.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold text-base ${tx.type === "deposit" ? "text-[#22c55e]" : "text-[#f59e0b]"}`}>
                            {tx.type === "deposit" ? "+" : "-"}${formatMoney(tx.amount)}
                          </p>
                          <div className="flex items-center gap-1 justify-end mt-0.5">
                            <StatusIcon size={11} style={{ color: status.color }} />
                            <span className="text-[10px] font-semibold" style={{ color: status.color }}>{status.label}</span>
                          </div>
                        </div>
                      </div>
                      {tx.walletAddress && (
                        <p className="text-[#6b7280] text-xs mt-1 truncate">Wallet: {tx.walletAddress}</p>
                      )}
                      {tx.notes && <p className="text-[#6b7280] text-xs mt-0.5">{tx.notes}</p>}
                      {tx.status === "pending" && (
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => handleAction(tx.id, "approved")}
                            disabled={updateTx.isPending}
                            data-testid={`btn-approve-${tx.id}`}
                            className="flex items-center gap-1 bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30 px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-[#22c55e]/25 transition-colors disabled:opacity-50">
                            <CheckCircle size={12} /> Approve
                          </button>
                          <button
                            onClick={() => handleAction(tx.id, "rejected")}
                            disabled={updateTx.isPending}
                            data-testid={`btn-reject-${tx.id}`}
                            className="flex items-center gap-1 bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30 px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-[#ef4444]/25 transition-colors disabled:opacity-50">
                            <XCircle size={12} /> Reject
                          </button>
                        </div>
                      )}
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
