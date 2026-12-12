import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Skeleton } from "@/ui/skeleton";
import {
  MapPin,
  Car,
  Bike,
  Clock,
  Gauge,
  Activity,
  Video,
  AlertTriangle,
  QrCode,
  X,
} from "lucide-react";
import VideoMonitor from "../../video/components/VideoMonitor";
import { motion, AnimatePresence } from "framer-motion";
import { useMultipleTrafficInfo } from "../../../../hooks/useWebSocket";
import { useMultipleWebRTCFrameStreams } from "../../../../hooks/useWebRTC";
import { endpoints } from "../../../../config";
import {
  getTrafficStatus,
  getSpeedStatus,
} from "../utils/trafficStatus";

const TrafficDashboard = () => {
  const [selectedRoad, setSelectedRoad] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [localFullscreen] = useState(false);

  const [allowedRoads, setAllowedRoads] = useState<string[]>([]);

  useEffect(() => {
    const fetchRoads = async () => {
      try {
        const res = await fetch(endpoints.roadNames);
        if (!res.ok) {
          console.error("Failed to fetch road names");
          setAllowedRoads([
            "Văn Phú",
            "Nguyễn Trãi",
            "Ngã Tư Sở",
            "Đường Láng",
          ]);
          return;
        }
        const json = await res.json();
        const names: string[] = json?.road_names ?? [];
        setAllowedRoads(names);
      } catch (error) {
        console.error("Error fetching roads:", error);
        setAllowedRoads([
          "Văn Phú",
          "Nguyễn Trãi",
          "Ngã Tư Sở",
          "Đường Láng",
          "Văn Quán",
        ]);
      }
    };
    fetchRoads();
  }, []);

  const { trafficData, isAnyConnected } = useMultipleTrafficInfo(allowedRoads);
  const { streamData, connections: streamConnections } =
    useMultipleWebRTCFrameStreams(allowedRoads);

  const loading = !isAnyConnected;

  const telemetrySummary = useMemo(() => {
    const connectedCameras = Object.values(streamConnections).filter(Boolean).length;
    let totalVehicles = 0;
    let speedSum = 0;
    let speedCount = 0;
    let congestedCount = 0;

    allowedRoads.forEach((road) => {
      const data = trafficData[road];
      if (!data) return;
      totalVehicles += (data.count_car ?? 0) + (data.count_motor ?? 0);
      if (typeof data.speed_car === "number") {
        speedSum += data.speed_car;
        speedCount += 1;
      }
      if (typeof data.speed_motor === "number") {
        speedSum += data.speed_motor;
        speedCount += 1;
      }
      if (getTrafficStatus(road, data).status === "congested") {
        congestedCount += 1;
      }
    });

    const avgSpeed = speedCount > 0 ? speedSum / speedCount : 0;

    return {
      connectedCameras,
      totalCameras: allowedRoads.length,
      totalVehicles,
      avgSpeed,
      congestedCount,
    };
  }, [allowedRoads, streamConnections, trafficData]);

  return (
    <div className="space-y-5">
      {/* Telemetry Posture Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-border bg-card/85 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Active Cameras
            </span>
            <Video className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {telemetrySummary.connectedCameras}
            <span className="text-sm font-medium text-muted-foreground">
              /{telemetrySummary.totalCameras}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/85 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Total Vehicles
            </span>
            <Activity className="h-4 w-4 text-cyan-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {telemetrySummary.totalVehicles}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/85 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Average Speed
            </span>
            <Gauge className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {telemetrySummary.avgSpeed.toFixed(1)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">
              km/h
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/85 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Congested Routes
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${
                telemetrySummary.congestedCount > 0
                  ? "text-rose-500"
                  : "text-emerald-500"
              }`}
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
            {telemetrySummary.congestedCount}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div
        className={`grid gap-4 sm:gap-5 ${
          localFullscreen ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-4"
        }`}
      >
        {/* Video Monitoring */}
        <div className={localFullscreen ? "col-span-1" : "lg:col-span-3"}>
          <VideoMonitor
            streamData={streamData}
            streamConnections={streamConnections}
            trafficData={trafficData}
            allowedRoads={allowedRoads}
            selectedRoad={selectedRoad}
            setSelectedRoad={setSelectedRoad}
            loading={loading}
            isFullscreen={localFullscreen}
          />
        </div>

        {/* Traffic Status Sidebar */}
        {!localFullscreen && (
          <div className="w-full lg:col-span-1">
            <Card className="h-full border-border bg-card/90 backdrop-blur-md shadow-sm gap-0 py-0 overflow-hidden">
              <CardHeader className="py-4 px-4 border-b border-border">
                <CardTitle className="flex items-center justify-between text-sm font-semibold text-foreground">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Traffic Status</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {allowedRoads.length} routes
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 space-y-2.5 max-h-[calc(100vh-14rem)] overflow-y-auto overscroll-contain">
                {loading ? (
                  <>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 rounded-xl bg-muted/50"
                      >
                        <Skeleton className="h-5 w-28" />
                        <Skeleton className="h-5 w-20" />
                      </div>
                    ))}
                  </>
                ) : allowedRoads.length === 0 ? (
                  <div className="text-center py-10">
                    <Clock className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">
                      No routes available
                    </p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {allowedRoads.map((road) => {
                      const data = trafficData[road];
                      const { text, badgeClass } = getTrafficStatus(road, data);
                      const { speedText, badgeClass: speedBadgeClass } =
                        getSpeedStatus(road, data);
                      const isSelected = selectedRoad === road;

                      return (
                        <motion.button
                          type="button"
                          key={road}
                          initial={{ opacity: 0, x: 14 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -14 }}
                          transition={{ duration: 0.2 }}
                          className={`w-full text-left flex flex-col p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                            isSelected
                              ? "bg-primary/8 border-primary/60 shadow-[0_0_16px_rgba(0,229,153,0.12)]"
                              : "bg-background/60 border-border hover:border-primary/40 hover:bg-muted/50"
                          }`}
                          onClick={() => setSelectedRoad(road)}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-foreground truncate">
                              {road}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[11px] h-5 px-2 py-0 font-medium ${badgeClass}`}
                            >
                              {text}
                            </Badge>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            {data ? (
                              <div className="font-mono text-xs font-medium tabular-nums text-muted-foreground flex items-center gap-2.5">
                                <span className="inline-flex items-center gap-1 text-foreground">
                                  <Car className="h-3.5 w-3.5 text-cyan-500" />
                                  {String(data.count_car)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-foreground">
                                  <Bike className="h-3.5 w-3.5 text-primary" />
                                  {String(data.count_motor)}
                                </span>
                              </div>
                            ) : (
                              <span className="font-mono text-[11px] text-muted-foreground">
                                --
                              </span>
                            )}
                            <Badge
                              variant="outline"
                              className={`flex items-center gap-1 text-[11px] px-2 py-0 h-5 ${speedBadgeClass}`}
                            >
                              <Gauge className="h-3 w-3" />
                              <span className="font-medium">{speedText}</span>
                            </Badge>
                          </div>
                        </motion.button>
                      );
                    })}
                  </AnimatePresence>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Collapsible Floating Telegram Bot QR */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
        <AnimatePresence>
          {qrOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-3 shadow-2xl w-44"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Telegram Bot
                </span>
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  aria-label="Close Telegram QR"
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <a
                href="https://t.me/Smart_Traffic_System_LVA_bot"
                target="_blank"
                rel="noreferrer"
                className="block group"
                title="Open Telegram: @Smart_Traffic_System_LVA_bot"
              >
                {!qrError ? (
                  <img
                    src="/images/bot-qr.png"
                    alt="QR Telegram @Smart_Traffic_System_LVA_bot"
                    className="w-36 h-36 object-contain mx-auto rounded-lg bg-white p-1"
                    loading="lazy"
                    onError={() => setQrError(true)}
                  />
                ) : (
                  <div className="w-36 h-36 mx-auto flex items-center justify-center text-center text-[11px] font-medium text-muted-foreground select-none border border-dashed border-border rounded-lg p-2">
                    QR image not found (public/images/bot-qr.png)
                  </div>
                )}
                <div className="mt-2 text-center font-mono text-[11px] font-medium text-primary group-hover:underline">
                  @Smart Traffic Bot
                </div>
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setQrOpen((prev) => !prev)}
          aria-expanded={qrOpen}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card/95 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-foreground shadow-lg hover:border-primary/50 hover:text-primary transition-all cursor-pointer"
          title="Telegram Bot"
        >
          <QrCode className="h-4 w-4 text-primary" />
          <span>Telegram Bot</span>
        </button>
      </div>
    </div>
  );
};

export default TrafficDashboard;
