import { useEffect, useState } from "react";

// Update pages left open as scheduled kickoff times pass.
export function useKickoffClock() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return now;
}
