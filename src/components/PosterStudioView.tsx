import React, { useState, useRef, useMemo } from "react";
import {
  Sparkles,
  Download,
  Printer,
  Sliders,
  Palette,
  Shield,
  AlertTriangle,
  Zap,
  HardHat,
  Flame,
  Lock,
  FileCode,
  Image as ImageIcon,
  Copy,
  Check,
  Eye,
  RefreshCw,
} from "lucide-react";
import { SafetyCampaign } from "../types";
import {
  generatePosterSVG,
  downloadPosterAsPNG,
  downloadPosterAsSVG,
  PosterSVGData,
} from "../utils/posterSvg";

interface PosterStudioViewProps {
  campaign: SafetyCampaign;
}

type PaletteType = "yellow" | "orange" | "red" | "green" | "cyan" | "dark";
type StyleType = "industrial" | "swiss" | "comic" | "blueprint";

export const PosterStudioView: React.FC<PosterStudioViewProps> = ({ campaign }) => {
  const posterConcept = campaign.multimediaConcepts?.posterConcept;

  const [headline, setHeadline] = useState(
    posterConcept?.headline || "YOUR HARNESS IS NOT A BURDEN. IT IS YOUR LIFE."
  );
  const [subheadline, setSubheadline] = useState(
    posterConcept?.subheadline || campaign.slogan || "100% Tie-Off. Zero Compromise."
  );
  const [callToAction, setCallToAction] = useState(
    posterConcept?.callToAction || "Inspect before use. Connect with intention. Protect every step."
  );
  const [selectedPalette, setSelectedPalette] = useState<PaletteType>("yellow");
  const [selectedStyle, setSelectedStyle] = useState<StyleType>("industrial");
  const [selectedIcon, setSelectedIcon] = useState<"shield" | "alert" | "zap" | "hardhat" | "flame" | "lock">("shield");
  const [viewMode, setViewMode] = useState<"svgCanvas" | "styledPreview">("svgCanvas");
  const [showCode, setShowCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);

  const svgContainerRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  // Map palette to hex for generatePosterSVG
  const getPaletteHex = (p: PaletteType): string => {
    switch (p) {
      case "yellow":
        return "#FFC107";
      case "orange":
        return "#FF5F1F";
      case "red":
        return "#E11D48";
      case "green":
        return "#10B981";
      case "cyan":
        return "#0284C7";
      case "dark":
      default:
        return "#1C1C1C";
    }
  };

  const getPaletteClasses = () => {
    switch (selectedPalette) {
      case "yellow":
        return {
          bg: "bg-amber-400 text-slate-950",
          accentBg: "bg-slate-950 text-amber-400",
          border: "border-slate-950",
          badge: "bg-slate-950 text-amber-300",
        };
      case "orange":
        return {
          bg: "bg-orange-500 text-white",
          accentBg: "bg-slate-950 text-orange-400",
          border: "border-slate-950",
          badge: "bg-slate-950 text-orange-300",
        };
      case "red":
        return {
          bg: "bg-rose-600 text-white",
          accentBg: "bg-slate-950 text-rose-400",
          border: "border-slate-950",
          badge: "bg-slate-950 text-rose-300",
        };
      case "green":
        return {
          bg: "bg-emerald-600 text-white",
          accentBg: "bg-slate-950 text-emerald-300",
          border: "border-slate-950",
          badge: "bg-slate-950 text-emerald-300",
        };
      case "cyan":
        return {
          bg: "bg-cyan-600 text-white",
          accentBg: "bg-slate-950 text-cyan-300",
          border: "border-slate-950",
          badge: "bg-slate-950 text-cyan-300",
        };
      case "dark":
      default:
        return {
          bg: "bg-slate-950 text-slate-100",
          accentBg: "bg-amber-500 text-slate-950",
          border: "border-slate-800",
          badge: "bg-amber-500/20 text-amber-300 border border-amber-500/40",
        };
    }
  };

  const palette = getPaletteClasses();

  // Generated SVG Markup with clean text wrapping
  const currentSvgMarkup = useMemo(() => {
    return generatePosterSVG({
      mainHeadline: headline,
      subheadline: subheadline,
      directivePrompt: callToAction,
      paletteColor: getPaletteHex(selectedPalette),
    });
  }, [headline, subheadline, callToAction, selectedPalette]);

  const handleDownloadPNG = () => {
    setIsExportingPng(true);
    try {
      // Find rendered SVG element in DOM or pass raw SVG markup
      const svgElement = svgContainerRef.current?.querySelector("svg");
      const target = svgElement || currentSvgMarkup;
      downloadPosterAsPNG(target, `SafetyPoster_${campaign.id || "Site"}.png`);
    } catch (e) {
      console.error("Error exporting poster as PNG:", e);
    } finally {
      setTimeout(() => setIsExportingPng(false), 800);
    }
  };

  const handleDownloadSVG = () => {
    downloadPosterAsSVG(currentSvgMarkup, `SafetyPoster_${campaign.id || "Site"}.svg`);
  };

  const handleCopySvgCode = () => {
    navigator.clipboard.writeText(currentSvgMarkup);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-6">
      {/* Top Action & Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-sm bg-white border border-[#1C1C1C]/10 shadow-sm">
        <div>
          <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-[#FF5F1F] mb-1">
            <Palette className="w-3.5 h-3.5" />
            <span>Frontend SVG Module &bull; Text-Wrapped Canvas Engine</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif italic text-[#1C1C1C]">
            Site Poster &amp; Signage Studio
          </h2>
          <p className="text-xs text-[#1C1C1C]/60 font-serif italic mt-0.5">
            Dynamically wrapped SVG markup generator with high-resolution 1600&times;2400 PNG gallery export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center p-1 bg-[#F5F2ED] rounded-sm border border-[#1C1C1C]/10 text-xs">
            <button
              onClick={() => setViewMode("svgCanvas")}
              className={`px-3 py-1.5 rounded-sm font-bold uppercase tracking-wider text-[10px] transition cursor-pointer ${
                viewMode === "svgCanvas"
                  ? "bg-[#1C1C1C] text-white shadow-sm"
                  : "text-[#1C1C1C]/60 hover:text-[#1C1C1C]"
              }`}
            >
              Standard SVG Canvas
            </button>
            <button
              onClick={() => setViewMode("styledPreview")}
              className={`px-3 py-1.5 rounded-sm font-bold uppercase tracking-wider text-[10px] transition cursor-pointer ${
                viewMode === "styledPreview"
                  ? "bg-[#1C1C1C] text-white shadow-sm"
                  : "text-[#1C1C1C]/60 hover:text-[#1C1C1C]"
              }`}
            >
              Responsive Frame
            </button>
          </div>

          <button
            onClick={handleDownloadPNG}
            disabled={isExportingPng}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-sm bg-[#FF5F1F] hover:bg-[#E04E13] text-white text-[11px] font-bold uppercase tracking-wider transition cursor-pointer shadow-sm disabled:opacity-50"
            title="Convert SVG to 1600x2400 PNG via Offscreen Canvas"
          >
            {isExportingPng ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5" />
            )}
            <span>{isExportingPng ? "Rasterizing..." : "Download PNG"}</span>
          </button>

          <button
            onClick={handleDownloadSVG}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-sm bg-white hover:bg-[#F0EFEC] text-[#1C1C1C] text-[11px] font-bold uppercase tracking-wider border border-[#1C1C1C]/10 transition cursor-pointer"
            title="Download pure vector SVG"
          >
            <Download className="w-3.5 h-3.5 text-[#FF5F1F]" />
            <span>Download SVG</span>
          </button>

          <button
            onClick={() => setShowCode(!showCode)}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-sm bg-[#F5F2ED] hover:bg-[#ECE8E1] text-[#1C1C1C] text-[11px] font-bold uppercase tracking-wider border border-[#1C1C1C]/10 transition cursor-pointer"
            title="Toggle SVG Markup View"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{showCode ? "Hide SVG" : "View SVG"}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-sm bg-[#1C1C1C] hover:bg-[#333] text-white text-[11px] font-bold uppercase tracking-wider transition cursor-pointer shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* SVG Code Drawer */}
      {showCode && (
        <div className="p-5 rounded-sm bg-[#18181B] text-white border border-[#3F3F46] shadow-xl space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-zinc-700 pb-2">
            <span className="text-zinc-400 font-bold uppercase tracking-wider text-[11px] flex items-center space-x-2">
              <FileCode className="w-4 h-4 text-[#FF5F1F]" />
              <span>Clean Text-Wrapped SVG Markup</span>
            </span>
            <button
              onClick={handleCopySvgCode}
              className="flex items-center space-x-1 px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-white rounded-sm text-xs cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? "Copied SVG" : "Copy SVG"}</span>
            </button>
          </div>
          <pre className="p-3 bg-black/60 rounded-sm overflow-x-auto text-[11px] text-emerald-400 whitespace-pre leading-relaxed">
            {currentSvgMarkup}
          </pre>
        </div>
      )}

      {/* Main Studio Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Live Controls */}
        <div className="lg:col-span-5 space-y-6 bg-white p-6 rounded-sm border border-[#1C1C1C]/10 shadow-sm">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#1C1C1C] flex items-center space-x-2 border-b border-[#1C1C1C]/10 pb-3">
            <Sliders className="w-3.5 h-3.5 text-[#FF5F1F]" />
            <span>Visual Composition Controls</span>
          </h3>

          {/* Color Palette Selector */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block mb-2">
              Color Palette (Background Canvas)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "yellow", label: "Hazard Gold", color: "bg-amber-400 text-slate-950" },
                { id: "orange", label: "Signal Orange", color: "bg-[#FF5F1F] text-white" },
                { id: "red", label: "Critical Red", color: "bg-rose-600 text-white" },
                { id: "green", label: "Safe Green", color: "bg-emerald-600 text-white" },
                { id: "cyan", label: "Tech Slate", color: "bg-cyan-700 text-white" },
                { id: "dark", label: "Carbon Dark", color: "bg-[#1C1C1C] text-[#FF5F1F] border border-black" },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPalette(p.id as PaletteType)}
                  className={`px-2.5 py-2 rounded-sm text-[11px] font-bold uppercase tracking-wider transition flex items-center justify-center space-x-1.5 cursor-pointer ${p.color} ${
                    selectedPalette === p.id ? "ring-2 ring-[#1C1C1C] scale-105 shadow-md" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Design Style */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block mb-2">
              Typography & Layout Archetype
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "industrial", label: "Bold Industrial" },
                { id: "swiss", label: "Swiss Minimalist" },
                { id: "comic", label: "Narrative High-Contrast" },
                { id: "blueprint", label: "Technical Blueprint" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStyle(s.id as StyleType)}
                  className={`p-2.5 rounded-sm text-xs font-semibold border text-left transition cursor-pointer ${
                    selectedStyle === s.id
                      ? "bg-[#FFF9F5] border-[#FF5F1F] text-[#FF5F1F] font-bold"
                      : "bg-[#F9F8F6] border-[#1C1C1C]/10 text-[#1C1C1C] hover:text-black"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Icon Selector */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block mb-2">
              Symbol & Directive Icon
            </label>
            <div className="flex space-x-2">
              {[
                { id: "shield", icon: Shield },
                { id: "alert", icon: AlertTriangle },
                { id: "zap", icon: Zap },
                { id: "hardhat", icon: HardHat },
                { id: "flame", icon: Flame },
                { id: "lock", icon: Lock },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = selectedIcon === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedIcon(item.id as any)}
                    className={`p-2.5 rounded-sm border transition cursor-pointer ${
                      isSelected
                        ? "bg-[#1C1C1C] text-[#FF5F1F] border-[#1C1C1C]"
                        : "bg-[#F9F8F6] border-[#1C1C1C]/10 text-[#1C1C1C]/60 hover:text-[#1C1C1C]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Text Inputs */}
          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block mb-1">
                Main Headline (Impact Display Text)
              </label>
              <textarea
                rows={2}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full bg-[#F9F8F6] border border-[#1C1C1C]/10 rounded-sm p-2.5 text-xs text-[#1C1C1C] font-serif focus:border-[#FF5F1F] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block mb-1">
                Subheadline (Dynamically Wrapped &lt;foreignObject&gt;)
              </label>
              <input
                type="text"
                value={subheadline}
                onChange={(e) => setSubheadline(e.target.value)}
                className="w-full bg-[#F9F8F6] border border-[#1C1C1C]/10 rounded-sm p-2 text-xs text-[#1C1C1C] font-serif focus:border-[#FF5F1F] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block mb-1">
                Directive Action Prompt (Call to Action)
              </label>
              <textarea
                rows={2}
                value={callToAction}
                onChange={(e) => setCallToAction(e.target.value)}
                className="w-full bg-[#F9F8F6] border border-[#1C1C1C]/10 rounded-sm p-2.5 text-xs text-[#1C1C1C] font-serif focus:border-[#FF5F1F] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Side: Live Poster Canvas */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center space-y-4">
          {viewMode === "svgCanvas" ? (
            /* Fix 1: Standard SVG Canvas with Dynamic Text Wrapping */
            <div className="w-full flex flex-col items-center space-y-2">
              <div
                ref={svgContainerRef}
                className="w-full max-w-md aspect-[2/3] rounded-sm shadow-2xl overflow-hidden border border-[#1C1C1C]/20 bg-white"
                dangerouslySetInnerHTML={{ __html: currentSvgMarkup }}
              />
              <span className="text-[10px] font-mono text-[#1C1C1C]/50">
                Vector 800&times;1200 SVG with &lt;foreignObject&gt; Text Wrapping
              </span>
            </div>
          ) : (
            /* Responsive HTML/CSS Frame */
            <div className="w-full flex flex-col items-center space-y-2">
              <div
                ref={posterRef}
                className={`w-full max-w-md aspect-[3/4] rounded-sm p-6 sm:p-8 flex flex-col justify-between shadow-xl transition-all relative overflow-hidden border-8 ${palette.border} ${palette.bg}`}
              >
                {/* Top Hazard Bar */}
                <div className="flex items-center justify-between border-b-2 border-current pb-3">
                  <div className="flex items-center space-x-2 font-bold uppercase text-xs tracking-widest font-serif">
                    {selectedIcon === "shield" && <Shield className="w-4 h-4 fill-current" />}
                    {selectedIcon === "alert" && <AlertTriangle className="w-4 h-4 fill-current" />}
                    {selectedIcon === "zap" && <Zap className="w-4 h-4 fill-current" />}
                    {selectedIcon === "hardhat" && <HardHat className="w-4 h-4 fill-current" />}
                    {selectedIcon === "flame" && <Flame className="w-4 h-4 fill-current" />}
                    {selectedIcon === "lock" && <Lock className="w-4 h-4 fill-current" />}
                    <span>SAFETY DIRECTIVE</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-sm bg-black/20">
                    ZERO COMPROMISE
                  </span>
                </div>

                {/* Poster Main Body */}
                <div className="my-auto space-y-5 text-center">
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold uppercase tracking-tight leading-tight">
                    {headline}
                  </h1>

                  {/* Slogan Banner Block */}
                  <div
                    className={`p-3 sm:p-4 rounded-sm font-serif font-bold uppercase tracking-wide text-xs sm:text-sm shadow-md ${palette.accentBg}`}
                  >
                    &ldquo;{subheadline}&rdquo;
                  </div>

                  <p className="text-xs sm:text-sm font-serif italic leading-relaxed px-2 opacity-90">
                    {callToAction}
                  </p>
                </div>

                {/* Bottom Footer Stamp */}
                <div className="pt-3 border-t border-current/30 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest opacity-80">
                  <span>{campaign.industry}</span>
                  <span>SafetyStory AI &bull; Protocol</span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#1C1C1C]/50">
                Responsive CSS Presentation View
              </span>
            </div>
          )}

          {/* Quick Action Footer */}
          <div className="flex items-center space-x-3 text-xs pt-2">
            <button
              onClick={handleDownloadPNG}
              className="flex items-center space-x-1 text-[#FF5F1F] font-bold uppercase tracking-wider hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export High-Res PNG (1600&times;2400)</span>
            </button>
            <span className="text-zinc-300">&bull;</span>
            <button
              onClick={handleDownloadSVG}
              className="flex items-center space-x-1 text-[#1C1C1C] font-bold uppercase tracking-wider hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export SVG Vector</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
