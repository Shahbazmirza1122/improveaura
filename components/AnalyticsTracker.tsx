import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackPageview } from "../lib/analyticsTracker";

// Mounted once near the app root (inside the Router). Fires a first-party
// pageview event on every route change — see lib/analyticsTracker.ts for
// what gets recorded and how source/device/bot are classified. Also reports
// how long the visitor stayed on each page (time-on-page), flushing it when
// they navigate away, hide the tab, or close/unload it.
const AnalyticsTracker: React.FC = () => {
  const location = useLocation();
  const flushRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Report time spent on the page we're leaving before tracking the next one.
    flushRef.current?.();
    flushRef.current = null;

    trackPageview(location.pathname)
      .then((flush) => {
        if (cancelled) {
          flush();
          return;
        }
        flushRef.current = flush;
      })
      .catch((e) => console.debug("Analytics tracking skipped:", e));

    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushRef.current?.();
    };
    const onPageHide = () => flushRef.current?.();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
};

export default AnalyticsTracker;
