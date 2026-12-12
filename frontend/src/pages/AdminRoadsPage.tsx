import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/button";
import { getApiUrl } from "@/config/settings";
import { authConfig, endpoints } from "@/config";
import AdminLayout from "./AdminLayout";
import { RefreshCw, Play, Square } from "lucide-react";

type TrafficRoadRuntime = {
  active: boolean;
  pid: number | null;
};

type TrafficStatusResponse = {
  roads: Record<string, TrafficRoadRuntime>;
};

export default function AdminRoadsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [roadStatuses, setRoadStatuses] = useState<
    Record<string, TrafficRoadRuntime>
  >({});
  const [trafficLoading, setTrafficLoading] = useState<boolean>(false);
  const [trafficActionLoading, setTrafficActionLoading] = useState<
    Record<string, boolean>
  >({});
  const [trafficError, setTrafficError] = useState<string | null>(null);
  const navigate = useNavigate();

  const token = useMemo(
    () =>
      typeof window !== "undefined"
        ? localStorage.getItem(authConfig.TOKEN_KEY)
        : null,
    [],
  );

  const fetchTrafficStatuses = async () => {
    if (!token) return;
    setTrafficLoading(true);
    setTrafficError(null);

    try {
      const res = await fetch(endpoints.adminTrafficStatus, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 403) {
          setTrafficError("Only administrators can manage subprocesses.");
          return;
        }
        if (res.status === 401) {
          setTrafficError("Please sign in again.");
          return;
        }
        setTrafficError("Unable to load subprocess statuses.");
        return;
      }

      const data = (await res.json()) as TrafficStatusResponse;
      setRoadStatuses(data?.roads ?? {});
    } catch {
      setTrafficError("Connection error while loading subprocess statuses.");
    } finally {
      setTrafficLoading(false);
    }
  };

  const manageRoadProcess = async (
    roadName: string,
    action: "start" | "stop",
  ) => {
    if (!token) return;

    const actionKey = `${action}:${roadName}`;
    setTrafficActionLoading((prev) => ({ ...prev, [actionKey]: true }));
    setTrafficError(null);

    try {
      const url =
        action === "start"
          ? endpoints.adminStartRoadProcess(roadName)
          : endpoints.adminStopRoadProcess(roadName);
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setTrafficError(err?.detail || "Unable to control subprocess.");
        return;
      }

      await fetchTrafficStatuses();
    } catch {
      setTrafficError("Connection error while controlling subprocess.");
    } finally {
      setTrafficActionLoading((prev) => {
        const next = { ...prev };
        delete next[actionKey];
        return next;
      });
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
    fetchTrafficStatuses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;

    const timer = window.setInterval(() => {
      fetchTrafficStatuses();
    }, 8000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, token]);

  /* ── Loading ───────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="ml-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Loading...
        </span>
      </div>
    );
  }

  /* ── Access denied ─────────────────────────────────────── */
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="max-w-md w-full p-8 rounded-2xl bg-card border border-border text-center space-y-4 shadow-xl">
          <h2 className="text-xl font-bold text-rose-500">
            Access Denied
          </h2>
          <p className="text-muted-foreground font-medium">
            {error || "You do not have permission to access the admin portal."}
          </p>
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

  /* ── Helpers ────────────────────────────────────────────── */
  const roadEntries = Object.entries(roadStatuses);
  const activeCount = roadEntries.filter(([, r]) => r.active).length;

  /* ── Main ──────────────────────────────────────────────── */
  return (
    <AdminLayout
      subtitle="Admin — System"
      title="Process Management"
      headerActions={
        <Button
          variant="outline"
          size="sm"
          onClick={fetchTrafficStatuses}
          className="h-9 rounded-xl border-border bg-card/90 gap-2 font-semibold transition-all hover:border-primary/50 hover:text-primary"
        >
          <RefreshCw
            className={`h-4 w-4 ${trafficLoading ? "animate-spin" : ""}`}
          />
          Refresh Status
        </Button>
      }
    >
      <div className="space-y-6 pb-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-foreground">
              Monitored Routes
            </h3>
            <p className="font-mono text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Control real-time AI traffic processing workers
            </p>
          </div>

          {/* Summary badges */}
          {roadEntries.length > 0 && (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {activeCount} Running
              </div>
              <div className="flex items-center gap-2 rounded-full bg-muted px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border border-border">
                Total: {roadEntries.length}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5">
          {trafficLoading && roadEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="font-mono text-xs font-bold text-muted-foreground uppercase tracking-widest">
                Scanning system...
              </p>
            </div>
          ) : roadEntries.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-border py-16 text-center">
              <p className="text-sm font-semibold text-muted-foreground">
                No subprocesses available
              </p>
            </div>
          ) : (
            roadEntries.map(([roadName, runtime]) => {
              const startKey = `start:${roadName}`;
              const stopKey = `stop:${roadName}`;

              return (
                <div
                  key={roadName}
                  className={`flex flex-col gap-4 rounded-2xl bg-card/90 backdrop-blur-md border p-4 sm:p-5 transition-all sm:flex-row sm:items-center sm:justify-between shadow-sm ${
                    runtime.active
                      ? "border-emerald-500/35 shadow-[0_0_20px_rgba(0,229,153,0.06)]"
                      : "border-border"
                  }`}
                >
                  {/* Info */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        runtime.active
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {runtime.active ? (
                        <Play className="h-5 w-5 fill-current" />
                      ) : (
                        <Square className="h-5 w-5 fill-current" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h4 className="truncate text-base sm:text-lg font-bold text-foreground">
                        {roadName}
                      </h4>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                            runtime.active
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {runtime.active ? "Running" : "Stopped"}
                        </span>
                        {runtime.pid && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            PID:{" "}
                            <span className="text-foreground font-semibold tabular-nums">
                              {runtime.pid}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {!runtime.active ? (
                      <Button
                        size="sm"
                        className="h-10 px-6 rounded-xl bg-primary text-primary-foreground font-bold text-xs transition-all hover:opacity-90 disabled:opacity-50"
                        disabled={Boolean(trafficActionLoading[startKey])}
                        onClick={() => manageRoadProcess(roadName, "start")}
                      >
                        {trafficActionLoading[startKey]
                          ? "Starting..."
                          : "Start"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-10 px-6 rounded-xl font-bold text-xs transition-all disabled:opacity-50"
                        disabled={Boolean(trafficActionLoading[stopKey])}
                        onClick={() => manageRoadProcess(roadName, "stop")}
                      >
                        {trafficActionLoading[stopKey]
                          ? "Stopping..."
                          : "Stop"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Error */}
        {trafficError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center gap-3 text-rose-600 dark:text-rose-400 shadow-sm">
            <RefreshCw className="h-4 w-4 shrink-0" />
            <p className="font-mono text-xs font-bold uppercase tracking-wider">
              {trafficError}
            </p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
