import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { endpoints } from "@/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  AlertCircle,
  ChevronDown,
  Sparkles,
  Check,
  Activity,
  Car,
  Bike,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { Checkbox } from "@/ui/checkbox";
import { Badge } from "@/ui/badge";

type VehicleData = {
  count_car: number;
  count_motor: number;
  speed_car: number;
  speed_motor: number;
};
type TrafficData = Record<string, VehicleData>;
export type HistoricalData = { time: string;[key: string]: string | number };

interface Props {
  trafficData: TrafficData;
  allowedRoads: string[];
}

const HISTORY_MAX = 1000;
const HISTORY_FETCH_COUNT = 600;
const TREND_VISIBLE_WINDOW = 60;
const TREND_MIN_WINDOW = 20;

const formatTrendDateTime = (iso: string) => {
  const dt = new Date(iso);
  const date = dt.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
  const time = dt.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  return `${date} ${time}`;
};

const formatTrendDateTimeShort = (iso: string) => {
  const dt = new Date(iso);
  const date = dt.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
  });
  const time = dt.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  return `${date} ${time}`;
};

const renderTrendTick = ({
  x,
  y,
  payload,
}: {
  x: number;
  y: number;
  payload?: { value?: string | number };
}) => {
  const raw = String(payload?.value ?? "").trim();
  const [datePart, timePart] = raw.split(" ");
  const time = timePart ?? raw;
  const date = datePart ?? "";

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} textAnchor="middle" fill="currentColor" fontSize={11}>
        <tspan x={0} dy="0em">
          {time}
        </tspan>
        <tspan x={0} dy="1.2em" opacity={0.8}>
          {date}
        </tspan>
      </text>
    </g>
  );
};

const toSecondBucketIso = (value?: string) => {
  const dt = value ? new Date(value) : new Date();
  const ms = dt.getTime();
  const bucketMs = Math.floor(ms / 1000) * 1000;
  return new Date(bucketMs).toISOString();
};

type TooltipEntry = {
  name?: string | number;
  value?: unknown;
  color?: string;
  payload?: Record<string, unknown>;
};

const AnalyticsTooltip = ({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  labelFormatter?: (label: string | number | undefined, payload?: TooltipEntry[]) => string;
  valueFormatter?: (value: unknown, name: string | number | undefined, entry: TooltipEntry) => [string, string];
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const resolvedLabel = labelFormatter
    ? labelFormatter(label, payload)
    : String(label ?? "");

  return (
    <div className="rounded-xl border border-border bg-popover/95 px-3.5 py-2.5 text-popover-foreground shadow-xl backdrop-blur-md">
      {resolvedLabel && (
        <p className="mb-2 border-b border-border pb-1 font-mono text-[11px] font-semibold text-muted-foreground">
          {resolvedLabel}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const [formattedVal, formattedName] = valueFormatter
            ? valueFormatter(entry.value, entry.name, entry)
            : [String(entry.value ?? ""), String(entry.name ?? "")];
          return (
            <div
              key={`${entry.name ?? idx}-${idx}`}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="inline-block h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || "var(--primary)" }}
                />
                {formattedName}
              </span>
              <span className="font-mono font-bold tabular-nums text-foreground">
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

type ChartPayload = {
  road_name: string;
  timestamp?: string;
  time?: string;
  count_car?: number;
  count_motor?: number;
  speed_car?: number;
  speed_motor?: number;
  total?: number;
};

type InternalPoint = HistoricalData & {
  _ts: string;
};

const TrafficAnalytics: React.FC<Props> = ({ trafficData, allowedRoads }) => {
  const [trendsData, setTrendsData] = useState<HistoricalData[]>([]);
  const [visibleRoads, setVisibleRoads] = useState<string[]>([]);
  const [followLatest, setFollowLatest] = useState(true);
  const [trendStartIndex, setTrendStartIndex] = useState(0);
  const [trendEndIndex, setTrendEndIndex] = useState(0);
  const [isDraggingTrend, setIsDraggingTrend] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const dragStartClientXRef = useRef<number | null>(null);
  const dragStartWindowRef = useRef<{ start: number; end: number } | null>(
    null,
  );
  const trendChartWrapperRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useRef<InternalPoint[]>([]);

  const publishMerged = useCallback(() => {
    const cleaned = mergedRef.current
      .sort((a, b) => a._ts.localeCompare(b._ts))
      .slice(-HISTORY_MAX)
      .map((item) => {
        const next = { ...item };
        delete (next as { _ts?: string })._ts;
        return next;
      });
    setTrendsData(cleaned);
  }, []);

  const upsertMerged = useCallback((road: string, payload: ChartPayload) => {
    const ts = toSecondBucketIso(payload.timestamp);
    // Always format from ISO timestamp on client to avoid UTC/local mismatch.
    const time = new Date(ts).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const datetimeLabel = formatTrendDateTimeShort(ts);
    const datetimeFull = formatTrendDateTime(ts);

    const countCar = Number(payload.count_car || 0);
    const countMotor = Number(payload.count_motor || 0);
    const speedCar = Number(payload.speed_car || 0);
    const speedMotor = Number(payload.speed_motor || 0);
    const total = Number(payload.total ?? countCar + countMotor);

    const idx = mergedRef.current.findIndex((item) => item._ts === ts);
    if (idx >= 0) {
      mergedRef.current[idx] = {
        ...mergedRef.current[idx],
        time,
        datetimeLabel,
        datetimeFull,
        [`${road}_cars`]: countCar,
        [`${road}_motors`]: countMotor,
        [`${road}_car_speed`]: speedCar,
        [`${road}_motor_speed`]: speedMotor,
        [`${road}_total`]: total,
      };
    } else {
      mergedRef.current.push({
        _ts: ts,
        time,
        datetimeLabel,
        datetimeFull,
        [`${road}_cars`]: countCar,
        [`${road}_motors`]: countMotor,
        [`${road}_car_speed`]: speedCar,
        [`${road}_motor_speed`]: speedMotor,
        [`${road}_total`]: total,
      });
    }
  }, []);

  const loadOlderHistory = useCallback(async () => {
    if (isLoadingOlder || !hasMoreOlder || allowedRoads.length === 0) {
      return;
    }

    const sorted = [...mergedRef.current].sort((a, b) =>
      a._ts.localeCompare(b._ts),
    );
    const oldestTs = sorted[0]?._ts;
    if (!oldestTs) {
      return;
    }

    setIsLoadingOlder(true);
    try {
      let gotAnyOlder = false;
      const responses = await Promise.all(
        allowedRoads.map((road) =>
          fetch(endpoints.roadHistory(road, HISTORY_FETCH_COUNT, oldestTs)),
        ),
      );

      for (let i = 0; i < responses.length; i += 1) {
        const road = allowedRoads[i];
        const res = responses[i];
        if (!res.ok) continue;

        const json = await res.json();
        const rows: ChartPayload[] = Array.isArray(json?.data) ? json.data : [];

        rows.forEach((row) => {
          const rowTs = toSecondBucketIso(row.timestamp);
          if (rowTs < oldestTs) {
            gotAnyOlder = true;
          }
          upsertMerged(road, row);
        });
      }

      publishMerged();
      setHasMoreOlder(gotAnyOlder);
    } catch {
      // ignore transient network errors, user can drag again
    } finally {
      setIsLoadingOlder(false);
    }
  }, [allowedRoads, hasMoreOlder, isLoadingOlder, publishMerged, upsertMerged]);

  useEffect(() => {
    let mounted = true;
    const wsMap: Record<string, WebSocket> = {};

    const bootstrap = async () => {
      if (allowedRoads.length === 0) {
        mergedRef.current = [];
        setTrendsData([]);
        setVisibleRoads([]);
        return;
      }

      setVisibleRoads(allowedRoads);
      setHasMoreOlder(true);
      mergedRef.current = [];

      try {
        const responses = await Promise.all(
          allowedRoads.map((road) =>
            fetch(endpoints.roadHistory(road, HISTORY_FETCH_COUNT)),
          ),
        );
        if (!mounted) return;
        for (let i = 0; i < responses.length; i += 1) {
          const road = allowedRoads[i];
          const res = responses[i];
          if (!res.ok) continue;

          const json = await res.json();
          const rows: ChartPayload[] = Array.isArray(json?.data)
            ? json.data
            : [];
          rows.forEach((item) => upsertMerged(road, item));
        }
        publishMerged();
      } catch {
        if (!mounted) return;
      }

      allowedRoads.forEach((road) => {
        const ws = new WebSocket(endpoints.chartWs(road));
        wsMap[road] = ws;

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data) as ChartPayload;
            upsertMerged(road, payload);
            publishMerged();
          } catch {
            // ignore invalid payload
          }
        };
      });
    };

    bootstrap();

    return () => {
      mounted = false;
      Object.values(wsMap).forEach((ws) => ws.close());
    };
  }, [allowedRoads, publishMerged, upsertMerged]);

  useEffect(() => {
    setVisibleRoads((prev) => {
      const kept = prev.filter((road) => allowedRoads.includes(road));
      if (kept.length === 0 && allowedRoads.length > 0) {
        return allowedRoads;
      }
      return kept;
    });
  }, [allowedRoads]);

  useEffect(() => {
    if (trendsData.length === 0) {
      setTrendStartIndex(0);
      setTrendEndIndex(0);
      return;
    }

    if (!followLatest) {
      const maxIndex = trendsData.length - 1;
      if (trendEndIndex > maxIndex) {
        const window = Math.max(1, trendEndIndex - trendStartIndex);
        setTrendEndIndex(maxIndex);
        setTrendStartIndex(Math.max(0, maxIndex - window));
      }
      return;
    }

    const end = trendsData.length - 1;
    const start = Math.max(0, end - TREND_VISIBLE_WINDOW + 1);
    setTrendStartIndex(start);
    setTrendEndIndex(end);
  }, [trendsData, followLatest, trendStartIndex, trendEndIndex]);

  const moveWindow = useCallback(
    (nextStart: number, windowSize: number) => {
      if (trendsData.length === 0) return;

      const normalizedWindow = Math.max(
        1,
        Math.min(windowSize, trendsData.length),
      );
      const maxStart = Math.max(0, trendsData.length - normalizedWindow);
      const clampedStart = Math.max(0, Math.min(nextStart, maxStart));
      const clampedEnd = Math.min(
        trendsData.length - 1,
        clampedStart + normalizedWindow - 1,
      );
      setTrendStartIndex(clampedStart);
      setTrendEndIndex(clampedEnd);
    },
    [trendsData.length],
  );

  const handleTrendMouseDown: React.MouseEventHandler<HTMLDivElement> = (
    event,
  ) => {
    if (event.button !== 0) return;

    event.preventDefault();
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }

    setFollowLatest(false);
    setIsDraggingTrend(true);
    dragStartClientXRef.current = event.clientX;
    dragStartWindowRef.current = { start: trendStartIndex, end: trendEndIndex };
  };

  const handleTrendMouseUp = () => {
    setIsDraggingTrend(false);
    dragStartClientXRef.current = null;
    dragStartWindowRef.current = null;
  };

  useEffect(() => {
    if (!isDraggingTrend) {
      return;
    }

    const onWindowMouseMove = (event: MouseEvent) => {
      const dragStartClientX = dragStartClientXRef.current;
      const dragStartWindow = dragStartWindowRef.current;
      const wrapperWidth = trendChartWrapperRef.current?.clientWidth ?? 0;

      if (
        dragStartClientX === null ||
        dragStartWindow === null ||
        wrapperWidth <= 0
      ) {
        return;
      }

      const windowSize = dragStartWindow.end - dragStartWindow.start + 1;
      const deltaPx = event.clientX - dragStartClientX;
      const deltaIndex = Math.round((deltaPx / wrapperWidth) * windowSize);

      // Grab-to-pan: drag right => move to older data, drag left => move newer.
      const intendedStart = dragStartWindow.start - deltaIndex;
      if (intendedStart < 0) {
        void loadOlderHistory();
      }
      moveWindow(intendedStart, windowSize);
    };

    const onWindowMouseUp = () => {
      handleTrendMouseUp();
    };

    window.addEventListener("mousemove", onWindowMouseMove);
    window.addEventListener("mouseup", onWindowMouseUp);

    return () => {
      window.removeEventListener("mousemove", onWindowMouseMove);
      window.removeEventListener("mouseup", onWindowMouseUp);
    };
  }, [isDraggingTrend, loadOlderHistory, moveWindow]);

  const handleTrendWheel: React.WheelEventHandler<HTMLDivElement> = (event) => {
    if (trendsData.length === 0) return;
    event.preventDefault();

    const currentWindow = Math.max(1, trendEndIndex - trendStartIndex + 1);
    const zoomIn = event.deltaY < 0;
    const step = Math.max(1, Math.round(currentWindow * 0.15));
    const targetWindow = zoomIn ? currentWindow - step : currentWindow + step;
    const nextWindow = Math.max(
      TREND_MIN_WINDOW,
      Math.min(trendsData.length, targetWindow),
    );

    const center = Math.floor((trendStartIndex + trendEndIndex) / 2);
    const nextStart = center - Math.floor(nextWindow / 2);
    setFollowLatest(false);
    moveWindow(nextStart, nextWindow);
  };

  const moveToLatest = () => {
    if (trendsData.length === 0) {
      return;
    }
    setFollowLatest(true);
  };

  const allRoadsSelected =
    allowedRoads.length > 0 && visibleRoads.length === allowedRoads.length;

  const toggleAllRoads = () => {
    if (allRoadsSelected) {
      setVisibleRoads([]);
      return;
    }
    setVisibleRoads(allowedRoads);
  };

  const toggleRoad = (road: string) => {
    setVisibleRoads((prev) => {
      if (prev.includes(road)) {
        return prev.filter((item) => item !== road);
      }
      return [...prev, road];
    });
  };

  const vehicleCountData = useMemo(
    () =>
      allowedRoads.map((road) => {
        const d = trafficData[road];
        return {
          road: road.length > 12 ? `${road.slice(0, 12)}...` : road,
          fullRoad: road,
          cars: d?.count_car || 0,
          motors: d?.count_motor || 0,
          total: (d?.count_car || 0) + (d?.count_motor || 0),
        };
      }),
    [allowedRoads, trafficData],
  );

  const speedData = useMemo(
    () =>
      allowedRoads.map((road) => {
        const d = trafficData[road];
        return {
          road: road.length > 12 ? `${road.slice(0, 12)}...` : road,
          fullRoad: road,
          carSpeed: d?.speed_car || 0,
          motorSpeed: d?.speed_motor || 0,
        };
      }),
    [allowedRoads, trafficData],
  );

  const pieData = useMemo(
    () =>
      allowedRoads
        .map((road) => {
          const d = trafficData[road];
          const total = (d?.count_car || 0) + (d?.count_motor || 0);
          return {
            name: road,
            value: total,
            cars: d?.count_car || 0,
            motors: d?.count_motor || 0,
          };
        })
        .filter((i) => i.value > 0),
    [allowedRoads, trafficData],
  );

  const COLORS = ["#00E599", "#22D3EE", "#818CF8", "#F59E0B", "#F43F5E"];

  const kpiSummary = useMemo(() => {
    let totalVehicles = 0;
    let totalCars = 0;
    let totalMotors = 0;
    let carSpeedSum = 0;
    let motorSpeedSum = 0;
    let roadCountWithData = 0;
    let busiestRoad = "";
    let busiestCount = -1;

    allowedRoads.forEach((road) => {
      const d = trafficData[road];
      if (!d) return;
      const cars = d.count_car || 0;
      const motors = d.count_motor || 0;
      const total = cars + motors;
      totalCars += cars;
      totalMotors += motors;
      totalVehicles += total;
      carSpeedSum += d.speed_car || 0;
      motorSpeedSum += d.speed_motor || 0;
      roadCountWithData += 1;
      if (total > busiestCount) {
        busiestCount = total;
        busiestRoad = road;
      }
    });

    return {
      totalVehicles,
      totalCars,
      totalMotors,
      avgCarSpeed: roadCountWithData > 0 ? carSpeedSum / roadCountWithData : 0,
      avgMotorSpeed:
        roadCountWithData > 0 ? motorSpeedSum / roadCountWithData : 0,
      busiestRoad: busiestRoad || "N/A",
      busiestCount: busiestCount > 0 ? busiestCount : 0,
    };
  }, [allowedRoads, trafficData]);

  const trendWindowData = useMemo(() => {
    if (trendsData.length === 0) return [];
    return trendsData.slice(trendStartIndex, trendEndIndex + 1);
  }, [trendsData, trendStartIndex, trendEndIndex]);

  const EmptyState: React.FC<{ message: string }> = ({ message }) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <AlertCircle className="h-12 w-12 text-muted-foreground mb-3 opacity-60" />
      <p className="text-foreground text-base font-semibold">{message}</p>
      <p className="text-muted-foreground text-sm mt-1">
        Data will appear once the system starts collecting telemetry
      </p>
    </div>
  );

  const hasData = Object.keys(trafficData).length > 0;
  const selectedRoadsLabel =
    visibleRoads.length === 0
      ? "No routes selected"
      : visibleRoads.length === allowedRoads.length
        ? `All routes (${allowedRoads.length})`
        : `${visibleRoads.length} routes selected`;

  return (
    <div className="space-y-6">
      {/* KPI Posture Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-border bg-card/90 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Total Vehicles
            </span>
            <Activity className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {kpiSummary.totalVehicles}
          </p>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
            {kpiSummary.totalCars} cars · {kpiSummary.totalMotors} motorbikes
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/90 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Avg Car Speed
            </span>
            <Car className="h-4 w-4 text-cyan-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {kpiSummary.avgCarSpeed.toFixed(1)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">
              km/h
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/90 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Avg Motorbike Speed
            </span>
            <Bike className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {kpiSummary.avgMotorSpeed.toFixed(1)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">
              km/h
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/90 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Busiest Route
            </span>
            <TrendingUp className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-lg font-bold text-foreground truncate">
            {kpiSummary.busiestRoad}
          </p>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
            {kpiSummary.busiestCount} vehicles
          </p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-5">
        <TabsList className="grid w-full grid-cols-3 max-w-xl mx-auto rounded-xl bg-card/85 p-1 backdrop-blur-md border border-border h-auto">
          <TabsTrigger
            value="overview"
            className="flex items-center gap-2 rounded-lg py-2 text-xs sm:text-sm transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none font-semibold"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Overview</span>
          </TabsTrigger>
          <TabsTrigger
            value="trends"
            className="flex items-center gap-2 rounded-lg py-2 text-xs sm:text-sm transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none font-semibold"
          >
            <LineChartIcon className="h-4 w-4" />
            <span>Trends</span>
          </TabsTrigger>
          <TabsTrigger
            value="distribution"
            className="flex items-center gap-2 rounded-lg py-2 text-xs sm:text-sm transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none font-semibold"
          >
            <PieChartIcon className="h-4 w-4" />
            <span>Distribution</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          {!hasData ? (
            <Card className="border-border bg-card/90 backdrop-blur-md shadow-sm">
              <CardContent className="pt-6">
                <EmptyState message="No traffic data available yet" />
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <Card className="border-border bg-card/90 backdrop-blur-md shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base sm:text-lg">
                    Vehicle Count by Route
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center px-2 sm:px-4">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={vehicleCountData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="currentColor"
                        className="text-border"
                        opacity={0.6}
                      />
                      <XAxis
                        dataKey="road"
                        tick={{ fontSize: 12, fill: "currentColor" }}
                        className="text-muted-foreground"
                        angle={-15}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: "currentColor" }}
                        className="text-muted-foreground"
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                        content={
                          <AnalyticsTooltip
                            labelFormatter={(label) =>
                              vehicleCountData.find((d) => d.road === label)
                                ?.fullRoad || String(label ?? "")
                            }
                            valueFormatter={(value, name) => [
                              `${Number(value ?? 0)} vehicles`,
                              name === "cars" ? "Cars" : "Motorbikes",
                            ]}
                          />
                        }
                      />
                      <Legend
                        formatter={(value) =>
                          value === "cars" ? "Cars" : "Motorbikes"
                        }
                        wrapperStyle={{ fontSize: 12 }}
                      />
                      <Bar
                        dataKey="cars"
                        fill="#22D3EE"
                        name="cars"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="motors"
                        fill="#00E599"
                        name="motors"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border bg-card/90 backdrop-blur-md shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base sm:text-lg">
                    Average Speed (km/h)
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center px-2 sm:px-4">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={speedData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="currentColor"
                        className="text-border"
                        opacity={0.6}
                      />
                      <XAxis
                        dataKey="road"
                        tick={{ fontSize: 12, fill: "currentColor" }}
                        className="text-muted-foreground"
                        angle={-15}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: "currentColor" }}
                        className="text-muted-foreground"
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                        content={
                          <AnalyticsTooltip
                            labelFormatter={(label) =>
                              speedData.find((d) => d.road === label)
                                ?.fullRoad || String(label ?? "")
                            }
                            valueFormatter={(value, name) => [
                              `${Number(value ?? 0).toFixed(1)} km/h`,
                              name === "carSpeed" ? "Cars" : "Motorbikes",
                            ]}
                          />
                        }
                      />
                      <Legend
                        formatter={(value) =>
                          value === "carSpeed" ? "Cars" : "Motorbikes"
                        }
                        wrapperStyle={{ fontSize: 12 }}
                      />
                      <Bar
                        dataKey="carSpeed"
                        fill="#F59E0B"
                        name="carSpeed"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="motorSpeed"
                        fill="#818CF8"
                        name="motorSpeed"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="trends">
          <Card className="overflow-hidden border-border bg-card/90 backdrop-blur-md shadow-sm">
            <CardHeader className="pb-4">
              <div className="space-y-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <Sparkles className="h-4 w-4 text-primary" />
                      Traffic Trends Over Time
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Drag horizontally to pan history, scroll to zoom the time
                      window.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={moveToLatest}
                    className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
                  >
                    Jump to Latest
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 min-w-[220px] justify-between rounded-xl border-border bg-background/70 text-foreground hover:bg-muted/60"
                      >
                        <span className="truncate text-sm font-semibold">
                          {selectedRoadsLabel}
                        </span>
                        <ChevronDown className="h-4 w-4 opacity-70" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-[300px] rounded-xl border-border bg-popover/95 p-3 shadow-xl backdrop-blur"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-semibold">
                          Select Routes
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={toggleAllRoads}
                          className="h-7 px-2 text-xs"
                        >
                          {allRoadsSelected ? "Deselect all" : "Select all"}
                        </Button>
                      </div>
                      <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                        {allowedRoads.map((road, index) => (
                          <label
                            key={road}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/70"
                          >
                            <Checkbox
                              checked={visibleRoads.includes(road)}
                              onCheckedChange={() => toggleRoad(road)}
                            />
                            <span
                              className="inline-flex h-2.5 w-2.5 rounded-full"
                              style={{
                                backgroundColor: COLORS[index % COLORS.length],
                              }}
                            />
                            <span className="flex-1 truncate">{road}</span>
                            {visibleRoads.includes(road) && (
                              <Check className="h-3.5 w-3.5 text-primary" />
                            )}
                          </label>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>

                  <div className="flex flex-wrap gap-1.5">
                    {visibleRoads.slice(0, 3).map((road) => (
                      <Badge
                        key={road}
                        variant="outline"
                        className="border-primary/30 bg-primary/10 text-primary"
                      >
                        {road}
                      </Badge>
                    ))}
                    {visibleRoads.length > 3 && (
                      <Badge
                        variant="outline"
                        className="border-border bg-muted text-muted-foreground"
                      >
                        +{visibleRoads.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              {trendsData.length === 0 ? (
                <EmptyState message="No historical data available yet" />
              ) : visibleRoads.length === 0 ? (
                <EmptyState message="Select at least one route to display" />
              ) : (
                <div
                  ref={trendChartWrapperRef}
                  className={`trend-pan-area select-none rounded-xl border border-border bg-background/50 p-3 shadow-inner ${
                    isDraggingTrend
                      ? "cursor-grabbing [&_*]:cursor-grabbing"
                      : "cursor-grab [&_*]:cursor-grab"
                  }`}
                  onMouseDown={handleTrendMouseDown}
                  onWheel={handleTrendWheel}
                >
                  {isLoadingOlder && (
                    <div className="mb-2 font-mono text-xs text-muted-foreground">
                      Loading older history...
                    </div>
                  )}
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart
                      data={trendWindowData}
                      onMouseUp={handleTrendMouseUp}
                      margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
                    >
                      <defs>
                        {visibleRoads.map((road, index) => (
                          <linearGradient
                            key={`grad-${road}`}
                            id={`line-glow-${index}`}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor={COLORS[index % COLORS.length]}
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="95%"
                              stopColor={COLORS[index % COLORS.length]}
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid
                        strokeDasharray="4 4"
                        stroke="currentColor"
                        className="text-border"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="datetimeLabel"
                        tick={renderTrendTick}
                        className="text-muted-foreground"
                        tickMargin={8}
                        height={44}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "currentColor" }}
                        className="text-muted-foreground"
                        tickMargin={6}
                      />
                      <Tooltip
                        content={
                          <AnalyticsTooltip
                            labelFormatter={(label, payload) => {
                              const row = payload?.[0]?.payload as
                                | { datetimeFull?: string }
                                | undefined;
                              return row?.datetimeFull || String(label ?? "");
                            }}
                            valueFormatter={(value, name) => [
                              `${Number(value ?? 0).toFixed(0)} vehicles`,
                              String(name ?? ""),
                            ]}
                          />
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                      {visibleRoads.map((road, index) => (
                        <Line
                          key={road}
                          type="linear"
                          dataKey={`${road}_total`}
                          stroke={COLORS[index % COLORS.length]}
                          name={road}
                          connectNulls={true}
                          strokeWidth={2.4}
                          dot={false}
                          isAnimationActive={false}
                          activeDot={{
                            r: 5,
                            fill: COLORS[index % COLORS.length],
                          }}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="distribution">
          <Card className="border-border bg-card/90 backdrop-blur-md shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base sm:text-lg">
                Vehicle Distribution by Route
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 sm:px-4">
              {pieData.length === 0 ? (
                <EmptyState message="No distribution data available yet" />
              ) : (
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="46%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} (${(percent * 100).toFixed(0)}%)`
                      }
                      outerRadius="70%"
                      innerRadius="38%"
                      paddingAngle={2}
                      dataKey="value"
                      isAnimationActive={false}
                    >
                      {pieData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                          stroke="transparent"
                        />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                    <Tooltip
                      content={
                        <AnalyticsTooltip
                          valueFormatter={(value, name, entry) => {
                            const p = entry.payload as
                              | { cars?: number; motors?: number }
                              | undefined;
                            return [
                              `${value ?? 0} vehicles (${p?.cars ?? 0} cars, ${p?.motors ?? 0} motorbikes)`,
                              String(name ?? "Total vehicles"),
                            ];
                          }}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TrafficAnalytics;