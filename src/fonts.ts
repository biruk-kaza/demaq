import { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Fonts are committed in public/assets/fonts (Noto Sans Ethiopic, SIL OFL 1.1).
const FACES: Array<[string, string]> = [
  ["700", "assets/fonts/noto-sans-ethiopic-ethiopic-700-normal.woff2"],
  ["900", "assets/fonts/noto-sans-ethiopic-ethiopic-900-normal.woff2"],
];

let cachedPromise: Promise<void> | null = null;
let fontsLoaded = false;

const loadWeight = async (weight: string, path: string, attempts = 3): Promise<void> => {
  const url = staticFile(path);
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${path}`);
      const buf = await resp.arrayBuffer();
      const face = new FontFace("Demaq Ethiopic", buf, { weight });
      const loaded = await face.load();
      (document.fonts as unknown as { add(f: FontFace): void }).add(loaded);
      return;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 150 * (i + 1)));
    }
  }
  throw lastErr;
};

const loadAll = async () => {
  await Promise.all(FACES.map(([w, p]) => loadWeight(w, p)));
  fontsLoaded = true;
};

/**
 * Component hook holding Remotion until both Ethiopic weights are loaded into document.fonts.
 * Runs cleanly inside component lifecycle with fetch+retry (no hanging document.fonts.ready, no leaked top-level handle).
 */
export const useEthiopicFonts = () => {
  const [handle] = useState(() =>
    fontsLoaded ? null : delayRender("Loading Noto Sans Ethiopic", { timeoutInMilliseconds: 30000, retries: 2 }),
  );

  useEffect(() => {
    if (handle === null) return;
    let cancelled = false;
    cachedPromise = cachedPromise ?? loadAll();
    cachedPromise
      .then(() => {
        if (!cancelled) continueRender(handle);
      })
      .catch((err) => {
        cachedPromise = null; // allow retry on Remotion attempt retry
        if (!cancelled) cancelRender(err);
      });
    return () => {
      cancelled = true;
      continueRender(handle);
    };
  }, [handle]);
};
