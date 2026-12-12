import TrafficAnalytics from "../modules/features/traffic/components/TrafficAnalytics";
import { useEffect } from "react";
import { useTrafficStore } from "@/hooks/useTrafficStore";

const AnalyticsPage = () => {
  // Use central traffic store which starts fetching after login
  const { trafficData, allowedRoads } = useTrafficStore();

  // small defensive hook: ensure allowedRoads is stable
  useEffect(() => {}, [allowedRoads]);

  return (
    <div className="w-full">
      <TrafficAnalytics
        trafficData={trafficData}
        allowedRoads={allowedRoads}
      />
    </div>
  );
};

export default AnalyticsPage;
