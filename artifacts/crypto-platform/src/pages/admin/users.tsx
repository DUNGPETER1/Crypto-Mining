import { useState } from "react";
import { Users, Shield, Ban, DollarSign, ChevronDown, ChevronUp, CheckCircle } from "lucide-react";
import {
  useGetAdminUsers,
  useUpdateAdminUser,
  getGetAdminUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

export default function AdminUsers() {
  const { data: users, isLoading } = useGetAdminUsers();
  const updateUser = useUpdateAdminUser();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [balanceEdit, setBalanceEdit] = useState<Record<number, string>>({});

  const toggle = (id: number) => setExpanded(expanded === id ? null : id);

  const handleUpdate = (userId: number, updates: Record<string, any>) => {
    updateUser.mutate({ params: { userId }, data: updates }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() }),
    });
  };

  const handleBalanceUpdate = (userId: number) => {
    const val = parseFloat(balanceEdit[userId] ?? "");
    if (!isNaN(val) && val >= 0) {
      handleUpdate(userId, { balance: val });
      setBalanceEdit(prev => ({ ...prev, [userId]: "" }));
    }
  };

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white text-2xl font-bold">Manage Users</h1>
            <p className="text-[#9ca3af] text-sm mt-1">{users?.length ?? 0} total members</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-20 animate-pulse" />)}
          </div>
        ) : !users?.length ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Users size={32} className="text-[#6b7280] mb-3" />
            <p className="text-white font-medium">No users yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {users.map((user) => (
              <div key={user.id} data-testid={`user-row-${user.id}`}
                className="bg-[#0d1117] rounded-2xl border border-[#1f2937] overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-4 cursor-pointer" onClick={() => toggle(user.id)}>
                  <div className="w-10 h-10 rounded-full bg-[#f59e0b]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#f59e0b] font-bold text-sm">{user.username[0]?.toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-white font-semibold text-sm">{user.username}</p>
                      {user.role === "admin" && (
                        <span className="bg-[#f59e0b]/20 text-[#f59e0b] text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">Admin</span>
                      )}
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${user.status === "active" ? "bg-[#22c55e]/20 text-[#22c55e]" : "bg-[#ef4444]/20 text-[#ef4444]"}`}>
                        {user.status}
                      </span>
                    </div>
                    <p className="text-[#6b7280] text-xs truncate">{user.email}</p>
                  </div>
                  <div className="text-right flex-shrink-0 mr-2">
                    <p className="text-white font-bold text-sm">${formatMoney(user.balance)}</p>
                    <p className="text-[#9ca3af] text-xs">{user.investmentCount} investments</p>
                  </div>
                  {expanded === user.id ? <ChevronUp size={16} className="text-[#6b7280]" /> : <ChevronDown size={16} className="text-[#6b7280]" />}
                </div>

                {expanded === user.id && (
                  <div className="border-t border-[#1f2937] px-4 py-4 space-y-4">
                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-2 w-full">
                      <div className="bg-[#111827] rounded-xl p-3 text-center">
                        <p className="text-[#9ca3af] text-xs mb-1">Balance</p>
                        <p className="text-white font-bold text-sm">${formatMoney(user.balance)}</p>
                      </div>
                      <div className="bg-[#111827] rounded-xl p-3 text-center">
                        <p className="text-[#9ca3af] text-xs mb-1">Invested</p>
                        <p className="text-white font-bold text-sm">${formatMoney(user.totalInvested)}</p>
                      </div>
                      <div className="bg-[#111827] rounded-xl p-3 text-center">
                        <p className="text-[#9ca3af] text-xs mb-1">Earnings</p>
                        <p className="text-[#22c55e] font-bold text-sm">${formatMoney(user.totalEarnings)}</p>
                      </div>
                    </div>

                    {/* Balance adjustment */}
                    <div>
                      <p className="text-[#9ca3af] text-xs font-medium mb-2">Adjust Balance</p>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={balanceEdit[user.id] ?? ""}
                          onChange={e => setBalanceEdit(prev => ({ ...prev, [user.id]: e.target.value }))}
                          placeholder={`Current: $${formatMoney(user.balance)}`}
                          className="flex-1 bg-[#1a2235] border border-[#2d3748] rounded-xl px-3 py-2 text-white text-sm focus:border-[#f59e0b] focus:outline-none"
                          data-testid={`input-balance-${user.id}`}
                        />
                        <button
                          onClick={() => handleBalanceUpdate(user.id)}
                          disabled={updateUser.isPending}
                          data-testid={`btn-update-balance-${user.id}`}
                          className="bg-[#f59e0b]/20 text-[#f59e0b] border border-[#f59e0b]/30 px-3 py-2 rounded-xl text-xs font-bold hover:bg-[#f59e0b]/30 transition-colors disabled:opacity-50">
                          <DollarSign size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2">
                      {user.role !== "admin" && (
                        <button
                          onClick={() => handleUpdate(user.id, { role: "admin" })}
                          disabled={updateUser.isPending}
                          data-testid={`btn-make-admin-${user.id}`}
                          className="flex items-center gap-1 bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#f59e0b]/25 transition-colors disabled:opacity-50">
                          <Shield size={12} /> Make Admin
                        </button>
                      )}
                      {user.role === "admin" && (
                        <button
                          onClick={() => handleUpdate(user.id, { role: "member" })}
                          disabled={updateUser.isPending}
                          data-testid={`btn-remove-admin-${user.id}`}
                          className="flex items-center gap-1 bg-[#6b7280]/15 text-[#9ca3af] border border-[#6b7280]/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#6b7280]/25 transition-colors disabled:opacity-50">
                          <Shield size={12} /> Remove Admin
                        </button>
                      )}
                      {user.status === "active" ? (
                        <button
                          onClick={() => handleUpdate(user.id, { status: "suspended" })}
                          disabled={updateUser.isPending}
                          data-testid={`btn-suspend-${user.id}`}
                          className="flex items-center gap-1 bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#ef4444]/25 transition-colors disabled:opacity-50">
                          <Ban size={12} /> Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() => handleUpdate(user.id, { status: "active" })}
                          disabled={updateUser.isPending}
                          data-testid={`btn-activate-${user.id}`}
                          className="flex items-center gap-1 bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/30 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#22c55e]/25 transition-colors disabled:opacity-50">
                          <CheckCircle size={12} /> Activate
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
