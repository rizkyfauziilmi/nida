import { useEffect, useState } from "react";
import { getAdhanPlaying } from "@/lib/ipc/desktop";

/** Poll the backend because playback can start or stop outside the UI. */
export function useAdhanPlaying() {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const sync = () => {
      getAdhanPlaying()
        .then((next) => {
          if (!cancelled) {
            setPlaying(next);
          }
        })
        .catch(() => {});
    };

    sync();
    const timer = window.setInterval(sync, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return { playing, setPlaying };
}
