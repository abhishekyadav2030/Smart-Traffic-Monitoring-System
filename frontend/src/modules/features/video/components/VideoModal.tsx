import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Maximize2, Minimize2, Video, Car, Bike, Timer } from "lucide-react";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import {
  getTrafficStatus,
  getSpeedStatus,
  type VehicleData,
} from "../../traffic/utils/trafficStatus";

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  roadName: string;
  stream: MediaStream | null;
  trafficData?: VehicleData;
}

const VideoModal = ({
  isOpen,
  onClose,
  roadName,
  stream,
  trafficData,
}: VideoModalProps) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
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
        // Ignore autoplay errors and rely on user interaction fallback.
      });
    }
  }, [stream]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const densityInfo = getTrafficStatus(roadName, trafficData);
  const speedInfo = getSpeedStatus(roadName, trafficData);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 320 }}
          className={`relative bg-card border border-border shadow-2xl overflow-hidden ${
            isFullscreen
              ? "w-screen h-screen rounded-none"
              : "w-[95vw] sm:w-auto h-auto max-w-6xl mx-4 rounded-2xl"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-border bg-muted/40">
            <h2 className="text-base sm:text-lg font-semibold text-foreground flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Video className="h-4 w-4" />
              </span>
              <span className="truncate">Camera: {roadName}</span>
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsFullscreen((v) => !v)}
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                className="text-muted-foreground hover:text-foreground"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                aria-label="Close"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Video Content */}
          <div className="flex flex-col lg:flex-row max-h-[85vh] sm:max-h-[80vh]">
            <div className="relative bg-slate-950 p-3 sm:p-5 flex-1 flex items-center justify-center min-h-[40vh] lg:min-h-0">
              <div className="relative w-full h-full flex items-center justify-center">
                {stream ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="max-w-full max-h-[50vh] sm:max-h-[60vh] lg:max-h-[70vh] object-contain rounded-lg shadow-lg"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white">
                    <div className="text-center">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 border-4 border-white/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-sm text-slate-300">Loading video stream...</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {trafficData && (
              <div className="p-4 bg-muted/30 border-t lg:border-t-0 lg:border-l border-border overflow-y-auto w-full lg:w-80 max-h-[40vh] lg:max-h-[80vh] space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Timer className="h-4 w-4 text-primary" />
                  <span>Traffic Telemetry</span>
                </h3>

                <div className="bg-card border border-border p-3 rounded-xl space-y-2.5">
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Status
                  </h4>
                  <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Density</span>
                    <Badge
                      variant="outline"
                      className={`text-xs ${densityInfo.badgeClass}`}
                    >
                      {densityInfo.text}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Speed</span>
                    <Badge
                      variant="outline"
                      className={`text-xs ${speedInfo.badgeClass}`}
                    >
                      {speedInfo.speedText}
                    </Badge>
                  </div>
                </div>

                <div className="bg-card border border-border p-3 rounded-xl space-y-2">
                  <h4 className="text-xs font-semibold text-foreground flex items-center gap-2">
                    <Car className="h-4 w-4 text-cyan-500" />
                    Cars
                  </h4>
                  <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Count</span>
                    <span className="font-mono font-bold text-sm tabular-nums text-foreground">
                      {trafficData.count_car || 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Speed</span>
                    <span className="font-mono font-bold text-sm tabular-nums text-foreground">
                      {trafficData.speed_car || 0} km/h
                    </span>
                  </div>
                </div>

                <div className="bg-card border border-border p-3 rounded-xl space-y-2">
                  <h4 className="text-xs font-semibold text-foreground flex items-center gap-2">
                    <Bike className="h-4 w-4 text-primary" />
                    Motorbikes
                  </h4>
                  <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Count</span>
                    <span className="font-mono font-bold text-sm tabular-nums text-foreground">
                      {trafficData.count_motor || 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Speed</span>
                    <span className="font-mono font-bold text-sm tabular-nums text-foreground">
                      {trafficData.speed_motor || 0} km/h
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default VideoModal;
