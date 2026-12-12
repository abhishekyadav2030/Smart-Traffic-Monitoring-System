import { AlertTriangle, CheckCircle, Clock, type LucideIcon } from "lucide-react";
import { getThresholdForRoad } from "@/config/trafficThresholds";

export type VehicleData = {
  count_car: number;
  count_motor: number;
  speed_car: number;
  speed_motor: number;
};

export type TrafficBackendData = VehicleData & {
  density_status?: string;
  speed_status?: string;
};

export type TrafficDataMap = Record<string, VehicleData>;

export type TrafficDensityInfo = {
  status: "congested" | "busy" | "clear" | "unknown";
  color: "red" | "yellow" | "green" | "gray";
  icon: LucideIcon;
  text: string;
  badgeClass: string;
};

export type TrafficSpeedInfo = {
  speedText: string;
  speedColor: "green" | "orange" | "gray";
  badgeClass: string;
};

const DENSITY_BADGE_CLASSES: Record<TrafficDensityInfo["status"], string> = {
  congested:
    "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30",
  busy: "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30",
  clear:
    "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  unknown:
    "bg-muted text-muted-foreground border-border",
};

const SPEED_BADGE_CLASSES: Record<TrafficSpeedInfo["speedColor"], string> = {
  green:
    "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  orange:
    "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30",
  gray: "bg-muted text-muted-foreground border-border",
};

/** Classify road traffic density using backend labels with local threshold fallback. */
export function getTrafficStatus(
  roadName: string,
  data?: TrafficBackendData,
): TrafficDensityInfo {
  if (!data) {
    return {
      status: "unknown",
      color: "gray",
      icon: Clock,
      text: "Unknown",
      badgeClass: DENSITY_BADGE_CLASSES.unknown,
    };
  }

  const densityFromBackend = data.density_status;
  if (densityFromBackend === "Tắc nghẽn" || densityFromBackend === "Congested") {
    return {
      status: "congested",
      color: "red",
      icon: AlertTriangle,
      text: "Congested",
      badgeClass: DENSITY_BADGE_CLASSES.congested,
    };
  }
  if (densityFromBackend === "Đông đúc" || densityFromBackend === "Busy") {
    return {
      status: "busy",
      color: "yellow",
      icon: Clock,
      text: "Busy",
      badgeClass: DENSITY_BADGE_CLASSES.busy,
    };
  }
  if (densityFromBackend === "Thông thoáng" || densityFromBackend === "Clear") {
    return {
      status: "clear",
      color: "green",
      icon: CheckCircle,
      text: "Clear",
      badgeClass: DENSITY_BADGE_CLASSES.clear,
    };
  }

  const threshold = getThresholdForRoad(roadName);
  const totalVehicles = (data.count_car ?? 0) + (data.count_motor ?? 0);
  if (totalVehicles > threshold.c2) {
    return {
      status: "congested",
      color: "red",
      icon: AlertTriangle,
      text: "Congested",
      badgeClass: DENSITY_BADGE_CLASSES.congested,
    };
  }
  if (totalVehicles > threshold.c1) {
    return {
      status: "busy",
      color: "yellow",
      icon: Clock,
      text: "Busy",
      badgeClass: DENSITY_BADGE_CLASSES.busy,
    };
  }

  return {
    status: "clear",
    color: "green",
    icon: CheckCircle,
    text: "Clear",
    badgeClass: DENSITY_BADGE_CLASSES.clear,
  };
}

/** Classify road speed status using backend labels with local threshold fallback. */
export function getSpeedStatus(
  roadName: string,
  data?: TrafficBackendData,
): TrafficSpeedInfo {
  if (!data) {
    return {
      speedText: "Unknown",
      speedColor: "gray",
      badgeClass: SPEED_BADGE_CLASSES.gray,
    };
  }

  const speedFromBackend = data.speed_status;
  if (speedFromBackend === "Nhanh chóng" || speedFromBackend === "Fast") {
    return {
      speedText: "Fast",
      speedColor: "green",
      badgeClass: SPEED_BADGE_CLASSES.green,
    };
  }
  if (speedFromBackend === "Chậm chạp" || speedFromBackend === "Slow") {
    return {
      speedText: "Slow",
      speedColor: "orange",
      badgeClass: SPEED_BADGE_CLASSES.orange,
    };
  }

  const threshold = getThresholdForRoad(roadName);
  const avgSpeed = ((data.speed_car ?? 0) + (data.speed_motor ?? 0)) / 2;
  if (avgSpeed >= threshold.v) {
    return {
      speedText: "Fast",
      speedColor: "green",
      badgeClass: SPEED_BADGE_CLASSES.green,
    };
  }

  return {
    speedText: "Slow",
    speedColor: "orange",
    badgeClass: SPEED_BADGE_CLASSES.orange,
  };
}
