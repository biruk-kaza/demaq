import { continueRender, delayRender, staticFile } from "remotion";

// Fonts are committed in public/assets/fonts (Noto Sans Ethiopic, SIL OFL 1.1).
const faces: Array<[string, string]> = [
  ["700", "assets/fonts/noto-sans-ethiopic-ethiopic-700-normal.woff2"],
  ["900", "assets/fonts/noto-sans-ethiopic-ethiopic-900-normal.woff2"],
];

let shared: Promise<void> | null = null;

const load = async () => {
  for (const [weight, path] of faces) {
    const f = new FontFace("Demaq Ethiopic", `url(${staticFile(path)}) format("woff2")`, { weight });
    await f.load();
    (document.fonts as unknown as { add(f: FontFace): void }).add(f);
  }
  await document.fonts.ready;
};

/** Holds the render until both Ethiopic weights are loaded. Fails loudly: never render with tofu boxes. */
export const loadFonts = () => {
  const handle = delayRender("Loading Noto Sans Ethiopic", { timeoutInMilliseconds: 180000 });
  shared = shared ?? load();
  shared.then(() => continueRender(handle)).catch((e) => {
    throw e;
  });
};
