import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/ui/input";
import { Button } from "@/ui/button";
import { Eye, EyeOff, Mail, Lock, Car } from "lucide-react";
import { authConfig } from "@/config";

function Login({
  onLoginSuccess,
  onToggleRegister,
}: {
  onLoginSuccess?: () => void;
  onToggleRegister?: () => void;
}) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      // OAuth2 yêu cầu application/x-www-form-urlencoded
      const formData = new URLSearchParams();
      formData.append("username", email); // OAuth2 dùng field "username" cho cả email/username
      formData.append("password", password);

      const res = await fetch(authConfig.LOGIN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.access_token) {
        localStorage.setItem(authConfig.TOKEN_KEY, data.access_token);
        onLoginSuccess?.();
        navigate("/home");
      } else {
        setError(data.detail || "Sign in failed!");
      }
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-transparent px-4 py-10">
      <div className="w-full max-w-md space-y-7">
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
              Welcome back
            </h1>
            <p className="text-sm text-muted-foreground font-medium">
              Sign in to access the real-time traffic monitoring system
            </p>
          </div>
        </div>

        <div className="relative group">
          <div className="absolute -inset-px bg-gradient-to-r from-emerald-500/35 via-cyan-400/25 to-emerald-500/35 rounded-2xl blur-sm opacity-45 group-hover:opacity-75 transition duration-500" />
          <div className="relative bg-card/90 backdrop-blur-2xl rounded-2xl border border-border p-7 sm:p-8 shadow-2xl">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-4">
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
                      className="w-full h-11 rounded-xl border-input bg-background/60 pl-10 pr-11 focus-visible:ring-2 focus-visible:ring-ring/40 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-sm text-rose-600 dark:text-rose-400 text-center font-medium">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold text-sm tracking-wide shadow-[0_6px_20px_rgba(0,229,153,0.22)] hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground font-medium">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => onToggleRegister?.()}
              className="text-primary font-semibold hover:underline cursor-pointer"
            >
              Create a free account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
