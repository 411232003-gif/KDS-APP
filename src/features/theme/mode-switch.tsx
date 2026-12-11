"use client";

import { useEffect, useMemo, useState } from "react";

export type GenderMode = "cewek" | "cowok";
const MODE_KEY = "famora.mode";

export function useGenderMode(): [GenderMode, (m: GenderMode) => void] {
  const [mode, setModeState] = useState<GenderMode>("cewek");

  useEffect(() => {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(MODE_KEY) : null;
    const initial: GenderMode = saved === "cowok" ? "cowok" : "cewek";
    setModeState(initial);
    document.documentElement.classList.toggle("cowok", initial === "cowok");
  }, []);

  const setMode = (m: GenderMode) => {
    setModeState(m);
    try { localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ }
    document.documentElement.classList.toggle("cowok", m === "cowok");
  };

  return [mode, setMode];
}

const STAR_COUNT = 14;

export function ModeSwitch() {
  const [mode, setMode] = useGenderMode();
  const cowok = mode === "cowok";

  const stars = useMemo(
    () =>
      Array.from({ length: STAR_COUNT }, (_, i) => ({
        left: `${4 + ((i * 67) % 92)}%`,
        top: `${6 + ((i * 37) % 82)}%`,
        delay: `${(i % 5) * 0.6}s`,
      })),
    []
  );

  return (
    <div className="gs-scene">
      <button
        type="button"
        aria-pressed={cowok}
        aria-label={cowok ? "Mode cowok aktif" : "Mode cewek aktif"}
        onClick={() => setMode(cowok ? "cewek" : "cowok")}
        className={`gs-switch ${cowok ? "cowok on" : ""}`}
      >
        <span className="gs-track">
          <span className="gs-stars" aria-hidden="true">
            {stars.map((s, i) => (
              <span key={i} style={{ left: s.left, top: s.top, animationDelay: s.delay }} />
            ))}
          </span>
          <span className="gs-sun" aria-hidden="true" />
          <span className="gs-moon" aria-hidden="true" />
          <span className="gs-clouds" aria-hidden="true">
            <span className="gs-cloud-track">
              <img src="/clouds/cloud2.png" alt="" />
              <img src="/clouds/cloud2.png" alt="" />
              <img src="/clouds/cloud2.png" alt="" />
              <img src="/clouds/cloud2.png" alt="" />
            </span>
          </span>
        </span>
        <span className="gs-knob" aria-hidden="true" />
      </button>
      <div className="gs-label" aria-hidden="true">
        <span className={cowok ? "" : "visible"}>cewek · pink</span>
        <span className={cowok ? "visible" : ""}>cowok · malam</span>
      </div>
    </div>
  );
}
