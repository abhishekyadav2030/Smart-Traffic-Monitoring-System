import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Button } from "@/ui/button";
import { useWebSocket } from "@/hooks/useWebSocket";
import { getApiUrl } from "@/config/settings";
import { authConfig, endpoints } from "@/config";
import AdminLayout from "./AdminLayout";
import { RefreshCw, Cpu, HardDrive, MemoryStick } from "lucide-react";

type Metrics = {
  cpu_percent: number | null;
  memory: {
    total: number;
    available: number;
    percent: number;
    used: number;
    free: number;
  } | null;
  disk: {
    total: number;
    used: number;
    free: number;
    percent: number;
  } | null;
  gpu: unknown;
  error?: string;
};

const MAX_HISTORY = 50;

/** Helper to convert bytes to GB */
const toGB = (bytes: number | undefined) => {
  if (!bytes) return 0;
  return bytes / (1024 * 1024 * 1024);
};

/** Thanh progress dùng cho CPU / RAM / Disk */
function ResourceBar({
  label,
  value,
  icon: Icon,
  colorClass,
  details,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  details?: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-card/90 border border-border p-5 shadow-sm backdrop-blur-md transition-all hover:border-primary/40">
      <div
        className={`absolute top-0 left-0 w-1 h-full ${colorClass} opacity-90`}
      />

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${colorClass} text-white shadow-sm`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {label}
            </p>
            <h4 className="font-mono text-2xl font-bold text-foreground tabular-nums">
              {value.toFixed(1)}%
            </h4>
          </div>
        </div>
        {details && (
          <div className="text-right">
            <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase opacity-75">
              Used
            </span>
            <p className="font-mono text-xs font-bold tabular-nums text-foreground">
              {details}
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-1.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full ${colorClass} transition-all duration-700 ease-out`}
            style={{ width: `${Math.min(value, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function AdminResourcesPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [history, setHistory] = useState<
    { time: string; cpu: number; mem: number; disk: number }[]
  >([]);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const navigate = useNavigate();

  const token = useMemo(
    () =>
      typeof window !== "undefined"
        ? localStorage.getItem(authConfig.TOKEN_KEY)
        : null,
    [],
  );

  const fetchMetrics = async () => {
    if (!token) return;

    try {
      const res = await fetch(getApiUrl("/admin/resources"), {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });

      if (res.ok) {
        const data = (await res.json()) as Metrics;
        setMetrics(data);
        setLastUpdate(new Date().toLocaleTimeString("en-US"));
      } else if (res.status === 403) {
        setError("Only administrators can access this page");
      } else if (res.status === 401) {
        setError("Please sign in again");
      } else {
        setError("Failed to load system metrics");
      }
    } catch {
      setError("Failed to connect to server");
    }
  };

  useEffect(() => {
    let cancelled = false;

    const checkRole = async () => {
      try {
        if (!token) {
          setIsAdmin(false);
          setError("Not signed in");
          setLoading(false);
          return;
        }

        const res = await fetch(getApiUrl("/auth/me"), {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });

        if (!res.ok) {
          setIsAdmin(false);
          setError(
            res.status === 401
              ? "Unauthorized access"
              : "Unable to verify user",
          );
          setLoading(false);
          return;
        }

        const me = await res.json();
        if (!cancelled) {
          const admin = me?.role_id === 0;
          setIsAdmin(admin);
          if (!admin) {
            setError("You do not have permission to access this page");
          }
        }
      } catch {
        setIsAdmin(false);
        setError("Failed to connect to server");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    checkRole();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchMetrics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const wsUrl = useMemo(() => endpoints.adminResourcesWs(), []);
  const { data: wsData, isConnected } = useWebSocket(isAdmin ? wsUrl : null, {
    authToken: token,
    maxReconnectAttempts: 10,
  });

  useEffect(() => {
    if (wsData && typeof wsData === "object") {
      const m = wsData as Metrics;
      setMetrics(m);
      const point = {
        time: new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        cpu: Number(m.cpu_percent || 0),
        mem: Number(m.memory?.percent || 0),
        disk: Number(m.disk?.percent || 0),
      };
      setHistory((prev) => [...prev, point].slice(-MAX_HISTORY));
      setLastUpdate(new Date().toLocaleTimeString("en-US"));
    }
  }, [wsData]);

  useEffect(() => {
    if (!metrics) return;
    setHistory((prev) => {
      if (prev.length > 0) return prev;
      const point = {
        time: new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        cpu: Number(metrics.cpu_percent || 0),
        mem: Number(metrics.memory?.percent || 0),
        disk: Number(metrics.disk?.percent || 0),
      };
      return [point];
    });
  }, [metrics]);

  /* ── Loading ───────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex h-[40vh] flex-col items-center justify-center space-y-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Loading resources...
        </span>
      </div>
    );
  }

  /* ── Access denied ─────────────────────────────────────── */
  if (!isAdmin) {
    return (
      <div className="flex h-[60vh] items-center justify-center p-8">
        <div className="max-w-md w-full p-8 rounded-2xl bg-card border border-border text-center space-y-6 shadow-xl">
          <div className="mx-auto h-16 w-16 rounded-full bg-rose-500/10 flex items-center justify-center">
            <RefreshCw className="h-8 w-8 text-rose-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">
              Access Denied
            </h2>
            <p className="text-muted-foreground font-medium">
              {error || "You do not have permission to access the admin portal."}
            </p>
          </div>
          <Button
            onClick={() => navigate("/home")}
            className="w-full h-11 rounded-xl font-semibold"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  /* ── Main ──────────────────────────────────────────────── */
  return (
    <AdminLayout
      subtitle="Admin — System"
      title="Resource Monitor"
      headerActions={
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all ${
              isConnected
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
            }`}
          >
            <div
              className={`h-2 w-2 rounded-full ${
                isConnected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
              }`}
            />
            {isConnected ? "Live" : "Offline"}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchMetrics}
            className="h-9 rounded-xl border-border bg-card/90 gap-2 font-semibold transition-all hover:border-primary/50 hover:text-primary"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-6 pb-10">
        {/* ── Resource cards ─────────────────────────────── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <ResourceBar
            label="CPU"
            value={metrics?.cpu_percent ?? 0}
            icon={Cpu}
            colorClass="bg-cyan-500"
          />
          <ResourceBar
            label="RAM"
            value={metrics?.memory?.percent ?? 0}
            icon={MemoryStick}
            colorClass="bg-emerald-500"
            details={`${toGB(metrics?.memory?.used).toFixed(1)} / ${toGB(metrics?.memory?.total).toFixed(0)} GB`}
          />
          <ResourceBar
            label="Disk"
            value={metrics?.disk?.percent ?? 0}
            icon={HardDrive}
            colorClass="bg-amber-500"
            details={`${toGB(metrics?.disk?.used).toFixed(1)} / ${toGB(metrics?.disk?.total).toFixed(0)} GB`}
          />
        </div>

        {/* ── Chart ──────────────────────────────────────── */}
        <div className="rounded-2xl bg-card/90 backdrop-blur-md border border-border p-6 shadow-sm overflow-hidden">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">
                Performance History
              </h3>
              <p className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {lastUpdate ? `Updated: ${lastUpdate}` : "Waiting..."}
              </p>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#22d3ee]" />
                <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase">
                  CPU
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#00e599]" />
                <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase">
                  RAM
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase">
                  Disk
                </span>
              </div>
            </div>
          </div>

          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={history}
                margin={{ left: -20, right: 10, top: 10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="currentColor"
                  className="text-border"
                  opacity={0.6}
                />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fontWeight: 600, fill: "currentColor" }}
                  axisLine={false}
                  tickLine={false}
                  className="text-muted-foreground"
                />
                <YAxis
                  tick={{ fontSize: 10, fontWeight: 600, fill: "currentColor" }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                  domain={[0, 100]}
                  className="text-muted-foreground"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="rounded-xl bg-popover/95 backdrop-blur-md p-3 shadow-xl border border-border text-popover-foreground">
                          <p className="font-mono text-[10px] font-semibold text-muted-foreground uppercase mb-2 border-b border-border pb-1">
                            {payload[0].payload.time}
                          </p>
                          <div className="space-y-1.5">
                            {payload.map((p) => (
                              <div
                                key={String(p.name)}
                                className="flex items-center justify-between gap-4"
                              >
                                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase">
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: p.color }}
                                  />
                                  {String(p.name ?? "")}
                                </span>
                                <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                                  {Number(p.value ?? 0).toFixed(1)}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cpu"
                  name="CPU"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="mem"
                  name="Memory"
                  stroke="#00e599"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="disk"
                  name="Disk"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Error card ─────────────────────────────────── */}
        {metrics?.error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 flex items-center gap-4 text-rose-600 dark:text-rose-400 shadow-sm">
            <p className="text-sm font-semibold">{metrics.error}</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
