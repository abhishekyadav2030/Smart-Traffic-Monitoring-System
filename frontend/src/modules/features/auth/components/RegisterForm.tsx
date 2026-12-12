import { useState } from "react";

import { Input } from "@/ui/input";
import { Button } from "@/ui/button";
import { Eye, EyeOff, User, Lock, Mail, Phone, Car } from "lucide-react";
import { authConfig } from "@/config";

function Register({
  onRegisterSuccess,
  onToggleLogin,
}: {
  onRegisterSuccess?: () => void;
  onToggleLogin?: () => void;
}) {
  // Form states
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters!");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch(authConfig.REGISTER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          email,
          phone_number: phone,
          password,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        onRegisterSuccess?.();
        onToggleLogin?.();
      } else {
        setError(data.detail || "Account registration failed!");
      }
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-transparent px-4 py-10">
      <div className="w-full max-w-lg space-y-7">
        <div className="text-center space-y-4">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Smart Traffic Telemetry
          </div>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00e599] to-[#22d3ee] text-[#04120c] shadow-[0_0_28px_rgba(0,229,153,0.28)]">
            <Car className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Get started
            </h1>
            <p className="text-sm text-muted-foreground font-medium">
              Create an account to access the smart monitoring system
            </p>
          </div>
        </div>

        <div className="relative group">
          <div className="absolute -inset-px bg-gradient-to-r from-emerald-500/35 via-cyan-400/25 to-emerald-500/35 rounded-2xl blur-sm opacity-45 group-hover:opacity-75 transition duration-500" />
          <div className="relative bg-card/90 backdrop-blur-2xl rounded-2xl border border-border p-7 sm:p-8 shadow-2xl">
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="John Doe"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="w-full h-11 rounded-xl border-input bg-background/60 pl-10 pr-4 focus-visible:ring-2 focus-visible:ring-ring/40 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full h-11 rounded-xl border-input bg-background/60 pl-10 pr-4 focus-visible:ring-2 focus-visible:ring-ring/40 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="tel"
                      placeholder="+1 555 0100"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full h-11 rounded-xl border-input bg-background/60 pl-10 pr-4 focus-visible:ring-2 focus-visible:ring-ring/40 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        className="w-full h-11 rounded-xl border-input bg-background/60 pl-10 pr-10 focus-visible:ring-2 focus-visible:ring-ring/40 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ml-0.5 block">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={8}
                        className="w-full h-11 rounded-xl border-input bg-background/60 pl-10 pr-10 focus-visible:ring-2 focus-visible:ring-ring/40 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        aria-label={
                          showConfirmPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {success && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-sm text-emerald-600 dark:text-emerald-400 text-center font-medium">
                  Registration successful! Redirecting...
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-sm text-rose-600 dark:text-rose-400 text-center font-medium">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold text-sm tracking-wide shadow-[0_6px_20px_rgba(0,229,153,0.22)] hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-50 mt-2"
              >
                {loading ? "Creating account..." : "Create account"}
              </Button>
            </form>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground font-medium">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => onToggleLogin?.()}
              className="text-primary font-semibold hover:underline cursor-pointer"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
