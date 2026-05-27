import { Users, DollarSign, Clock, TrendingUp, CheckCircle, AlertCircle } from "lucide-react";
import { useGetAdminStats, useGetAdminTransactions, useUpdateAdminTransaction, getGetAdminTransactionsQueryKey, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const { data: transactions } = useGetAdminTransactions();
  const updateTx = useUpdateAdminTransaction();
  const qc = useQueryClient();

  const pending = transactions?.filter(t => t.status === "pending") ?? [];

  const handleAction = (txId: number, status: "approved" | "rejected") => {
    updateTx.mutate({ transactionId: txId, data: { status } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminTransactionsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
      },
    });
  };

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "#3b82f6", format: "number" },
    { label: "Active Users", value: stats?.activeUsers ?? 0, icon: Users, color: "#22c55e", format: "number" },
    { label: "Total Invested", value: stats?.totalInvested ?? 0, icon: DollarSign, color: "#f59e0b", format: "money" },
    { label: "Total Transactions", value: stats?.totalTransactions ?? 0, icon: TrendingUp, color: "#8b5cf6", format: "number" },
    { label: "Pending Deposits", value: stats?.pendingDeposits ?? 0, icon: Clock, color: "#f59e0b", format: "number" },
    { label: "Pending Withdrawals", value: stats?.pendingWithdrawals ?? 0, icon: Clock, color: "#ef4444", format: "number" },
    { label: "Platform Earnings", value: stats?.totalPlatformEarnings ?? 0, icon: TrendingUp, color: "#22c55e", format: "money" },
  ];

  const pendingDeposits = stats?.pendingDeposits ?? 0;
  const pendingWithdrawals = stats?.pendingWithdrawals ?? 0;
  const totalPending = pendingDeposits + pendingWithdrawals;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-white text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-[#9ca3af] text-sm mt-1">Platform overview and pending approvals</p>
        </div>

        {/* Pending notification alert */}
        {totalPending > 0 && (
          <div className="bg-[#f59e0b]/10 border border-[#f59e0b]/40 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#f59e0b]/20 flex items-center justify-center flex-shrink-0">
              <AlertCircle size={18} className="text-[#f59e0b]" />
            </div>
            <div className="flex-1">
              <p className="text-[#f59e0b] font-bold text-sm">Action Required</p>
              <p className="text-[#9ca3af] text-xs mt-0.5">
                <span className="text-white font-semibold">{totalPending} transaction{totalPending > 1 ? "s" : ""}</span> waiting for your approval
                {pendingDeposits > 0 && ` · ${pendingDeposits} deposit${pendingDeposits > 1 ? "s" : ""}`}
                {pendingWithdrawals > 0 && ` · ${pendingWithdrawals} withdrawal${pendingWithdrawals > 1 ? "s" : ""}`}
              </p>
            </div>
            <span className="bg-[#f59e0b] text-[#0a0f1e] text-xs font-extrabold w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
              {totalPending}
            </span>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 w-full">
          {statCards.map(({ label, value, icon: Icon, color, format }) => (
            <div key={label} data-testid={`stat-${label.toLowerCase().replace(/\s+/g,'-')}`}
              className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: color + "20" }}>
                  <Icon size={14} style={{ color }} />
                </div>
                <p className="text-[#6b7280] text-xs font-medium leading-tight">{label}</p>
              </div>
              <p className="text-white font-bold text-xl">
                {statsLoading ? "—" : format === "money" ? `$${formatMoney(Number(value))}` : value}
              </p>
            </div>
          ))}
        </div>

        {/* Pending transactions */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f2937]">
            <h2 className="text-white font-bold">Pending Approvals</h2>
            {pending.length > 0 && (
              <span className="bg-[#f59e0b]/20 text-[#f59e0b] text-xs font-bold px-2 py-0.5 rounded-full">{pending.length}</span>
            )}
          </div>
          {pending.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <CheckCircle size={32} className="text-[#22c55e] mb-3" />
              <p className="text-white font-medium">All caught up!</p>
              <p className="text-[#6b7280] text-sm">No pending transactions</p>
            </div>
          ) : (
            <div className="divide-y divide-[#1f2937]">
              {pending.map((tx) => (
                <div key={tx.id} data-testid={`admin-tx-${tx.id}`}
                  className="flex items-center gap-4 px-5 py-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${tx.type === "deposit" ? "bg-[#22c55e]/15" : "bg-[#f59e0b]/15"}`}>
                    <DollarSign size={18} className={tx.type === "deposit" ? "text-[#22c55e]" : "text-[#f59e0b]"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm">{tx.username}</p>
                    <p className="text-[#9ca3af] text-xs capitalize">{tx.type} · ${formatMoney(tx.amount)}</p>
                    {tx.walletAddress && <p className="text-[#6b7280] text-xs truncate">{tx.walletAddress}</p>}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button data-testid={`btn-approve-${tx.id}`}
                      onClick={() => handleAction(tx.id, "approved")}
                      disabled={updateTx.isPending}
                      className="flex items-center gap-1 bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#22c55e]/25 transition-colors disabled:opacity-50">
                      <CheckCircle size={12} /> Approve
                    </button>
                    <button data-testid={`btn-reject-${tx.id}`}
                      onClick={() => handleAction(tx.id, "rejected")}
                      disabled={updateTx.isPending}
                      className="flex items-center gap-1 bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#ef4444]/25 transition-colors disabled:opacity-50">
                      <AlertCircle size={12} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
