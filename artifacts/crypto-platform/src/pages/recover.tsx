import { useState } from "react";
import { useSignIn } from "@clerk/react";
import { useLocation } from "wouter";
import { Mail, ArrowLeft, CheckCircle, ShieldAlert } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const clerkSignIn = useSignIn() as any;
  const signIn = clerkSignIn?.signIn;
  const isLoaded = clerkSignIn?.isLoaded ?? true;
  const [, setLocation] = useLocation();

  const handleSendCode = async () => {
    if (!email.trim()) { setError("Please enter your email address"); return; }
    if (!isLoaded) return;
    setError("");
    setLoading(true);
    try {
      await signIn?.create({ strategy: "reset_password_email_code", identifier: email.trim() } as any);
      setStep("code");
    } catch (err: any) {
      setError(err?.errors?.[0]?.message || "Could not find account. Please check your email.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!code.trim() || !newPassword.trim()) { setError("Please fill in all fields"); return; }
    if (newPassword.length < 8) { setError("Password must be at least 8 characters"); return; }
    if (!isLoaded) return;
    setError("");
    setLoading(true);
    try {
      const result = await signIn?.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: code.trim(),
        password: newPassword,
      } as any);
      if (result.status === "complete") {
        setStep("done");
      } else {
        setError("Verification failed. Please try again.");
      }
    } catch (err: any) {
      setError(err?.errors?.[0]?.message || "Invalid code or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{
      background: "linear-gradient(180deg, #1a2a1a 0%, #0d1117 40%, #0a0f1e 100%)"
    }}>
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#f59e0b]/20 mb-4">
            <ShieldAlert size={32} className="text-[#f59e0b]" />
          </div>
          <h1 className="text-white text-2xl font-bold">Account Recovery</h1>
          <p className="text-[#9ca3af] text-sm mt-1">Reset your password via email verification</p>
        </div>

        <div className="bg-[#111827] rounded-2xl border border-[#1f2937] p-6">
          {step === "email" && (
            <>
              <div className="flex items-center gap-2 mb-5">
                <Mail size={18} className="text-[#f59e0b]" />
                <h2 className="text-white font-semibold">Enter Your Email</h2>
              </div>
              <p className="text-[#9ca3af] text-sm mb-5">
                Enter the email address linked to your account. We'll send a recovery code to reset your password.
              </p>
              <label className="block text-[#9ca3af] text-sm font-medium mb-2">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(""); }}
                placeholder="your@email.com"
                className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b] mb-4"
              />
              {error && <p className="text-[#ef4444] text-sm mb-3">{error}</p>}
              <button
                onClick={handleSendCode}
                disabled={loading}
                className="w-full gold-gradient text-[#0a0f1e] font-bold py-3.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 mb-3"
              >
                {loading ? "Sending..." : "Send Recovery Code"}
              </button>
              <div className="bg-[#0d1117] rounded-xl p-4 mt-4">
                <p className="text-[#6b7280] text-xs font-semibold uppercase tracking-wide mb-2">Note for Google Sign-In Users</p>
                <p className="text-[#9ca3af] text-xs">
                  If you signed up using <span className="text-white font-semibold">Continue with Google</span>, use that button on the sign-in page instead. Google accounts don't use a password.
                </p>
              </div>
            </>
          )}

          {step === "code" && (
            <>
              <div className="flex items-center gap-2 mb-5">
                <CheckCircle size={18} className="text-[#22c55e]" />
                <h2 className="text-white font-semibold">Enter Recovery Code</h2>
              </div>
              <p className="text-[#9ca3af] text-sm mb-5">
                A 6-digit code was sent to <span className="text-white font-semibold">{email}</span>. Enter it below along with your new password.
              </p>
              <label className="block text-[#9ca3af] text-sm font-medium mb-2">Recovery Code</label>
              <input
                type="text"
                value={code}
                onChange={e => { setCode(e.target.value); setError(""); }}
                placeholder="6-digit code"
                maxLength={6}
                className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm font-mono tracking-widest focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b] mb-4"
              />
              <label className="block text-[#9ca3af] text-sm font-medium mb-2">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => { setNewPassword(e.target.value); setError(""); }}
                placeholder="Minimum 8 characters"
                className="w-full bg-[#1a2235] border border-[#2d3748] rounded-xl px-4 py-3 text-white text-sm focus:border-[#f59e0b] focus:outline-none focus:ring-1 focus:ring-[#f59e0b] mb-4"
              />
              {error && <p className="text-[#ef4444] text-sm mb-3">{error}</p>}
              <button
                onClick={handleReset}
                disabled={loading}
                className="w-full gold-gradient text-[#0a0f1e] font-bold py-3.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 mb-3"
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
              <button onClick={() => { setStep("email"); setError(""); }} className="w-full text-[#9ca3af] text-sm hover:text-white transition-colors">
                ← Try a different email
              </button>
            </>
          )}

          {step === "done" && (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-[#22c55e]/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-[#22c55e]" />
              </div>
              <h2 className="text-white text-xl font-bold mb-2">Password Reset!</h2>
              <p className="text-[#9ca3af] text-sm mb-6">Your password has been successfully updated. You can now sign in with your new password.</p>
              <button
                onClick={() => setLocation("/sign-in")}
                className="w-full gold-gradient text-[#0a0f1e] font-bold py-3.5 rounded-xl hover:opacity-90 transition-opacity"
              >
                Sign In Now
              </button>
            </div>
          )}
        </div>

        <div className="text-center mt-5">
          <button onClick={() => setLocation("/sign-in")}
            className="flex items-center gap-2 text-[#9ca3af] hover:text-white transition-colors text-sm mx-auto">
            <ArrowLeft size={14} />
            Back to Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
