import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, RotateCcw, Copy, Check, ChevronsUpDown, Save, Trash2, Star } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type SavedDesign = {
  id: string;
  name: string;
  timestamp: number;
  params: Params;
};

type Symmetry = 4 | 5 | 6 | 8;
type CoreStyle = "square" | "diamond" | "hex";
type CenterSigil = string;
type PointerStyle = "triangle" | "fork" | "diamond";

type Params = {
  size: number;
  symmetry: Symmetry;
  outerRadius: number;
  outerBand: number;
  glyphBandGap: number;
  glyphCount: number;
  innerRingCount: number;
  nodeRadius: number;
  lineMain: number;
  lineMinor: number;
  ringInsetStep: number;
  nodeRingRadius: number;
  coreRadius: number;
  coreStyle: CoreStyle;
  centerSigil: CenterSigil;
  pointerStyle: PointerStyle;
  nodeSymbols: string[];
  nodeSymbolScales: number[];
  centerSymbolScale: number;
  rotateDeg: number;
  showGlyphBand: boolean;
  showTicks: boolean;
  showInnerArcs: boolean;
  showGuides: boolean;
  breakInnerRing: boolean;
};

const DEFAULTS: Params = {
  size: 900,
  symmetry: 6,
  outerRadius: 380,
  outerBand: 24,
  glyphBandGap: 18,
  glyphCount: 48,
  innerRingCount: 3,
  nodeRadius: 42,
  lineMain: 3,
  lineMinor: 1.4,
  ringInsetStep: 28,
  nodeRingRadius: 255,
  coreRadius: 92,
  coreStyle: "square",
  centerSigil: "interlock",
  pointerStyle: "triangle",
  nodeSymbols: Array(8).fill("diamond"),
  nodeSymbolScales: Array(8).fill(1),
  centerSymbolScale: 1,
  rotateDeg: 0,
  showGlyphBand: true,
  showTicks: true,
  showInnerArcs: true,
  showGuides: false,
  breakInnerRing: true,
};

const TAU = Math.PI * 2;

function polar(cx: number, cy: number, r: number, a: number) {
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

function range(n: number) {
  return Array.from({ length: n }, (_, i) => i);
}

function polygonPoints(cx: number, cy: number, r: number, n: number, rot = -Math.PI / 2) {
  return range(n)
    .map((i) => {
      const p = polar(cx, cy, r, rot + (i * TAU) / n);
      return `${p.x},${p.y}`;
    })
    .join(" ");
}

function starPath(cx: number, cy: number, r: number, n: number, skip = 2, rot = -Math.PI / 2) {
  const pts = range(n).map((i) => polar(cx, cy, r, rot + (i * TAU) / n));
  let d = "";
  let idx = 0;
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) {
    const p = pts[idx];
    d += `${i === 0 ? "M" : "L"} ${p.x} ${p.y} `;
    seen.add(idx);
    idx = (idx + skip) % n;
  }
  return `${d}Z`;
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number) {
  const p1 = polar(cx, cy, r, start);
  const p2 = polar(cx, cy, r, end);
  const delta = ((end - start) % TAU + TAU) % TAU;
  const largeArc = delta > Math.PI ? 1 : 0;
  return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${largeArc} 1 ${p2.x} ${p2.y}`;
}

function trimLine(p1: { x: number; y: number }, p2: { x: number; y: number }, r1: number, r2: number) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist <= r1 + r2) return null;
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x1: p1.x + ux * r1,
    y1: p1.y + uy * r1,
    x2: p2.x - ux * r2,
    y2: p2.y - uy * r2,
  };
}

function runeForIndex(i: number) {
  const shapes = [
    "M -4 6 L -4 -6 L 4 -6",
    "M -5 6 L 0 -6 L 5 6",
    "M -4 -6 L 4 -6 L 0 0 L 4 6",
    "M -5 -6 L -1 -6 L 4 6 L -5 6",
    "M -4 -6 L -4 6 M -4 0 L 4 -6 M -4 0 L 4 6",
    "M -4 -6 L 4 -6 M 0 -6 L 0 6 M -4 6 L 4 6",
    "M -5 -6 L 5 0 L -5 6",
    "M -4 -6 L 4 0 L -4 6 M -1 0 L 5 0",
  ];
  return shapes[i % shapes.length];
}

const BASE_ICONS: Record<string, string> = {
  "diamond": "Diamond",
  "rosette": "Rosette",
  "flame": "Flame",
  "star": "Star",
  "leaf": "Leaf",
};

const SPECIAL_CENTERS: Record<string, string> = {
  "squareSpiral": "Square spiral",
  "interlock": "Interlock",
  "trident": "Trident",
  "ringEye": "Ring eye",
};

function getSymbolLabel(key: string) {
  if (key in BASE_ICONS) return BASE_ICONS[key];
  if (key in SPECIAL_CENTERS) return SPECIAL_CENTERS[key];
  if (key === "none") return "None";
  return key.replace("mdi", "").replace(/([A-Z])/g, ' $1').trim();
}

const PATH_CACHE: Record<string, string> = {};

function IconBrowser({ value, onChange }: { value: string, onChange: (v: string, path?: string) => void }) {
  const [open, setOpen] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [search, setSearch] = useState("");
  const [icons, setIcons] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [favorites, setFavorites] = useState<any[]>(() => {
    try {
      const favs = localStorage.getItem("magicCircleIconFavorites");
      return favs ? JSON.parse(favs) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("magicCircleIconFavorites", JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (icon: any) => {
    setFavorites(prev => {
      const isFav = prev.some(f => f.id === icon.id);
      if (isFav) {
        return prev.filter(f => f.id !== icon.id);
      } else {
        return [...prev, icon];
      }
    });
  };

  useEffect(() => {
    if (tags.length === 0) {
      fetch("/api/tags").then(r => r.json()).then(setTags).catch(e => console.error(e));
    }
  }, [tags.length]);

  useEffect(() => {
    if (!open) return;
    if (selectedTag === "favorites") return;

    setLoading(true);
    const q = new URLSearchParams();
    if (selectedTag) q.set("tag", selectedTag);
    if (search) q.set("search", search);
    q.set("limit", "150");

    fetch(`/api/icons?${q.toString()}`)
      .then(r => r.json())
      .then(d => {
        setIcons(d.items);
        d.items.forEach((i: any) => { PATH_CACHE[i.id] = i.path; });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [open, selectedTag, search]);

  useEffect(() => {
    if (open && selectedTag === "favorites") {
      setLoading(false);
      let filtered = favorites;
      if (search) {
        filtered = favorites.filter(f => f.name.toLowerCase().includes(search.toLowerCase()) || f.id.toLowerCase().includes(search.toLowerCase()));
      }
      setIcons(filtered);
    }
  }, [open, selectedTag, search, favorites]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between h-8 text-xs font-normal border-slate-300">
          <span className="truncate">{getSymbolLabel(value || "none")}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-5xl h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-50 border-none shadow-2xl sm:rounded-[2rem]">
        <DialogTitle className="sr-only">Icon Browser</DialogTitle>
        <DialogDescription className="sr-only">Browse and search for icons</DialogDescription>

        <div className="flex h-full min-h-0">
          <div className="w-64 border-r border-slate-200 bg-white flex flex-col">
            <div className="p-4 border-b border-slate-100 flex items-center justify-center bg-slate-50/50">
              <span className="font-semibold text-slate-700 tracking-tight">Icon Library</span>
            </div>
            <div className="overflow-y-auto p-3 flex-1 flex flex-col gap-1">
              <button onClick={() => setSelectedTag("")} className={cn("text-left px-3 py-2 rounded-xl text-sm transition-colors", !selectedTag ? "bg-indigo-50 text-indigo-700 font-medium" : "hover:bg-slate-100 text-slate-600")}>All Icons</button>
              <button onClick={() => setSelectedTag("favorites")} className={cn("text-left px-3 py-2 rounded-xl text-sm transition-colors flex justify-between items-center", selectedTag === "favorites" ? "bg-amber-50 text-amber-700 font-medium" : "hover:bg-slate-100 text-slate-600")}>
                Favorites {favorites.length > 0 && <span className="bg-slate-200/60 text-slate-500 text-[10px] px-2 py-0.5 rounded-full">{favorites.length}</span>}
              </button>
              {tags.map(t => (
                <button key={t} onClick={() => setSelectedTag(t)} className={cn("text-left px-3 py-2 rounded-xl text-sm transition-colors", selectedTag === t ? "bg-indigo-50 text-indigo-700 font-medium" : "hover:bg-slate-100 text-slate-600")}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col bg-slate-50 relative">
            <div className="p-6 border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-10">
              <Input placeholder="Search 7400+ icons..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-md h-12 rounded-2xl bg-white border-slate-300 shadow-sm text-base" />
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loading ? <div className="text-center text-slate-500 py-12 flex items-center justify-center"><div className="animate-spin w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full mr-3"></div> Loading visuals...</div> : (
                <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 pb-12">
                  {(!search && !selectedTag) && ["none", ...Object.keys(BASE_ICONS), ...Object.keys(SPECIAL_CENTERS)].map(id => (
                    <button key={id} onClick={() => { onChange(id); setOpen(false); }} className="flex flex-col items-center justify-center p-3 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md transition-all gap-2 aspect-square text-slate-700 hover:text-indigo-700 group">
                      <span className="text-[11px] font-medium text-center leading-tight">{getSymbolLabel(id)}</span>
                    </button>
                  ))}

                  {icons.map(icon => {
                    const isFav = favorites.some(f => f.id === icon.id);
                    return (
                      <div key={icon.id} className="relative group">
                        <button onClick={() => { onChange(icon.id, icon.path); setOpen(false); }} className="w-full h-full flex flex-col items-center justify-center p-3 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md transition-all gap-2 aspect-square text-slate-500 hover:text-indigo-700">
                          <svg viewBox="0 0 24 24" className="w-8 h-8 group-hover:scale-110 transition-transform">
                            <path d={icon.path} fill="currentColor" />
                          </svg>
                          <span className="text-[10px] font-medium text-center leading-tight line-clamp-2 truncate w-full px-1">{icon.name.replace(/-/g, ' ')}</span>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); toggleFavorite(icon); }} className={cn("absolute top-1 right-1 p-1.5 rounded-full transition-opacity cursor-pointer", isFav ? "opacity-100 text-amber-500 hover:bg-amber-50" : "opacity-0 group-hover:opacity-100 text-slate-300 hover:text-amber-500 hover:bg-slate-100")}>
                          <Star className="w-4 h-4" strokeWidth={isFav ? 0 : 2} fill={isFav ? "currentColor" : "none"} />
                        </button>
                      </div>
                    )
                  })}

                  {icons.length === 0 && !(!search && !selectedTag) && (
                    <div className="col-span-full py-12 text-center text-slate-500">No icons found. Try a different search.</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NodeSymbol({ id, scale }: { id: string; scale: number; }) {
  if (!id || id === "none") return null;

  const mdiPath = PATH_CACHE[id];
  if (mdiPath) {
    return (
      <g transform={`scale(${scale * 0.9}) translate(-12, -12)`}>
        <path d={mdiPath} fill="currentColor" stroke="none" />
      </g>
    );
  }

  let content = null;
  switch (id) {
    case "diamond":
      content = (
        <>
          <path d="M 0 -12 L 12 0 L 0 12 L -12 0 Z" />
          <path d="M -7 0 L 7 0 M 0 -7 L 0 7" />
        </>
      );
      break;
    case "rosette":
      content = (
        <>
          <circle cx="0" cy="-7" r="5" />
          <circle cx="7" cy="0" r="5" />
          <circle cx="0" cy="7" r="5" />
          <circle cx="-7" cy="0" r="5" />
        </>
      );
      break;
    case "flame":
      content = <path d="M 0 -12 C 7 -6 9 2 0 12 C -9 2 -7 -6 0 -12 Z M 0 -5 C 3 -2 4 2 0 6 C -4 2 -3 -2 0 -5 Z" />;
      break;
    case "star":
      content = <path d={starPath(0, 0, 13, 4, 1, -Math.PI / 4)} />;
      break;
    case "leaf":
      content = <path d="M 0 -12 C 9 -10 12 0 0 12 C -12 0 -9 -10 0 -12 Z M 0 -10 L 0 10 M 0 0 L 6 -4 M 0 3 L -5 7" />;
      break;
    default:
      return null;
  }
  return <g transform={`scale(${scale})`}>{content}</g>;
}

function CenterSigilGlyph({ type, scale }: { type: string; scale: number }) {
  const mdiPath = PATH_CACHE[type];
  if (mdiPath) {
    return (
      <g transform={`scale(${scale * 2.5}) translate(-12, -12)`}>
        <path d={mdiPath} fill="currentColor" stroke="none" />
      </g>
    );
  }

  let content = null;
  switch (type) {
    case "squareSpiral":
      content = <path d="M -26 -26 L 26 -26 L 26 26 L -14 26 L -14 -14 L 14 -14 L 14 14 L 0 14 L 0 0" />;
      break;
    case "interlock":
      content = (
        <>
          <rect x="-24" y="-24" width="22" height="22" />
          <rect x="2" y="2" width="22" height="22" />
          <path d="M -2 -13 L 13 -13 L 13 2" />
          <path d="M 2 13 L -13 13 L -13 -2" />
        </>
      );
      break;
    case "trident":
      content = <path d="M 0 24 L 0 -18 M 0 -18 L -10 -6 M 0 -18 L 10 -6 M -12 4 C -6 2 -3 0 0 -4 C 3 0 6 2 12 4" />;
      break;
    case "ringEye":
      content = (
        <>
          <ellipse cx="0" cy="0" rx="24" ry="14" />
          <circle cx="0" cy="0" r="6" />
          <path d="M -18 0 Q 0 -14 18 0 Q 0 14 -18 0 Z" />
        </>
      );
      break;
    default:
      return null;
  }
  return <g transform={`scale(${scale})`}>{content}</g>;
}

function Pointer({ style }: { style: PointerStyle }) {
  switch (style) {
    case "triangle":
      return <path d="M 0 -12 L 10 8 L -10 8 Z" />;
    case "fork":
      return <path d="M 0 -12 L 0 10 M 0 -12 L -8 -2 M 0 -12 L 8 -2 M -8 10 L 0 2 L 8 10" />;
    case "diamond":
      return <path d="M 0 -12 L 8 0 L 0 12 L -8 0 Z" />;
    default:
      return null;
  }
}

function MagicSeal({ params }: { params: Params }) {
  const {
    size,
    symmetry,
    outerRadius,
    outerBand,
    glyphBandGap,
    glyphCount,
    innerRingCount,
    nodeRadius,
    lineMain,
    lineMinor,
    ringInsetStep,
    nodeRingRadius,
    coreRadius,
    coreStyle,
    centerSigil,
    pointerStyle,
    nodeSymbols,
    nodeSymbolScales,
    rotateDeg,
    showGlyphBand,
    showTicks,
    showInnerArcs,
    showGuides,
    breakInnerRing,
  } = params;

  const cx = size / 2;
  const cy = size / 2;
  const rot = (rotateDeg * Math.PI) / 180 - Math.PI / 2;

  const rings = useMemo(() => {
    const outerInner = outerRadius - outerBand;
    const glyphOuter = outerInner - glyphBandGap;
    const glyphInner = glyphOuter - 24;
    const structureR = nodeRingRadius;
    const innerRings = range(innerRingCount).map((i) => structureR - 38 - i * ringInsetStep);
    return { outerInner, glyphOuter, glyphInner, structureR, innerRings };
  }, [outerRadius, outerBand, glyphBandGap, nodeRingRadius, innerRingCount, ringInsetStep]);

  const nodeAngles = range(symmetry).map((i) => rot + (i * TAU) / symmetry);
  const nodePoints = nodeAngles.map((a) => polar(cx, cy, nodeRingRadius, a));

  const structuralSkip = symmetry === 4 ? 1 : 2;

  const structuralPolygonLines = range(symmetry).map(i => {
    const p1 = nodePoints[i];
    const p2 = nodePoints[(i + 1) % symmetry];
    return trimLine(p1, p2, nodeRadius, nodeRadius);
  }).filter((l): l is NonNullable<typeof l> => l !== null);

  const structuralStarLines = symmetry > 4 ? range(symmetry).map(i => {
    const p1 = nodePoints[i];
    const p2 = nodePoints[(i + structuralSkip) % symmetry];
    return trimLine(p1, p2, nodeRadius, nodeRadius);
  }).filter((l): l is NonNullable<typeof l> => l !== null) : [];

  const corePolygonPoints =
    coreStyle === "hex"
      ? polygonPoints(cx, cy, coreRadius, 6, rot)
      : polygonPoints(cx, cy, coreRadius, 4, coreStyle === "diamond" ? rot : rot + Math.PI / 4);

  const coreInnerPolygonPoints =
    coreStyle === "hex"
      ? polygonPoints(cx, cy, coreRadius * 0.67, 6, rot)
      : polygonPoints(cx, cy, coreRadius * 0.67, 4, coreStyle === "diamond" ? rot : rot + Math.PI / 4);

  const glyphs = range(glyphCount).map((i) => {
    const a = rot + (i * TAU) / glyphCount;
    const p = polar(cx, cy, (rings.glyphOuter + rings.glyphInner) / 2, a);
    const tangentDeg = (a * 180) / Math.PI + 90;
    return { i, x: p.x, y: p.y, rot: tangentDeg };
  });

  const tickCount = symmetry * 12;
  const ticks = range(tickCount).map((i) => {
    const a = rot + (i * TAU) / tickCount;
    const r1 = outerRadius - 8;
    const r2 = outerRadius - (i % 3 === 0 ? 18 : 13);
    return { p1: polar(cx, cy, r1, a), p2: polar(cx, cy, r2, a) };
  });

  const innerArcs = nodeAngles.map((a) => {
    const seg = TAU / symmetry;
    const pad = seg * 0.16;
    return {
      r: nodeRingRadius - 60,
      start: a + pad,
      end: a + seg - pad,
    };
  });

  const brokenArcSeg = TAU / symmetry;
  const brokenArcs = nodeAngles.map((a) => ({
    start: a + brokenArcSeg * 0.12,
    end: a + brokenArcSeg * 0.88,
  }));

  return (
    <svg
      id="magic-seal-svg"
      width="100%"
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      className="max-w-[900px] rounded-3xl bg-white shadow-2xl"
    >
      <rect width={size} height={size} fill="#ffffff" />

      <g stroke="#0f172a" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx={cx} cy={cy} r={outerRadius} strokeWidth={lineMain} />
        <circle cx={cx} cy={cy} r={rings.outerInner} strokeWidth={lineMain} />

        {showGlyphBand && (
          <>
            <circle cx={cx} cy={cy} r={rings.glyphOuter} strokeWidth={lineMinor} />
            <circle cx={cx} cy={cy} r={rings.glyphInner} strokeWidth={lineMinor} />
          </>
        )}

        {showTicks &&
          ticks.map((t, i) => (
            <line key={i} x1={t.p1.x} y1={t.p1.y} x2={t.p2.x} y2={t.p2.y} strokeWidth={lineMinor} opacity={0.8} />
          ))}

        {structuralPolygonLines.map((l, i) => (
          <line key={`poly-${i}`} {...l} strokeWidth={lineMain} />
        ))}
        {structuralStarLines.map((l, i) => (
          <line key={`star-${i}`} {...l} strokeWidth={lineMain} opacity={0.95} />
        ))}

        {nodeAngles.map((_, i) => {
          const l = trimLine({ x: cx, y: cy }, nodePoints[i], coreRadius, nodeRadius);
          if (!l) return null;
          return <line key={`spoke-${i}`} {...l} strokeWidth={lineMinor} opacity={0.6} />;
        })}

        {rings.innerRings.map((r, i) =>
          breakInnerRing && i === 0 ? (
            brokenArcs.map((seg, j) => (
              <path key={`broken-${i}-${j}`} d={arcPath(cx, cy, r, seg.start, seg.end)} strokeWidth={lineMinor} opacity={0.85} />
            ))
          ) : (
            <circle key={`ring-${i}`} cx={cx} cy={cy} r={r} strokeWidth={lineMinor} opacity={0.72} />
          )
        )}

        {showInnerArcs &&
          innerArcs.map((seg, i) => <path key={`arc-${i}`} d={arcPath(cx, cy, seg.r, seg.start, seg.end)} strokeWidth={lineMain} />)}

        {nodePoints.map((p, i) => (
          <g key={`node-${i}`} transform={`translate(${p.x} ${p.y})`}>
            <circle cx="0" cy="0" r={nodeRadius} strokeWidth={lineMain} />
            <circle cx="0" cy="0" r={nodeRadius - 8} strokeWidth={lineMinor} />
            <g strokeWidth={lineMinor}>
              <NodeSymbol id={nodeSymbols[i % nodeSymbols.length]} scale={nodeSymbolScales[i % nodeSymbolScales.length]} />
            </g>
          </g>
        ))}

        {nodeAngles.map((a, i) => {
          const p = polar(cx, cy, outerRadius + 14, a);
          return (
            <g key={`pointer-${i}`} transform={`translate(${p.x} ${p.y}) rotate(${(a * 180) / Math.PI + 90})`}>
              <g strokeWidth={lineMinor}>
                <Pointer style={pointerStyle} />
              </g>
            </g>
          );
        })}

        <polygon points={corePolygonPoints} strokeWidth={lineMain} />
        <polygon points={coreInnerPolygonPoints} strokeWidth={lineMain} />

        <g transform={`translate(${cx} ${cy})`} strokeWidth={lineMain}>
          <CenterSigilGlyph type={centerSigil} scale={params.centerSymbolScale} />
        </g>

        {showGlyphBand &&
          glyphs.map((g) => (
            <g key={`glyph-${g.i}`} transform={`translate(${g.x} ${g.y}) rotate(${g.rot})`} strokeWidth={lineMinor}>
              <path d={runeForIndex(g.i)} />
            </g>
          ))}

        {showGuides && (
          <g opacity={0.25}>
            <line x1={cx} y1="0" x2={cx} y2={size} strokeWidth="1" strokeDasharray="6 8" />
            <line x1="0" y1={cy} x2={size} y2={cy} strokeWidth="1" strokeDasharray="6 8" />
            <circle cx={cx} cy={cy} r={nodeRingRadius} strokeWidth="1" strokeDasharray="6 8" />
          </g>
        )}
      </g>
    </svg>
  );
}

function getSvgString(): string | null {
  const svg = document.getElementById("magic-seal-svg");
  if (!svg) return null;
  const clone = svg.cloneNode(true) as SVGSVGElement;

  // Set explicit pixel dimensions on the clone to guarantee sharp canvas rasterization
  // and prevent bounding box clipping caused by relative CSS widths like "100%"
  clone.setAttribute("width", "1800");
  clone.setAttribute("height", "1800");

  const serializer = new XMLSerializer();
  return serializer.serializeToString(clone);
}

async function getPngBlob(): Promise<Blob | null> {
  const svgString = getSvgString();
  if (!svgString) return null;

  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    // 1800x1800 output matches the explicit width/height injected above (2x base size of 900)
    canvas.width = 1800;
    canvas.height = 1800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return resolve(null);

    // Fill white background for the PNG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const img = new Image();
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 1800, 1800);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => resolve(b), "image/png");
    };
    img.src = url;
  });
}

async function downloadFile(format: "svg" | "png", baseName: string) {
  let blob: Blob | null = null;
  if (format === "svg") {
    const svgStr = getSvgString();
    if (svgStr) blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  } else {
    blob = await getPngBlob();
  }

  if (!blob) return;

  const fileName = `${baseName}.${format}`;

  try {
    if ("showSaveFilePicker" in window) {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: format === "svg" ? "SVG Vector Image" : "PNG Raster Image",
            accept: {
              [`image/${format === "svg" ? "svg+xml" : "png"}`]: [`.${format}`],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    }
  } catch (err: any) {
    if (err.name === "AbortError") return;
    console.error("FS API failed, falling back", err);
  }

  // Fallback download method
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function copyPng() {
  const blob = await getPngBlob();
  if (!blob) return false;
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        [blob.type]: blob
      })
    ]);
    return true;
  } catch (err) {
    console.error("Failed to copy image to clipboard", err);
    return false;
  }
}

export default function MagicCircleGenerator() {
  const [params, setParams] = useState<Params>(DEFAULTS);
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState("magic-circle");

  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>(() => {
    try {
      const saved = localStorage.getItem("magicCircleDesigns");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("magicCircleDesigns", JSON.stringify(savedDesigns));
  }, [savedDesigns]);

  const handleSaveDesign = () => {
    const newDesign: SavedDesign = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      name: fileName || "Untitled Design",
      timestamp: Date.now(),
      params: { ...params }
    };
    setSavedDesigns(prev => [newDesign, ...prev].slice(0, 50));
  };

  const handleLoadDesign = (designParams: Params, designName: string) => {
    setParams(designParams);
    setFileName(designName);
  };

  const handleDeleteDesign = (id: string) => {
    setSavedDesigns(prev => prev.filter(d => d.id !== id));
  };

  const setNumber = <K extends keyof Params>(key: K, value: Params[K]) => {
    setParams((p) => ({ ...p, [key]: value }));
  };

  const [zoom, setZoom] = useState(1);

  const handleCopy = async () => {
    const success = await copyPng();
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    setZoom((z) => Math.min(Math.max(0.1, z - e.deltaY * 0.0015), 5));
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <div className="w-full lg:w-[420px] h-full overflow-y-auto p-4 lg:p-6 border-r border-slate-200 bg-slate-50 shrink-0 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)] z-10">
        <Card className="rounded-3xl border-slate-200 bg-white text-slate-900 shadow-sm border-none lg:shadow-xl lg:border-solid">
          <CardHeader>
            <CardTitle className="text-xl font-semibold tracking-tight">Magic Circle Generator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-2">
              <Button className="rounded-2xl" onClick={() => downloadFile("svg", fileName)} variant="secondary">
                <Download className="mr-2 h-4 w-4" /> SVG
              </Button>
              <Button className="rounded-2xl" onClick={() => downloadFile("png", fileName)} variant="secondary">
                <Download className="mr-2 h-4 w-4" /> PNG
              </Button>
              <Button className="rounded-2xl bg-slate-100 text-slate-900 hover:bg-slate-200" onClick={handleCopy}>
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? "Copied Png!" : "Copy PNG"}
              </Button>
              <Button className="rounded-2xl" onClick={() => setParams(DEFAULTS)} variant="outline">
                <RotateCcw className="mr-2 h-4 w-4" /> Reset
              </Button>
            </div>

            <ControlSection title="Global Settings">
              <div className="space-y-2">
                <Label className="text-slate-700 font-medium">Symmetry</Label>
                <Select value={String(params.symmetry)} onValueChange={(v) => setNumber("symmetry", Number(v) as Symmetry)}>
                  <SelectTrigger className="rounded-2xl border-slate-300 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="4">4</SelectItem>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="6">6</SelectItem>
                    <SelectItem value="8">8</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <SliderRow label="Rotate" value={params.rotateDeg} min={0} max={360} step={1} onChange={(v) => setNumber("rotateDeg", v)} />
              <SliderRow label="Main line" value={params.lineMain} min={1} max={6} step={0.2} onChange={(v) => setNumber("lineMain", v)} />
              <SliderRow label="Minor line" value={params.lineMinor} min={0.5} max={3} step={0.1} onChange={(v) => setNumber("lineMinor", v)} />
              <ToggleRow label="Show guides" checked={params.showGuides} onChange={(v) => setNumber("showGuides", v)} />
            </ControlSection>

            <ControlSection title="Core Elements">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Core style</Label>
                  <Select value={params.coreStyle} onValueChange={(v) => setNumber("coreStyle", v as CoreStyle)}>
                    <SelectTrigger className="rounded-2xl border-slate-300 bg-white"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="square">Square</SelectItem>
                      <SelectItem value="diamond">Diamond</SelectItem>
                      <SelectItem value="hex">Hex</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Center sigil</Label>
                  <IconBrowser value={params.centerSigil} onChange={(v) => setNumber("centerSigil", v)} />
                </div>
              </div>
              <SliderRow label="Core radius" value={params.coreRadius} min={40} max={140} step={1} onChange={(v) => setNumber("coreRadius", v)} />
              <SliderRow label="Center symbol size" value={params.centerSymbolScale} min={0.5} max={3} step={0.1} onChange={(v) => setNumber("centerSymbolScale", v)} />
            </ControlSection>

            <ControlSection title="Node Elements">
              <div className="space-y-2">
                <Label>Pointer style</Label>
                <Select value={params.pointerStyle} onValueChange={(v) => setNumber("pointerStyle", v as PointerStyle)}>
                  <SelectTrigger className="rounded-2xl border-slate-300 bg-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="triangle">Triangle</SelectItem>
                    <SelectItem value="fork">Fork</SelectItem>
                    <SelectItem value="diamond">Diamond</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <SliderRow label="Node ring radius" value={params.nodeRingRadius} min={150} max={300} step={1} onChange={(v) => setNumber("nodeRingRadius", v)} />
              <SliderRow label="Node radius" value={params.nodeRadius} min={20} max={70} step={1} onChange={(v) => setNumber("nodeRadius", v)} />

              <div className="space-y-3 pt-2">
                <Label className="text-slate-700 font-medium">Individual Node Symbols</Label>
                <div className="grid gap-3">
                  {range(params.symmetry).map(i => (
                    <div key={i} className="grid grid-cols-[1fr_120px] gap-3 items-center rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <IconBrowser
                        value={params.nodeSymbols[i] || "none"}
                        onChange={(v) => {
                          const newSyms = [...params.nodeSymbols];
                          newSyms[i] = v;
                          setNumber("nodeSymbols", newSyms);
                        }}
                      />
                      <Slider value={[params.nodeSymbolScales[i] ?? 1]} min={0.5} max={3} step={0.1} onValueChange={([v]) => {
                        const newScales = [...params.nodeSymbolScales];
                        newScales[i] = v;
                        setNumber("nodeSymbolScales", newScales);
                      }} />
                    </div>
                  ))}
                </div>
              </div>
            </ControlSection>

            <ControlSection title="Inner Rings">
              <SliderRow label="Inner rings count" value={params.innerRingCount} min={1} max={5} step={1} onChange={(v) => setNumber("innerRingCount", v)} />
              <div className="grid grid-cols-2 gap-4 mt-2">
                <ToggleRow label="Inner arcs" checked={params.showInnerArcs} onChange={(v) => setNumber("showInnerArcs", v)} />
                <ToggleRow label="Broken ring" checked={params.breakInnerRing} onChange={(v) => setNumber("breakInnerRing", v)} />
              </div>
            </ControlSection>

            <ControlSection title="Outer Band & Glyphs">
              <SliderRow label="Outer radius" value={params.outerRadius} min={220} max={420} step={2} onChange={(v) => setNumber("outerRadius", v)} />
              <SliderRow label="Outer band width" value={params.outerBand} min={8} max={40} step={1} onChange={(v) => setNumber("outerBand", v)} />
              <SliderRow label="Glyph count" value={params.glyphCount} min={12} max={96} step={1} onChange={(v) => setNumber("glyphCount", v)} />
              <div className="grid grid-cols-2 gap-4 mt-2">
                <ToggleRow label="Glyph band" checked={params.showGlyphBand} onChange={(v) => setNumber("showGlyphBand", v)} />
                <ToggleRow label="Ticks" checked={params.showTicks} onChange={(v) => setNumber("showTicks", v)} />
              </div>
            </ControlSection>

            <ControlSection title="Export Data">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-medium">Export file name</Label>
                  <Input value={fileName} onChange={(e) => setFileName(e.target.value)} className="rounded-2xl border-slate-300 bg-white" />
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 leading-relaxed shadow-sm">
                  <strong>Tip:</strong> Start with global structure. Tune symmetry, outer radius, node ring radius, and core radius. Then enable glyphs and detailing.
                </div>
              </div>
            </ControlSection>

            <ControlSection title="Saved Designs">
              <Button className="rounded-2xl w-full" onClick={handleSaveDesign} variant="outline">
                <Save className="mr-2 h-4 w-4" /> Save Current Design
              </Button>
              {savedDesigns.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 mt-4 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                  {savedDesigns.map((design) => (
                    <div key={design.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white shadow-sm hover:border-indigo-300 transition-colors group">
                      <div className="flex-1 min-w-0 mr-3 cursor-pointer" onClick={() => handleLoadDesign(design.params, design.name)}>
                        <div className="text-sm font-medium text-slate-800 truncate group-hover:text-indigo-700 transition-colors">{design.name}</div>
                        <div className="text-xs text-slate-500">{new Date(design.timestamp).toLocaleString()}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0" onClick={() => handleDeleteDesign(design.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </ControlSection>
          </CardContent>
        </Card>
      </div>

      <div
        className="flex-1 h-full relative overflow-hidden bg-slate-100 flex items-center justify-center cursor-move"
        onWheel={handleWheel}
      >
        <div className="absolute top-6 right-6 z-20 flex gap-2">
          <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur" onClick={() => setZoom(1)}>
            Reset View
          </Button>
        </div>

        <motion.div
          drag
          dragConstraints={{ left: -2000, right: 2000, top: -2000, bottom: 2000 }}
          dragElastic={0}
          dragMomentum={false}
          style={{ scale: zoom }}
          className="flex items-center justify-center rounded-[2rem] border border-slate-200 bg-white p-4 shadow-2xl active:cursor-grabbing"
        >
          <MagicSeal params={params} />
        </motion.div>
      </div>
    </div>
  );
}

function ControlSection({ title, children }: { title: string, children: React.ReactNode }) {
  return (
    <div className="space-y-4 pt-6 border-t border-slate-200 mt-2">
      <h3 className="font-semibold text-slate-800 tracking-tight text-lg flex items-center">{title}</h3>
      <div className="space-y-4 flex flex-col">{children}</div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <Label className="text-slate-700">{label}</Label>
        <span className="text-slate-500 font-medium">{value}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)} />
    </div>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 py-2">
      <Label className="text-slate-700">{label}</Label>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
