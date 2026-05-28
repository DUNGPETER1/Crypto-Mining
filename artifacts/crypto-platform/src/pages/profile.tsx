import { useState } from "react";
import { useUser } from "@clerk/react";
import { Copy, CheckCircle, Star, TrendingUp, Cpu, Calendar, Mail, Shield, ChevronRight } from "lucide-react";
import { useGetPortfolio, useGetMyInvestments, useGetMe } from "@workspace/api-client-react";
import AppLayout from "@/components/layout/AppLayout";
import { useTranslation } from "react-i18next";

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

const LEVELS = [
  { key: "prof_level_bronze",   color: "#cd7f32", bg: "#cd7f3220", min: 0,      max: 500,   emoji: "🥉" },
  { key: "prof_level_silver",   color: "#c0c0c0", bg: "#c0c0c020", min: 500,    max: 2000,  emoji: "🥈" },
  { key: "prof_level_gold",     color: "#f59e0b", bg: "#f59e0b20", min: 2000,   max: 10000, emoji: "🥇" },
  { key: "prof_level_platinum", color: "#e5e4e2", bg: "#e5e4e220", min: 10000,  max: 50000, emoji: "💎" },
  { key: "prof_level_diamond",  color: "#b9f2ff", bg: "#b9f2ff20", min: 50000,  max: Infinity, emoji: "💠" },
];

function getLevel(totalInvested: number) {
  return LEVELS.find(l => totalInvested >= l.min && totalInvested < l.max) ?? LEVELS[0];
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user } = useUser();
  const { data: portfolio } = useGetPortfolio();
  const { data: myInvestments } = useGetMyInvestments();
  const { data: dbUser } = useGetMe();
  const [copied, setCopied] = useState(false);

  const totalInvested = portfolio?.totalInvested ?? 0;
  const totalEarned   = portfolio?.totalEarnings ?? 0;
  const balance       = portfolio?.totalBalance ?? 0;
  const activePlans   = (myInvestments ?? []).filter(i => i.status === "active").length;

  const level = getLevel(totalInvested);
  const nextLevel = LEVELS[LEVELS.indexOf(level) + 1];
  const progressToNext = nextLevel
    ? Math.min(100, ((totalInvested - level.min) / (nextLevel.min - level.min)) * 100)
    : 100;

  const referralCode = `CM-${(user?.id ?? "").slice(-8).toUpperCase()}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const initials = (user?.firstName?.[0] ?? user?.username?.[0] ?? user?.emailAddresses?.[0]?.emailAddress?.[0] ?? "U").toUpperCase();
  const displayName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.firstName || dbUser?.username || user?.username || "User";
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "—";

  const stats = [
    { label: t("prof_total_earned"),   value: `$${formatMoney(totalEarned)}`,   color: "#22c55e",  icon: TrendingUp },
    { label: t("prof_total_invested"), value: `$${formatMoney(totalInvested)}`, color: "#f59e0b",  icon: Cpu },
    { label: t("common_balance"),      value: `$${formatMoney(balance)}`,       color: "#3b82f6",  icon: Star },
    { label: t("prof_active_plans"),   value: String(activePlans),              color: "#8b5cf6",  icon: ChevronRight },
  ];

  return (
    <AppLayout>
      <div className="space-y-5 max-w-md">
        {/* Avatar + name */}
        <div className="bg-gradient-to-br from-[#111827] to-[#0d1117] rounded-2xl border border-[#1f2937] p-6 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${level.color}, transparent)` }} />
          <div className="w-20 h-20 rounded-full mx-auto mb-3 flex items-center justify-center text-3xl font-extrabold border-4"
            style={{ backgroundColor: level.bg, borderColor: level.color, color: level.color }}>
            {initials}
          </div>
          <h2 className="text-white text-xl font-extrabold mb-0.5">{displayName}</h2>
          <p className="text-[#6b7280] text-xs">{user?.emailAddresses?.[0]?.emailAddress}</p>
          {dbUser?.role === "admin" && (
            <span className="inline-flex items-center gap-1 bg-[#f59e0b]/15 text-[#f59e0b] text-xs font-bold px-2 py-0.5 rounded-full mt-2">
              <Shield size={10} /> Admin
            </span>
          )}
        </div>

        {/* Account Level */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5">
          <p className="text-[#6b7280] text-xs uppercase tracking-wider font-semibold mb-3">{t("prof_level")}</p>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: level.bg }}>
              {level.emoji}
            </div>
            <div>
              <p className="text-white font-extrabold text-lg" style={{ color: level.color }}>{t(level.key)}</p>
              {nextLevel && (
                <p className="text-[#6b7280] text-xs">
                  ${formatMoney(nextLevel.min - totalInvested)} {t("prof_next_level")}
                </p>
              )}
            </div>
          </div>
          {nextLevel && (
            <div>
              <div className="flex justify-between text-[10px] text-[#6b7280] mb-1">
                <span style={{ color: level.color }}>{t(level.key)}</span>
                <span>{t(nextLevel.key)}</span>
              </div>
              <div className="h-2 bg-[#1f2937] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressToNext}%`, backgroundColor: level.color }} />
              </div>
            </div>
          )}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map(({ label, value, color, icon: Icon }) => (
            <div key={label} className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: color + "20" }}>
                  <Icon size={13} style={{ color }} />
                </div>
                <p className="text-[#6b7280] text-[10px] font-medium leading-tight">{label}</p>
              </div>
              <p className="text-white font-bold text-lg" style={{ color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Referral Code */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5">
          <div className="flex items-center gap-2 mb-1">
            <Star size={15} className="text-[#f59e0b]" />
            <p className="text-white font-bold">{t("prof_referral_title")}</p>
          </div>
          <p className="text-[#6b7280] text-xs mb-4">{t("prof_referral_desc")}</p>
          <div className="flex items-center gap-3 bg-[#111827] rounded-xl px-4 py-3 border border-[#1f2937]">
            <p className="flex-1 text-[#f59e0b] font-mono font-bold text-lg tracking-widest">{referralCode}</p>
            <button onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-all"
              style={{ color: copied ? "#22c55e" : "#f59e0b", borderColor: copied ? "#22c55e50" : "#f59e0b50", backgroundColor: copied ? "#22c55e10" : "#f59e0b10" }}>
              {copied ? <><CheckCircle size={12} /> {t("prof_copied")}</> : <><Copy size={12} /> {t("prof_copy")}</>}
            </button>
          </div>
        </div>

        {/* Account Info */}
        <div className="bg-[#0d1117] rounded-2xl border border-[#1f2937] p-5">
          <p className="text-[#6b7280] text-xs uppercase tracking-wider font-semibold mb-3">{t("prof_account_info")}</p>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#9ca3af]">
                <Mail size={13} />
                <span className="text-xs">{t("prof_email")}</span>
              </div>
              <span className="text-white text-xs font-medium truncate max-w-[180px]">{user?.emailAddresses?.[0]?.emailAddress}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#9ca3af]">
                <Shield size={13} />
                <span className="text-xs">{t("prof_role")}</span>
              </div>
              <span className="text-white text-xs font-medium capitalize">{dbUser?.role ?? "member"}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#9ca3af]">
                <Calendar size={13} />
                <span className="text-xs">{t("prof_member_since")}</span>
              </div>
              <span className="text-white text-xs font-medium">{memberSince}</span>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
