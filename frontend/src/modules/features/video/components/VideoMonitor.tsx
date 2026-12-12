import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Skeleton } from "@/ui/skeleton";
import {
  Video,
  Car,
  Bike,
  Gauge,
  Wifi,
  WifiOff,
  Maximize2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import VideoModal from "./VideoModal";
import {
  getTrafficStatus,
  getSpeedStatus,
  type TrafficDataMap,
} from "../../traffic/utils/trafficStatus";

interface StreamData {
  [roadName: string]: {
    stream: MediaStream | null;
  };
}

interface VideoMonitorProps {
  streamData: StreamData;
  streamConnections: Record<string, boolean>;
  trafficData: TrafficDataMap;
  allowedRoads: string[];
  selectedRoad: string | null;
  setSelectedRoad: (road: string | null) => void;
  loading: boolean;
  isFullscreen: boolean;
}

type StreamVideoProps = {
  stream: MediaStream | null;
  className: string;
};

const StreamVideo = ({ stream, className }: StreamVideoProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) {
      return;
    }

    if (node.srcObject !== stream) {
      node.srcObject = stream;
    }

    if (stream) {
      void node.play().catch(() => {
        // Ignore autoplay errors; user interaction will resume playback.
      });
    }
  }, [stream]);

  return (
    <video ref={videoRef} autoPlay playsInline muted className={className} />
  );
};

const VideoMonitor = ({
  streamData,
  streamConnections,
  trafficData,
  allowedRoads,
  selectedRoad,
  setSelectedRoad,
  loading,
  isFullscreen,
}: VideoMonitorProps) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalRoadName, setModalRoadName] = useState<string>("");

  const connectedCount =
    Object.values(streamConnections).filter(Boolean).length;
  const anyConnected = connectedCount > 0;

  if (loading) {
    return (
      <Card className="border-border bg-card/90 backdrop-blur-md shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Video className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            <span>Video Monitoring</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={`grid gap-4 ${
              isFullscreen
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {(allowedRoads.length > 0 ? allowedRoads : ["1", "2", "3"]).map(
              (road) => (
                <div key={road} className="space-y-2.5">
                  <Skeleton className="aspect-[3/2] w-full rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ),
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full border-border bg-card/90 backdrop-blur-md shadow-sm gap-0 py-0 overflow-hidden">
      <CardHeader className="px-4 sm:px-5 py-4 border-b border-border">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base text-foreground">
            <Video className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            <span>Traffic Cameras</span>
          </CardTitle>
          {allowedRoads.length > 0 && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-mono text-[11px] font-semibold ${
                anyConnected
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
              }`}
            >
              {anyConnected ? (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="tabular-nums">
                    LIVE {connectedCount}/{allowedRoads.length} CAMERA
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>CONNECTING...</span>
                </>
              )}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 max-h-[calc(100vh-14rem)] overflow-y-auto overscroll-contain">
        <div
          className={`grid gap-4 ${
            isFullscreen
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          <AnimatePresence>
            {allowedRoads.map((roadName) => {
              const streamEntry = streamData[roadName];
              const data = trafficData[roadName];
              const {
                icon: Icon,
                text,
                badgeClass,
              } = getTrafficStatus(roadName, data);
              const { speedText, badgeClass: speedBadgeClass } =
                getSpeedStatus(roadName, data);
              const isSelected = selectedRoad === roadName;
              const hasLiveStream = Boolean(streamEntry?.stream);

              return (
                <motion.div
                  key={roadName}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.22 }}
                  whileHover={{ y: -2 }}
                  className={`group relative overflow-hidden rounded-xl border bg-background/70 transition-all duration-200 cursor-pointer w-full ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/30 shadow-[0_0_24px_rgba(0,229,153,0.16)]"
                      : "border-border hover:border-primary/45 hover:shadow-lg"
                  }`}
                  onClick={() => {
                    setModalRoadName(roadName);
                    setModalOpen(true);
                    setSelectedRoad(roadName);
                  }}
                >
                  {/* Video Frame */}
                  <div className="relative w-full aspect-[3/2] bg-slate-950 overflow-hidden">
                    {hasLiveStream ? (
                      <StreamVideo
                        stream={streamEntry.stream}
                        className="w-full h-full object-contain block"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500">
                        <Video className="h-8 w-8 sm:h-10 sm:w-10 opacity-50" />
                        <span className="font-mono text-[10px] uppercase tracking-wider">
                          Waiting for stream...
                        </span>
                      </div>
                    )}

                    {/* Stream status chip */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          hasLiveStream
                            ? "bg-emerald-400 animate-pulse"
                            : "bg-amber-400"
                        }`}
                      />
                      {hasLiveStream ? "LIVE" : "STANDBY"}
                    </div>

                    {/* Click to expand hint */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="inline-flex items-center gap-1.5 bg-popover/95 text-popover-foreground border border-border px-3 py-1.5 rounded-lg text-xs font-semibold shadow-lg backdrop-blur-sm">
                        <Maximize2 className="h-3.5 w-3.5 text-primary" />
                        <span>Expand</span>
                      </div>
                    </div>
                  </div>

                  {/* Telemetry Info Panel */}
                  <div className="p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-sm sm:text-base text-foreground truncate">
                        {roadName}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        variant="outline"
                        className={`flex items-center gap-1 text-[11px] ${badgeClass}`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{text}</span>
                      </Badge>

                      {data && (
                        <Badge
                          variant="outline"
                          className={`flex items-center gap-1 text-[11px] ${speedBadgeClass}`}
                        >
                          <Gauge className="h-3 w-3" />
                          <span>{speedText}</span>
                        </Badge>
                      )}
                    </div>

                    {data ? (
                      <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-border/70">
                        <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-2">
                          <div className="p-1.5 bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 rounded-md">
                            <Car className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium text-muted-foreground">
                              Cars
                            </p>
                            <p className="font-mono font-bold text-sm tabular-nums text-foreground">
                              {data.count_car}
                            </p>
                            <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                              {data.speed_car.toFixed(1)} km/h
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-2">
                          <div className="p-1.5 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 rounded-md">
                            <Bike className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium text-muted-foreground">
                              Motorbikes
                            </p>
                            <p className="font-mono font-bold text-sm tabular-nums text-foreground">
                              {data.count_motor}
                            </p>
                            <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                              {data.speed_motor.toFixed(1)} km/h
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center py-3 border-t border-border/70">
                        <div className="text-center flex items-center gap-2 text-muted-foreground">
                          <Gauge className="h-4 w-4 opacity-70" />
                          <span className="text-xs">Loading telemetry...</span>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </CardContent>

      {/* Video Modal */}
      <VideoModal
        isOpen={modalOpen && !!modalRoadName}
        onClose={() => {
          setModalOpen(false);
          setModalRoadName("");
        }}
        roadName={modalRoadName}
        stream={
          modalRoadName ? streamData[modalRoadName]?.stream || null : null
        }
        trafficData={modalRoadName ? trafficData[modalRoadName] : undefined}
      />
    </Card>
  );
};

export default VideoMonitor;
