import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { useEffect, useState } from "react";

export const FONT_PATHS = {
  title800: "assets/fonts/noto-sans-ethiopic-ethiopic-800-normal.woff",
  subtitle400: "assets/fonts/noto-sans-ethiopic-ethiopic-400-normal.woff",
} as const;

export type LoadedFontBuffers = {
  title800: ArrayBuffer;
  subtitle400: ArrayBuffer;
};

let cachedBuffers: LoadedFontBuffers | null = null;
let loadPromise: Promise<LoadedFontBuffers> | null = null;

const fetchFontBuffer = async (path: string, attempts = 3): Promise<ArrayBuffer> => {
  const url = staticFile(path);
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${path}`);
      return await resp.arrayBuffer();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 150 * (i + 1)));
    }
  }
  throw lastErr;
};

export const loadEthiopicFontBuffers = (): Promise<LoadedFontBuffers> => {
  if (cachedBuffers) return Promise.resolve(cachedBuffers);
  if (!loadPromise) {
    loadPromise = Promise.all([
      fetchFontBuffer(FONT_PATHS.title800),
      fetchFontBuffer(FONT_PATHS.subtitle400),
    ])
      .then(([title800, subtitle400]) => {
        cachedBuffers = { title800, subtitle400 };
        return cachedBuffers;
      })
      .catch((err) => {
        loadPromise = null;
        throw err;
      });
  }
  return loadPromise;
};

/** Holds Remotion until both verified Noto Sans Ethiopic WOFF binary font outlines are ready for 3D extrusion. */
export const useEthiopicFontBuffers = (): LoadedFontBuffers | null => {
  const [buffers, setBuffers] = useState<LoadedFontBuffers | null>(() => cachedBuffers);
  const [handle] = useState(() =>
    cachedBuffers ? null : delayRender("Loading Noto Sans Ethiopic WOFF vector fonts", { timeoutInMilliseconds: 30000, retries: 2 }),
  );

  useEffect(() => {
    if (buffers && handle === null) return;
    let cancelled = false;
    loadEthiopicFontBuffers()
      .then((res) => {
        if (cancelled) return;
        setBuffers(res);
        if (handle !== null) continueRender(handle);
      })
      .catch((err) => {
        if (!cancelled && handle !== null) cancelRender(err);
      });
    return () => {
      cancelled = true;
      if (handle !== null) continueRender(handle);
    };
  }, [buffers, handle]);

  return buffers;
};
