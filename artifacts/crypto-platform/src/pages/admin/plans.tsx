import { useState } from "react";
import { Plus, Pencil, Trash2, TrendingUp, Clock, CheckCircle, XCircle } from "lucide-react";
import {
  useGetAdminPlans,
  useCreateAdminPlan,
  useUpdateAdminPlan,
  useDeleteAdminPlan,
  getGetAdminPlansQueryKey,
  getGetInvestmentPlansQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/AppLayout";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(n);
}

const EMPTY_FORM = { name: "", description: "", minAmount: "", maxAmount: "", returnRate: "", durationDays: "1", isActive: true };

export default function AdminPlans() {
  const { data: plans, isLoading } = useGetAdminPlans();
  const createPlan = useCreateAdminPlan();
  const updatePlan = useUpdateAdminPlan();
  const deletePlan = useDeleteAdminPlan();
  const qc = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getGetAdminPlansQueryKey() });
    qc.invalidateQueries({ queryKey: getGetInvestmentPlansQueryKey() });
  };

  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); setShowForm(false); setError(""); };

  const handleEdit = (plan: any) => {
    setForm({
      name: plan.name,
      description: plan.description || "",
      minAmount: plan.minAmount.toString(),
      maxAmount: plan.maxAmount.toString(),
      returnRate: plan.returnRate.toString(),
      durationDays: plan.durationDays.toString(),
      isActive: plan.isActive,
    });
    setEditId(plan.id);
    setShowForm(true);
    setError("");
  };

  const handleSubmit = () => {
    setError("");
    if (!form.name || !form.minAmount || !form.maxAmount || !form.returnRate || !form.durationDays) {
      setError("All fields are required");
      return;
    }
    const data = {
      name: form.name,
      description: form.description,
      minAmount: parseFloat(form.minAmount),
      maxAmount: parseFloat(form.maxAmount),
      returnRate: parseFloat(form.returnRate),
      durationDays: parseInt(form.durationDays),
      isActive: form.isActive,
    };

    if (editId) {
      updatePlan.mutate({ params: { planId: editId }, data }, {
        onSuccess: () => { invalidate(); resetForm(); },
        onError: () => setError("Failed to update plan"),
      });
    } else {
      createPlan.mutate({ data }, {
        onSuccess: () => { invalidate(); resetForm(); },
        onError: () => setError("Failed to create plan"),
      });
    }
  };

  const handleDelete = (planId: number) => {
    if (!confirm("Delete this mining plan?")) return;
    deletePlan.mutate({ params: { planId } }, {
      onSuccess: () => invalidate(),
    });
  };

  const field = (key: keyof typeof EMPTY_FORM, label: string, type = "text", placeholder = "") => (
    <div>
      <label className="block text-[#9ca3af] text-xs font-medium mb-1.5">{label}</label>
      <input
        type={type}
        value={form[key] as string}
        onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
        placeholder={placeholder}
        data-testid={`input-plan-${key}`}
        className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-3 py-2.5 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
      />
    </div>
  );

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white text-2xl font-bold">Mining Plans</h1>
            <p className="text-[#9ca3af] text-sm mt-1">Manage investment plan tiers</p>
          </div>
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            data-testid="btn-add-plan"
            className="flex items-center gap-2 gold-gradient text-[#0a0f1e] font-bold px-4 py-2.5 rounded-xl text-sm hover:opacity-90 transition-opacity">
            <Plus size={16} /> Add Plan
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-[#0d1117] rounded-2xl border border-[#f59e0b]/30 p-5 space-y-4">
            <h3 className="text-white font-bold text-lg">{editId ? "Edit Plan" : "New Mining Plan"}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">{field("name", "Plan Name", "text", "e.g. 1st Floor")}</div>
              <div className="col-span-2">{field("description", "Description", "text", "Brief description of this plan")}</div>
              {field("minAmount", "Min Amount ($)", "number", "60")}
              {field("maxAmount", "Max Return ($)", "number", "160")}
              {field("returnRate", "Return Rate (%)", "number", "166.67")}
              {field("durationDays", "Duration (days)", "number", "1")}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setForm(prev => ({ ...prev, isActive: !prev.isActive }))}
                data-testid="toggle-plan-active"
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold border transition-colors ${form.isActive ? "bg-[#22c55e]/15 text-[#22c55e] border-[#22c55e]/30" : "bg-[#ef4444]/15 text-[#ef4444] border-[#ef4444]/30"}`}>
                {form.isActive ? <><CheckCircle size={14} /> Active</> : <><XCircle size={14} /> Inactive</>}
              </button>
            </div>
            {error && <p className="text-[#ef4444] text-sm">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={handleSubmit}
                disabled={createPlan.isPending || updatePlan.isPending}
                data-testid="btn-save-plan"
                className="flex-1 gold-gradient text-[#0a0f1e] font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50">
                {(createPlan.isPending || updatePlan.isPending) ? "Saving..." : editId ? "Update Plan" : "Create Plan"}
              </button>
              <button onClick={resetForm}
                className="px-4 py-3 bg-[#1a2235] border border-[#2d3748] text-[#9ca3af] font-semibold rounded-xl text-sm hover:bg-[#1f2d45] transition-colors">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Plans list */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[1,2,3,4].map(i => <div key={i} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] h-40 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {plans?.map((plan) => (
              <div key={plan.id} data-testid={`plan-row-${plan.id}`}
                className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-white font-bold">{plan.name}</h3>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${plan.isActive ? "bg-[#22c55e]/20 text-[#22c55e]" : "bg-[#6b7280]/20 text-[#6b7280]"}`}>
                        {plan.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-[#9ca3af] text-xs mt-0.5 line-clamp-2">{plan.description}</p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0 ml-2">
                    <button onClick={() => handleEdit(plan)}
                      data-testid={`btn-edit-plan-${plan.id}`}
                      className="w-8 h-8 rounded-lg bg-[#1a2235] border border-[#2d3748] flex items-center justify-center text-[#9ca3af] hover:text-[#f59e0b] hover:border-[#f59e0b]/30 transition-colors">
                      <Pencil size={13} />
                    </button>
                    <button onClick={() => handleDelete(plan.id)}
                      data-testid={`btn-delete-plan-${plan.id}`}
                      className="w-8 h-8 rounded-lg bg-[#1a2235] border border-[#2d3748] flex items-center justify-center text-[#9ca3af] hover:text-[#ef4444] hover:border-[#ef4444]/30 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#111827] rounded-xl p-2 text-center">
                    <p className="text-[#9ca3af] text-[10px] mb-0.5">Min → Max</p>
                    <p className="text-[#22c55e] font-bold text-xs">${plan.minAmount} → ${plan.maxAmount}</p>
                  </div>
                  <div className="bg-[#111827] rounded-xl p-2 text-center">
                    <p className="text-[#9ca3af] text-[10px] mb-0.5">Return</p>
                    <p className="text-[#f59e0b] font-bold text-xs flex items-center justify-center gap-0.5"><TrendingUp size={10} />{plan.returnRate}%</p>
                  </div>
                  <div className="bg-[#111827] rounded-xl p-2 text-center">
                    <p className="text-[#9ca3af] text-[10px] mb-0.5">Duration</p>
                    <p className="text-white font-bold text-xs flex items-center justify-center gap-0.5"><Clock size={10} />{plan.durationDays}d</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
