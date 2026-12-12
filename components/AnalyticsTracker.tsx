import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackPageview } from "../lib/analyticsTracker";

// Mounted once near the app root (inside the Router). Fires a first-party
// pageview event on every route change — see lib/analyticsTracker.ts for
// what gets recorded and how source/device/bot are classified.
const AnalyticsTracker: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    trackPageview(location.pathname).catch((e) => console.debug("Analytics tracking skipped:", e));
  }, [location.pathname]);

  return null;
};

export default AnalyticsTracker;
