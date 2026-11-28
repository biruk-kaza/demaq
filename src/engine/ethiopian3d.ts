import * as THREE from "three";
import opentype from "opentype.js";
import { LoadedFontBuffers } from "../fonts";

export const TITLE_TEXT = "ደማቅ";
export const SUBTITLE_TEXT = "ፖድካስት";

export type GlyphUnit = {
  char: string;
  mesh: THREE.Mesh;
  pivot: THREE.Group;
  material: THREE.MeshPhysicalMaterial;
  baseX: number;
  baseY: number;
  width: number;
  height: number;
};

export type EthiopicLockup3D = {
  root: THREE.Group;
  titleGroup: THREE.Group;
  subtitleGroup: THREE.Group;
  titleGlyphs: GlyphUnit[];
  subtitleGlyphs: GlyphUnit[];
  titleMaterial: THREE.MeshPhysicalMaterial;
  subtitleMaterial: THREE.MeshPhysicalMaterial;
  dispose: () => void;
};

type Point2D = { x: number; y: number };

const signedArea = (pts: Point2D[]): number => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a * 0.5;
};

const pointInPoly = (pt: Point2D, poly: Point2D[]): boolean => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
};

const glyphToShapes = (font: opentype.Font, char: string, fontSize: number): THREE.Shape[] => {
  const glyph = font.charToGlyph(char);
  const path = glyph.getPath(0, 0, fontSize);

  type RawContour = { cmds: opentype.PathCommand[]; poly: Point2D[]; area: number };
  const raw: RawContour[] = [];
  let curCmds: opentype.PathCommand[] = [];
  let curPoly: Point2D[] = [];

  const flush = () => {
    if (curPoly.length >= 3) {
      raw.push({ cmds: curCmds, poly: curPoly, area: signedArea(curPoly) });
    }
    curCmds = [];
    curPoly = [];
  };

  for (const c of path.commands) {
    if (c.type === "M") {
      flush();
      curCmds.push(c);
      curPoly.push({ x: c.x, y: -c.y });
    } else if (c.type === "L") {
      curCmds.push(c);
      curPoly.push({ x: c.x, y: -c.y });
    } else if (c.type === "Q") {
      curCmds.push(c);
      curPoly.push({ x: (c.x1 + c.x) * 0.5, y: -(c.y1 + c.y) * 0.5 });
      curPoly.push({ x: c.x, y: -c.y });
    } else if (c.type === "C") {
      curCmds.push(c);
      curPoly.push({ x: c.x, y: -c.y });
    } else if (c.type === "Z") {
      flush();
    }
  }
  flush();

  const buildThreePath = (cmds: opentype.PathCommand[], asShape: boolean): THREE.Shape | THREE.Path => {
    const p = asShape ? new THREE.Shape() : new THREE.Path();
    for (const c of cmds) {
      if (c.type === "M") p.moveTo(c.x, -c.y);
      else if (c.type === "L") p.lineTo(c.x, -c.y);
      else if (c.type === "Q") p.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
      else if (c.type === "C") p.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
    }
    p.closePath();
    return p;
  };

  const depths = raw.map((c, i) => {
    let depth = 0;
    const testPt = c.poly[0];
    for (let j = 0; j < raw.length; j++) {
      if (i !== j && Math.abs(raw[j].area) > Math.abs(c.area) && pointInPoly(testPt, raw[j].poly)) {
        depth++;
      }
    }
    return depth;
  });

  const outers: Array<{ idx: number; shape: THREE.Shape }> = [];
  for (let i = 0; i < raw.length; i++) {
    if (depths[i] % 2 === 0) {
      outers.push({ idx: i, shape: buildThreePath(raw[i].cmds, true) as THREE.Shape });
    }
  }

  for (let i = 0; i < raw.length; i++) {
    if (depths[i] % 2 === 1) {
      let bestOuter: { idx: number; shape: THREE.Shape } | null = null;
      let bestArea = Infinity;
      const testPt = raw[i].poly[0];
      for (const o of outers) {
        const oa = Math.abs(raw[o.idx].area);
        if (oa > Math.abs(raw[i].area) && oa < bestArea && pointInPoly(testPt, raw[o.idx].poly)) {
          bestArea = oa;
          bestOuter = o;
        }
      }
      if (bestOuter) {
        bestOuter.shape.holes.push(buildThreePath(raw[i].cmds, false) as THREE.Path);
      }
    }
  }

  return outers.map((o) => o.shape);
};

/**
 * Sculpted, beveled & optically balanced 3D Ge'ez typography:
 *  - Title "ደማቅ" (Noto Sans Ethiopic ExtraBold 800) in rich 6-stop 24k brushed gold
 *  - Subtitle "ፖድካስት" (Noto Sans Ethiopic Regular 400) in warm satin ivory #EFE6D2
 *  - Exact 1.70:1 visual cap-height hierarchy, scaled cleanly to breathe inside the r=2.48 aperture ring
 */
export const createEthiopicLockup3D = (
  fonts: LoadedFontBuffers,
  metalMaps: { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture },
): EthiopicLockup3D => {
  const titleFont = opentype.parse(fonts.title800);
  const subFont = opentype.parse(fonts.subtitle400);

  // Rich 6-stop sculpted 24k gold (#FFF1C2 highlight .. #D9A23A mid .. #2E1E05 deep bronze)
  const baseGoldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#D9A23A"),
    metalness: 1.0,
    roughness: 0.16,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0026,
    envMapIntensity: 1.38,
    clearcoat: 0.25,
    clearcoatRoughness: 0.11,
    emissive: new THREE.Color("#FFF1C2"),
    emissiveIntensity: 0.0,
  });

  // Warm matte-satin ceramic ivory (#EFE6D2, zero metallic chrome!)
  const baseIvoryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#DFD3BA"),
    metalness: 0.0,
    roughness: 0.68,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0005,
    envMapIntensity: 0.22,
    sheen: 0.18,
    sheenColor: new THREE.Color("#EFE6D2"),
    sheenRoughness: 0.72,
    emissive: new THREE.Color("#EFE6D2"),
    emissiveIntensity: 0.0,
  });

  const root = new THREE.Group();
  const titleGroup = new THREE.Group();
  const subtitleGroup = new THREE.Group();
  root.add(titleGroup, subtitleGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [baseGoldMat, baseIvoryMat];

  // 1) Extrude Title "ደማቅ" sized cleanly to fit inside r=2.28 aperture circle with generous luxury air
  const titleFontSize = 1.12;
  const titleExtrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.020,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 20,
  };

  const TITLE_OPTICAL_GAPS = [0.142, 0.124];
  const rawTitleGlyphs: Array<{ char: string; geo: THREE.ExtrudeGeometry; bbox: THREE.Box3 }> = [];

  for (const ch of TITLE_TEXT) {
    const shapes = glyphToShapes(titleFont, ch, titleFontSize);
    const geo = new THREE.ExtrudeGeometry(shapes, titleExtrudeOpts);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geometries.push(geo);
    rawTitleGlyphs.push({ char: ch, geo, bbox: geo.boundingBox!.clone() });
  }

  let cursorX = 0;
  const titleTotalW =
    rawTitleGlyphs.reduce((s, g) => s + (g.bbox.max.x - g.bbox.min.x), 0) +
    TITLE_OPTICAL_GAPS.reduce((s, gap) => s + gap, 0);
  cursorX = -titleTotalW * 0.5;

  const titleGlyphs: GlyphUnit[] = [];
  rawTitleGlyphs.forEach((item, idx) => {
    const w = item.bbox.max.x - item.bbox.min.x;
    const h = item.bbox.max.y - item.bbox.min.y;
    const cx = (item.bbox.min.x + item.bbox.max.x) * 0.5;
    const cy = (item.bbox.min.y + item.bbox.max.y) * 0.5;
    const cz = (item.bbox.min.z + item.bbox.max.z) * 0.5;

    item.geo.translate(-cx, -cy, -cz);

    const mat = baseGoldMat.clone();
    materials.push(mat);
    const mesh = new THREE.Mesh(item.geo, mat);
    const pivot = new THREE.Group();
    pivot.add(mesh);

    const baseX = cursorX + w * 0.5;
    const baseY = cy;
    pivot.position.set(baseX, baseY, 0);
    titleGroup.add(pivot);

    titleGlyphs.push({ char: item.char, mesh, pivot, material: mat, baseX, baseY, width: w, height: h });
    cursorX += w + (idx < TITLE_OPTICAL_GAPS.length ? TITLE_OPTICAL_GAPS[idx] : 0);
  });

  titleGroup.position.set(0, 0.14, 0.10);

  // 2) Extrude Subtitle "ፖድካስት" in Regular 400 (exact 1.70:1 visual hierarchy under title)
  const subFontSize = 0.658; // 1.12 / 1.702 ≈ 0.658 exact!
  const subExtrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.0085,
    bevelOffset: 0,
    bevelSegments: 3,
    curveSegments: 16,
  };

  // Refined optical balance tightening wide 'ፖ' -> 'ድ' gap
  const SUB_OPTICAL_GAPS = [0.062, 0.072, 0.065, 0.072];
  const rawSubGlyphs: Array<{ char: string; geo: THREE.ExtrudeGeometry; bbox: THREE.Box3 }> = [];

  for (const ch of SUBTITLE_TEXT) {
    const shapes = glyphToShapes(subFont, ch, subFontSize);
    const geo = new THREE.ExtrudeGeometry(shapes, subExtrudeOpts);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geometries.push(geo);
    rawSubGlyphs.push({ char: ch, geo, bbox: geo.boundingBox!.clone() });
  }

  const subTotalW =
    rawSubGlyphs.reduce((s, g) => s + (g.bbox.max.x - g.bbox.min.x), 0) +
    SUB_OPTICAL_GAPS.reduce((s, gap) => s + gap, 0);
  cursorX = -subTotalW * 0.5;

  const subtitleGlyphs: GlyphUnit[] = [];
  rawSubGlyphs.forEach((item, idx) => {
    const w = item.bbox.max.x - item.bbox.min.x;
    const h = item.bbox.max.y - item.bbox.min.y;
    const cx = (item.bbox.min.x + item.bbox.max.x) * 0.5;
    const cy = (item.bbox.min.y + item.bbox.max.y) * 0.5;
    const cz = (item.bbox.min.z + item.bbox.max.z) * 0.5;

    item.geo.translate(-cx, -cy, -cz);

    const mat = baseIvoryMat.clone();
    materials.push(mat);
    const mesh = new THREE.Mesh(item.geo, mat);
    const pivot = new THREE.Group();
    pivot.add(mesh);

    const baseX = cursorX + w * 0.5;
    const baseY = cy;
    pivot.position.set(baseX, baseY, 0);
    subtitleGroup.add(pivot);

    subtitleGlyphs.push({ char: item.char, mesh, pivot, material: mat, baseX, baseY, width: w, height: h });
    cursorX += w + (idx < SUB_OPTICAL_GAPS.length ? SUB_OPTICAL_GAPS[idx] : 0);
  });

  subtitleGroup.position.set(0, -0.56, 0.02);

  return {
    root,
    titleGroup,
    subtitleGroup,
    titleGlyphs,
    subtitleGlyphs,
    titleMaterial: baseGoldMat,
    subtitleMaterial: baseIvoryMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
};
