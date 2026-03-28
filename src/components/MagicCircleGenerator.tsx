import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, RotateCcw, Copy, Check } from "lucide-react";
type Symmetry = 4 | 5 | 6 | 8;
type CoreStyle = "square" | "diamond" | "hex";
type NodeSymbolFamily = "diamond" | "rosette" | "flame" | "star" | "leaf";
type CenterSigil = "squareSpiral" | "interlock" | "trident" | "ringEye";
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
  nodeFamily: NodeSymbolFamily;
  centerSigil: CenterSigil;
  pointerStyle: PointerStyle;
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
  nodeFamily: "diamond",
  centerSigil: "interlock",
  pointerStyle: "triangle",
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

function NodeSymbol({ family }: { family: NodeSymbolFamily }) {
  switch (family) {
    case "diamond":
      return (
        <>
          <path d="M 0 -12 L 12 0 L 0 12 L -12 0 Z" />
          <path d="M -7 0 L 7 0 M 0 -7 L 0 7" />
        </>
      );
    case "rosette":
      return (
        <>
          <circle cx="0" cy="-7" r="5" />
          <circle cx="7" cy="0" r="5" />
          <circle cx="0" cy="7" r="5" />
          <circle cx="-7" cy="0" r="5" />
        </>
      );
    case "flame":
      return <path d="M 0 -12 C 7 -6 9 2 0 12 C -9 2 -7 -6 0 -12 Z M 0 -5 C 3 -2 4 2 0 6 C -4 2 -3 -2 0 -5 Z" />;
    case "star":
      return <path d={starPath(0, 0, 13, 4, 1, -Math.PI / 4)} />;
    case "leaf":
      return <path d="M 0 -12 C 9 -10 12 0 0 12 C -12 0 -9 -10 0 -12 Z M 0 -10 L 0 10 M 0 0 L 6 -4 M 0 3 L -5 7" />;
    default:
      return null;
  }
}

function CenterSigilGlyph({ type }: { type: CenterSigil }) {
  switch (type) {
    case "squareSpiral":
      return <path d="M -26 -26 L 26 -26 L 26 26 L -14 26 L -14 -14 L 14 -14 L 14 14 L 0 14 L 0 0" />;
    case "interlock":
      return (
        <>
          <rect x="-24" y="-24" width="22" height="22" />
          <rect x="2" y="2" width="22" height="22" />
          <path d="M -2 -13 L 13 -13 L 13 2" />
          <path d="M 2 13 L -13 13 L -13 -2" />
        </>
      );
    case "trident":
      return <path d="M 0 24 L 0 -18 M 0 -18 L -10 -6 M 0 -18 L 10 -6 M -12 4 C -6 2 -3 0 0 -4 C 3 0 6 2 12 4" />;
    case "ringEye":
      return (
        <>
          <ellipse cx="0" cy="0" rx="24" ry="14" />
          <circle cx="0" cy="0" r="6" />
          <path d="M -18 0 Q 0 -14 18 0 Q 0 14 -18 0 Z" />
        </>
      );
    default:
      return null;
  }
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
    nodeFamily,
    centerSigil,
    pointerStyle,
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
  const structuralPolygon = polygonPoints(cx, cy, nodeRingRadius, symmetry, rot);
  const structuralStar = symmetry > 4 ? starPath(cx, cy, nodeRingRadius, symmetry, structuralSkip, rot) : null;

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

        <polygon points={structuralPolygon} strokeWidth={lineMain} />
        {structuralStar && <path d={structuralStar} strokeWidth={lineMain} opacity={0.95} />}

        {nodePoints.map((p, i) => (
          <line key={`spoke-${i}`} x1={cx} y1={cy} x2={p.x} y2={p.y} strokeWidth={lineMinor} opacity={0.6} />
        ))}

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
              <NodeSymbol family={nodeFamily} />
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
        <circle cx={cx} cy={cy} r={coreRadius * 0.42} strokeWidth={lineMinor} />
        <circle cx={cx} cy={cy} r={coreRadius * 0.22} strokeWidth={lineMinor} />

        <g transform={`translate(${cx} ${cy})`} strokeWidth={lineMain}>
          <CenterSigilGlyph type={centerSigil} />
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

function downloadSvg() {
  const svg = document.getElementById("magic-seal-svg");
  if (!svg) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svg);
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "magic-seal.svg";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function copySvg() {
  const svg = document.getElementById("magic-seal-svg");
  if (!svg) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svg);
  try {
    await navigator.clipboard.writeText(source);
    return true;
  } catch (err) {
    console.error("Failed to copy SVG: ", err);
    return false;
  }
}

export default function MagicCircleGenerator() {
  const [params, setParams] = useState<Params>(DEFAULTS);
  const [copied, setCopied] = useState(false);

  const setNumber = <K extends keyof Params>(key: K, value: Params[K]) => {
    setParams((p) => ({ ...p, [key]: value }));
  };

  const handleCopy = async () => {
    const success = await copySvg();
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="rounded-3xl border-slate-200 bg-white text-slate-900 shadow-xl">
          <CardHeader>
            <CardTitle className="text-xl font-semibold tracking-tight">Magic Circle Generator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-3 gap-2">
              <Button className="rounded-2xl" onClick={() => setParams(DEFAULTS)} variant="secondary">
                <RotateCcw className="mr-2 h-4 w-4" /> Reset
              </Button>
              <Button className="rounded-2xl" onClick={downloadSvg} variant="secondary">
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
              <Button className="rounded-2xl bg-slate-100 text-slate-900 hover:bg-slate-200" onClick={handleCopy}>
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? "Copied" : "Copy SVG"}
              </Button>
            </div>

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
                <Label>Node family</Label>
                <Select value={params.nodeFamily} onValueChange={(v) => setNumber("nodeFamily", v as NodeSymbolFamily)}>
                  <SelectTrigger className="rounded-2xl border-slate-300 bg-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diamond">Diamond</SelectItem>
                    <SelectItem value="rosette">Rosette</SelectItem>
                    <SelectItem value="flame">Flame</SelectItem>
                    <SelectItem value="star">Star</SelectItem>
                    <SelectItem value="leaf">Leaf</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Center sigil</Label>
                <Select value={params.centerSigil} onValueChange={(v) => setNumber("centerSigil", v as CenterSigil)}>
                  <SelectTrigger className="rounded-2xl border-slate-300 bg-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="interlock">Interlock</SelectItem>
                    <SelectItem value="squareSpiral">Square spiral</SelectItem>
                    <SelectItem value="trident">Trident</SelectItem>
                    <SelectItem value="ringEye">Ring eye</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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
            </div>

            <SliderRow label="Outer radius" value={params.outerRadius} min={220} max={420} step={2} onChange={(v) => setNumber("outerRadius", v)} />
            <SliderRow label="Outer band" value={params.outerBand} min={8} max={40} step={1} onChange={(v) => setNumber("outerBand", v)} />
            <SliderRow label="Glyph count" value={params.glyphCount} min={12} max={96} step={1} onChange={(v) => setNumber("glyphCount", v)} />
            <SliderRow label="Inner rings" value={params.innerRingCount} min={1} max={5} step={1} onChange={(v) => setNumber("innerRingCount", v)} />
            <SliderRow label="Node ring radius" value={params.nodeRingRadius} min={150} max={300} step={1} onChange={(v) => setNumber("nodeRingRadius", v)} />
            <SliderRow label="Node radius" value={params.nodeRadius} min={20} max={70} step={1} onChange={(v) => setNumber("nodeRadius", v)} />
            <SliderRow label="Core radius" value={params.coreRadius} min={40} max={140} step={1} onChange={(v) => setNumber("coreRadius", v)} />
            <SliderRow label="Main line" value={params.lineMain} min={1} max={6} step={0.2} onChange={(v) => setNumber("lineMain", v)} />
            <SliderRow label="Minor line" value={params.lineMinor} min={0.5} max={3} step={0.1} onChange={(v) => setNumber("lineMinor", v)} />
            <SliderRow label="Rotate" value={params.rotateDeg} min={0} max={360} step={1} onChange={(v) => setNumber("rotateDeg", v)} />

            <div className="grid grid-cols-2 gap-4 pt-2">
              <ToggleRow label="Glyph band" checked={params.showGlyphBand} onChange={(v) => setNumber("showGlyphBand", v)} />
              <ToggleRow label="Ticks" checked={params.showTicks} onChange={(v) => setNumber("showTicks", v)} />
              <ToggleRow label="Inner arcs" checked={params.showInnerArcs} onChange={(v) => setNumber("showInnerArcs", v)} />
              <ToggleRow label="Broken ring" checked={params.breakInnerRing} onChange={(v) => setNumber("breakInnerRing", v)} />
              <ToggleRow label="Guides" checked={params.showGuides} onChange={(v) => setNumber("showGuides", v)} />
            </div>

            <div className="space-y-2 pt-2">
              <Label className="text-slate-700 font-medium">Suggested workflow</Label>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600 leading-relaxed">
                Start with structure only. Tune symmetry, outer radius, node ring radius, and core radius. Then enable glyphs. Export SVG and simplify further for engraving.
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-700 font-medium">SVG file name</Label>
              <Input value="magic-seal.svg" readOnly className="rounded-2xl border-slate-300 bg-white" />
            </div>
          </CardContent>
        </Card>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex items-center justify-center rounded-[2rem] border border-slate-200 bg-white p-4 shadow-xl"
        >
          <MagicSeal params={params} />
        </motion.div>
      </div>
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
