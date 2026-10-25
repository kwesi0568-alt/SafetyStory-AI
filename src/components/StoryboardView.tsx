import React, { useState, useEffect } from "react";
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Download,
  Copy,
  Check,
  Film,
  Video,
  Clock,
  Code,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Terminal,
  RefreshCw,
  Eye,
} from "lucide-react";
import { StoryboardScene, SafetyCampaign, VisualStoryboardPrompts } from "../types";
import { generateSceneArtworkSVG } from "../utils/posterSvg";

interface StoryboardViewProps {
  campaign: SafetyCampaign;
  onUpdateSceneImage?: (sceneNumber: number, imageUrl: string) => void;
  onNavigateToVideo?: () => void;
}

export const StoryboardView: React.FC<StoryboardViewProps> = ({
  campaign,
  onUpdateSceneImage,
  onNavigateToVideo,
}) => {
  const getInitialPrompts = (c: SafetyCampaign): VisualStoryboardPrompts => {
    const s1 = c.visual_storyboard?.scene_1 || c.storyboard?.[0]?.prompt || "Detailed image prompt for Setup: Baseline environment and verified conditions";
    const s2 = c.visual_storyboard?.scene_2 || c.storyboard?.[1]?.prompt || "Detailed image prompt for Hazard/Risk State: Unsafe condition recognized at critical decision point";
    const s3 = c.visual_storyboard?.scene_3 || c.storyboard?.[2]?.prompt || "Detailed image prompt for Corrective Control: Life-critical safety control applied";

    const s1_img = c.visual_storyboard?.scene_1_image || c.storyboard?.[0]?.imageUrl || generateSceneArtworkSVG(s1, "16:9", 1, "Baseline Setup", "setup");
    const s2_img = c.visual_storyboard?.scene_2_image || c.storyboard?.[1]?.imageUrl || generateSceneArtworkSVG(s2, "16:9", 2, "Hazard Threshold", "hazard");
    const s3_img = c.visual_storyboard?.scene_3_image || c.storyboard?.[2]?.imageUrl || generateSceneArtworkSVG(s3, "16:9", 3, "Corrective Control", "control");

    return {
      scene_1: s1,
      scene_2: s2,
      scene_3: s3,
      scene_1_image: s1_img,
      scene_2_image: s2_img,
      scene_3_image: s3_img,
    };
  };

  const getInitialScenes = (c: SafetyCampaign, vPrompts: VisualStoryboardPrompts): StoryboardScene[] => {
    return (c.storyboard || []).map((s, idx) => {
      const role: "setup" | "hazard" | "control" = idx === 0 ? "setup" : idx === 1 ? "hazard" : "control";
      const defaultImg =
        idx === 0 ? vPrompts.scene_1_image : idx === 1 ? vPrompts.scene_2_image : idx === 2 ? vPrompts.scene_3_image : undefined;
      return {
        ...s,
        duration: s.duration || "8s",
        transition: s.transition || (idx === 0 ? "Fade" : "Dissolve"),
        onScreenText: s.onScreenText || s.safetyMessage || "VERIFIED SAFETY PROTOCOL",
        imageUrl: s.imageUrl || defaultImg || generateSceneArtworkSVG(s.prompt || s.visualDescription || c.topic, "16:9", s.sceneNumber, s.caption, role),
      };
    });
  };

  const [visualStoryboard, setVisualStoryboard] = useState<VisualStoryboardPrompts>(() => getInitialPrompts(campaign));
  const [scenes, setScenes] = useState<StoryboardScene[]>(() => getInitialScenes(campaign, getInitialPrompts(campaign)));

  // Synchronize when campaign changes
  useEffect(() => {
    const vPrompts = getInitialPrompts(campaign);
    setVisualStoryboard(vPrompts);
    setScenes(getInitialScenes(campaign, vPrompts));
  }, [campaign.id, campaign.campaignTitle]);

  const [generatingScene, setGeneratingScene] = useState<number | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [isRenderingAll, setIsRenderingAll] = useState(false);
  const [fullscreenSceneIndex, setFullscreenSceneIndex] = useState<number | null>(null);
  const [copiedPromptIndex, setCopiedPromptIndex] = useState<string | number | null>(null);
  const [showJsonSchemaModal, setShowJsonSchemaModal] = useState(false);

  // Exact JavaScript mapping referencing JSON keys:
  const scene1Prompt = visualStoryboard.scene_1;
  const scene2Prompt = visualStoryboard.scene_2;
  const scene3Prompt = visualStoryboard.scene_3;

  // Render individual scene image referencing exact JSON key with guaranteed visible artwork
  const handleRenderKeyImage = async (key: "scene_1" | "scene_2" | "scene_3") => {
    setGeneratingKey(key);
    const sceneNumber = key === "scene_1" ? 1 : key === "scene_2" ? 2 : 3;
    const role: "setup" | "hazard" | "control" = key === "scene_1" ? "setup" : key === "scene_2" ? "hazard" : "control";
    const promptToUse = visualStoryboard[key] || `Visual scene directive for ${key}`;
    const fallbackUrl = generateSceneArtworkSVG(promptToUse, "16:9", sceneNumber, key.replace("_", " ").toUpperCase(), role);

    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptToUse,
          aspectRatio: "16:9",
          sceneKey: key,
          visual_storyboard: visualStoryboard,
        }),
      });

      let finalImg = fallbackUrl;
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          finalImg = data.imageUrl;
        }
      }

      const imageKey = `${key}_image` as "scene_1_image" | "scene_2_image" | "scene_3_image";
      setVisualStoryboard((prev) => ({
        ...prev,
        [imageKey]: finalImg,
      }));

      setScenes((prev) =>
        prev.map((s) => (s.sceneNumber === sceneNumber ? { ...s, imageUrl: finalImg } : s))
      );

      if (onUpdateSceneImage) {
        onUpdateSceneImage(sceneNumber, finalImg);
      }
    } catch (err) {
      console.warn("Direct key image render fallback to vector:", err);
      const imageKey = `${key}_image` as "scene_1_image" | "scene_2_image" | "scene_3_image";
      setVisualStoryboard((prev) => ({ ...prev, [imageKey]: fallbackUrl }));
      setScenes((prev) =>
        prev.map((s) => (s.sceneNumber === sceneNumber ? { ...s, imageUrl: fallbackUrl } : s))
      );
      if (onUpdateSceneImage) {
        onUpdateSceneImage(sceneNumber, fallbackUrl);
      }
    } finally {
      setGeneratingKey(null);
    }
  };

  // Batch render all 3 visual storyboard images referencing exact JSON keys
  const handleRenderAllVisuals = async () => {
    setIsRenderingAll(true);
    const fallbackS1 = generateSceneArtworkSVG(scene1Prompt, "16:9", 1, "Baseline Setup", "setup");
    const fallbackS2 = generateSceneArtworkSVG(scene2Prompt, "16:9", 2, "Hazard Threshold", "hazard");
    const fallbackS3 = generateSceneArtworkSVG(scene3Prompt, "16:9", 3, "Corrective Control", "control");

    try {
      const res = await fetch("/api/render-visual-storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visual_storyboard: visualStoryboard,
          aspectRatio: "16:9",
        }),
      });

      let img1 = fallbackS1;
      let img2 = fallbackS2;
      let img3 = fallbackS3;

      if (res.ok) {
        const data = await res.json();
        if (data.visual_storyboard) {
          img1 = data.visual_storyboard.scene_1_image || fallbackS1;
          img2 = data.visual_storyboard.scene_2_image || fallbackS2;
          img3 = data.visual_storyboard.scene_3_image || fallbackS3;
        }
      }

      setVisualStoryboard((prev) => ({
        ...prev,
        scene_1_image: img1,
        scene_2_image: img2,
        scene_3_image: img3,
      }));

      setScenes((prev) =>
        prev.map((s) => {
          if (s.sceneNumber === 1) return { ...s, imageUrl: img1 };
          if (s.sceneNumber === 2) return { ...s, imageUrl: img2 };
          if (s.sceneNumber === 3) return { ...s, imageUrl: img3 };
          return s;
        })
      );

      if (onUpdateSceneImage) {
        onUpdateSceneImage(1, img1);
        onUpdateSceneImage(2, img2);
        onUpdateSceneImage(3, img3);
      }
    } catch (err) {
      console.warn("Batch render visual storyboard client fallback:", err);
      setVisualStoryboard((prev) => ({
        ...prev,
        scene_1_image: fallbackS1,
        scene_2_image: fallbackS2,
        scene_3_image: fallbackS3,
      }));
      setScenes((prev) =>
        prev.map((s) => {
          if (s.sceneNumber === 1) return { ...s, imageUrl: fallbackS1 };
          if (s.sceneNumber === 2) return { ...s, imageUrl: fallbackS2 };
          if (s.sceneNumber === 3) return { ...s, imageUrl: fallbackS3 };
          return s;
        })
      );
      if (onUpdateSceneImage) {
        onUpdateSceneImage(1, fallbackS1);
        onUpdateSceneImage(2, fallbackS2);
        onUpdateSceneImage(3, fallbackS3);
      }
    } finally {
      setIsRenderingAll(false);
    }
  };

  const handleGenerateImage = async (sceneNumber: number, prompt: string) => {
    setGeneratingScene(sceneNumber);
    const key = sceneNumber === 1 ? "scene_1" : sceneNumber === 2 ? "scene_2" : sceneNumber === 3 ? "scene_3" : undefined;
    const role: "setup" | "hazard" | "control" = sceneNumber === 1 ? "setup" : sceneNumber === 2 ? "hazard" : "control";
    const promptToUse = prompt || visualStoryboard[key as keyof VisualStoryboardPrompts] || `Visual scene directive for Scene ${sceneNumber}`;
    const fallbackUrl = generateSceneArtworkSVG(promptToUse, "16:9", sceneNumber, `Scene ${sceneNumber}`, role);

    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptToUse,
          aspectRatio: "16:9",
          sceneKey: key,
          visual_storyboard: visualStoryboard,
        }),
      });

      let finalUrl = fallbackUrl;
      if (res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          if (data.imageUrl) finalUrl = data.imageUrl;
        }
      }

      setScenes((prev) =>
        prev.map((s) => (s.sceneNumber === sceneNumber ? { ...s, imageUrl: finalUrl, videoStatus: "generated" } : s))
      );

      if (key) {
        const imgField = `${key}_image` as "scene_1_image" | "scene_2_image" | "scene_3_image";
        setVisualStoryboard((prev) => ({ ...prev, [imgField]: finalUrl }));
      }

      if (onUpdateSceneImage) {
        onUpdateSceneImage(sceneNumber, finalUrl);
      }
    } catch (err) {
      console.warn("Image generation fallback applied:", err);
      setScenes((prev) =>
        prev.map((s) => (s.sceneNumber === sceneNumber ? { ...s, imageUrl: fallbackUrl, videoStatus: "generated" } : s))
      );
      if (key) {
        const imgField = `${key}_image` as "scene_1_image" | "scene_2_image" | "scene_3_image";
        setVisualStoryboard((prev) => ({ ...prev, [imgField]: fallbackUrl }));
      }
      if (onUpdateSceneImage) {
        onUpdateSceneImage(sceneNumber, fallbackUrl);
      }
    } finally {
      setGeneratingScene(null);
    }
  };

  const handleCopyPrompt = (text: string, identifier: string | number) => {
    navigator.clipboard.writeText(text);
    setCopiedPromptIndex(identifier);
    setTimeout(() => setCopiedPromptIndex(null), 2000);
  };

  // Render high-contrast visual artwork card guaranteeing visible image rendering
  const renderVisualMockup = (scene: StoryboardScene) => {
    const role: "setup" | "hazard" | "control" =
      scene.sceneNumber === 1 ? "setup" : scene.sceneNumber === 2 ? "hazard" : "control";
    const promptText = scene.prompt || scene.visualDescription || campaign.topic;
    const sceneImg =
      scene.imageUrl ||
      generateSceneArtworkSVG(promptText, "16:9", scene.sceneNumber, scene.caption, role);

    return (
      <div className="relative w-full h-48 sm:h-56 rounded-sm overflow-hidden border border-[#1C1C1C]/15 bg-[#0B0F19] shadow-sm group">
        <img
          src={sceneImg}
          alt={scene.caption || `Scene ${scene.sceneNumber}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = generateSceneArtworkSVG(
              promptText,
              "16:9",
              scene.sceneNumber,
              scene.caption,
              role
            );
          }}
        />

        <div className="absolute top-2.5 left-2.5 flex items-center space-x-1.5 px-2.5 py-1 rounded-sm bg-black/85 text-[10px] uppercase font-bold tracking-wider text-white border border-white/20 shadow-md">
          <Camera className="w-3 h-3 text-[#FF5F1F]" />
          <span>{scene.cameraAngle || "Cinematic Wide"}</span>
        </div>

        <div className="absolute bottom-2.5 left-2.5 flex items-center space-x-1.5 px-2 py-0.5 rounded-sm bg-black/85 text-[9px] font-mono font-bold text-emerald-400 border border-emerald-500/30 shadow-md">
          <span>✓ Visible Asset</span>
        </div>

        <button
          onClick={() => handleGenerateImage(scene.sceneNumber, scene.prompt)}
          disabled={generatingScene === scene.sceneNumber}
          className="absolute bottom-2.5 right-2.5 flex items-center space-x-1 px-2.5 py-1 rounded-sm bg-[#1C1C1C]/90 hover:bg-[#FF5F1F] text-white text-[10px] font-bold uppercase tracking-wider border border-white/20 shadow-md transition active:scale-95 cursor-pointer disabled:opacity-60"
          title="Re-render Scene Artwork"
        >
          <Sparkles className="w-3 h-3 text-[#FF5F1F] group-hover:text-white" />
          <span>{generatingScene === scene.sceneNumber ? "Rendering..." : "Re-render"}</span>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-6">
      {/* Header Bar with Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 sm:p-8 rounded-sm bg-white border border-[#1C1C1C]/10 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-[#FF5F1F]">
            <Film className="w-3.5 h-3.5" />
            <span>Multi-Modal Storyboard &bull; Central Source of Truth</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif italic text-[#1C1C1C]">
            {campaign.narrative.title || campaign.campaignTitle}
          </h2>
          <p className="text-xs text-[#1C1C1C]/60 font-serif italic">
            Visual Storyboard Prompts referencing exact JSON keys (scene_1, scene_2, scene_3) and complete scene-by-scene safety directives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowJsonSchemaModal(!showJsonSchemaModal)}
            className="flex items-center space-x-1.5 px-3.5 py-3 rounded-sm bg-[#F5F2ED] hover:bg-[#ECE8E1] text-[#1C1C1C] border border-[#1C1C1C]/15 text-xs font-bold uppercase tracking-widest transition cursor-pointer"
            title="Inspect JSON Schema & JavaScript Mapping"
          >
            <Code className="w-3.5 h-3.5 text-[#FF5F1F]" />
            <span>JSON Keys Mapping</span>
          </button>

          {onNavigateToVideo && (
            <button
              onClick={onNavigateToVideo}
              className="flex items-center space-x-2 px-5 py-3 rounded-sm bg-[#FF5F1F] hover:bg-[#E04E13] text-white text-xs font-bold uppercase tracking-widest shadow-md transition active:scale-95 cursor-pointer"
            >
              <Video className="w-4 h-4" />
              <span>🎬 Generate Full Video</span>
            </button>
          )}

          <button
            onClick={() => setFullscreenSceneIndex(0)}
            className="flex items-center space-x-1.5 px-4 py-3 rounded-sm bg-[#1C1C1C] hover:bg-[#333] text-white text-xs font-bold uppercase tracking-widest shadow-sm transition cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#FF5F1F]" />
            <span>Crew Slideshow Mode</span>
          </button>
        </div>
      </div>

      {/* Interactive JSON Schema Inspector Drawer */}
      {showJsonSchemaModal && (
        <div className="p-6 rounded-sm bg-[#18181B] text-white border border-[#3F3F46] shadow-xl space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between border-b border-zinc-700 pb-3">
            <div className="flex items-center space-x-2 text-xs font-mono text-[#FF5F1F]">
              <Terminal className="w-4 h-4" />
              <span className="font-bold uppercase tracking-wider">Exact JSON Keys Mapping Reference</span>
            </div>
            <button
              onClick={() => setShowJsonSchemaModal(false)}
              className="text-xs text-zinc-400 hover:text-white px-2 py-1 bg-zinc-800 rounded-sm cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs font-mono">
            {/* Code Snippet */}
            <div className="bg-black/60 p-4 rounded-sm border border-zinc-800 space-y-2">
              <span className="text-zinc-500 block font-sans text-[11px] font-semibold">// JavaScript Implementation:</span>
              <pre className="text-emerald-400 overflow-x-auto whitespace-pre leading-relaxed">{`// Example JavaScript mapping
const responseData = JSON.parse(geminiApiResponse);

// Accessing the visual storyboard prompts cleanly:
const scene1Prompt = responseData.visual_storyboard.scene_1;
const scene2Prompt = responseData.visual_storyboard.scene_2;
const scene3Prompt = responseData.visual_storyboard.scene_3;`}</pre>
            </div>

            {/* Live Values */}
            <div className="bg-black/60 p-4 rounded-sm border border-zinc-800 space-y-2">
              <span className="text-zinc-500 block font-sans text-[11px] font-semibold">// Live Parsed Values:</span>
              <div className="space-y-1.5 text-zinc-300">
                <div>
                  <span className="text-amber-400">scene1Prompt (Setup):</span>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 italic">"{scene1Prompt}"</p>
                </div>
                <div>
                  <span className="text-amber-400">scene2Prompt (Hazard/Risk State):</span>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 italic">"{scene2Prompt}"</p>
                </div>
                <div>
                  <span className="text-amber-400">scene3Prompt (Corrective Control):</span>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 italic">"{scene3Prompt}"</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Modal Visual Storyboard: 3 Distinct Panels (Setup, Hazard/Risk State, Corrective Control) */}
      <div className="p-6 sm:p-8 rounded-sm bg-white border border-[#1C1C1C]/10 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1C1C1C]/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-[#FF5F1F]">
              <Layers className="w-3.5 h-3.5" />
              <span>Visual Storyboard &bull; 3-Panel Safety Progression</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-serif italic text-[#1C1C1C]">
              Image Rendering via Exact JSON Keys
            </h3>
            <p className="text-xs text-[#1C1C1C]/60 font-serif italic">
              Direct access mapping to <code className="bg-[#F5F2ED] px-1 py-0.5 rounded font-mono text-[#FF5F1F]">visual_storyboard.scene_1</code>, <code className="bg-[#F5F2ED] px-1 py-0.5 rounded font-mono text-[#FF5F1F]">scene_2</code>, and <code className="bg-[#F5F2ED] px-1 py-0.5 rounded font-mono text-[#FF5F1F]">scene_3</code>.
            </p>
          </div>

          <button
            onClick={handleRenderAllVisuals}
            disabled={isRenderingAll}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isRenderingAll ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FF5F1F]" />
                <span>Rendering All 3 Visuals...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#FF5F1F]" />
                <span>Render All 3 Visuals</span>
              </>
            )}
          </button>
        </div>

        {/* 3 Panels Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* PANEL 1: SETUP */}
          <div className="bg-[#FDFBF7] rounded-sm border border-[#1C1C1C]/10 p-5 space-y-4 shadow-sm hover:border-[#1C1C1C]/30 transition flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-sm bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold uppercase tracking-widest">
                  Panel 1 &bull; Setup
                </span>
                <span className="font-mono text-[10px] font-bold text-[#1C1C1C]/60">
                  visual_storyboard.scene_1
                </span>
              </div>

              {/* Rendered Artwork */}
              <div className="relative rounded-sm overflow-hidden border border-[#1C1C1C]/15 bg-[#0F172A] aspect-video group">
                <img
                  src={visualStoryboard.scene_1_image || generateSceneArtworkSVG(scene1Prompt, "16:9", 1, "Baseline Setup", "setup")}
                  alt="Scene 1 Setup"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = generateSceneArtworkSVG(scene1Prompt, "16:9", 1, "Baseline Setup", "setup");
                  }}
                />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/85 backdrop-blur-sm rounded text-[9px] font-mono text-emerald-400 font-bold border border-emerald-500/30 shadow-md">
                  ✓ Rendered Asset
                </div>
              </div>

              {/* Prompt Directive */}
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-widest text-[#1C1C1C]/60 block">
                  Exact Prompt Directive:
                </span>
                <p className="text-xs text-[#1C1C1C] font-serif leading-relaxed line-clamp-3 bg-white p-2.5 rounded-sm border border-[#1C1C1C]/10">
                  &ldquo;{scene1Prompt}&rdquo;
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1C1C1C]/10 flex items-center justify-between gap-2">
              <button
                onClick={() => handleCopyPrompt(scene1Prompt, "scene_1")}
                className="flex items-center space-x-1 text-[10px] text-[#1C1C1C]/70 hover:text-[#FF5F1F] font-bold uppercase tracking-wider cursor-pointer"
              >
                {copiedPromptIndex === "scene_1" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPromptIndex === "scene_1" ? "Copied" : "Copy Prompt"}</span>
              </button>

              <button
                onClick={() => handleRenderKeyImage("scene_1")}
                disabled={generatingKey === "scene_1"}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#FF5F1F]" />
                <span>{generatingKey === "scene_1" ? "Rendering..." : "Render Scene 1"}</span>
              </button>
            </div>
          </div>

          {/* PANEL 2: HAZARD / RISK STATE */}
          <div className="bg-[#FDFBF7] rounded-sm border border-[#1C1C1C]/10 p-5 space-y-4 shadow-sm hover:border-[#1C1C1C]/30 transition flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-sm bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase tracking-widest flex items-center space-x-1">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  <span>Panel 2 &bull; Hazard / Risk State</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-[#1C1C1C]/60">
                  visual_storyboard.scene_2
                </span>
              </div>

              {/* Rendered Artwork */}
              <div className="relative rounded-sm overflow-hidden border border-[#1C1C1C]/15 bg-[#0F172A] aspect-video group">
                <img
                  src={visualStoryboard.scene_2_image || generateSceneArtworkSVG(scene2Prompt, "16:9", 2, "Hazard Threshold", "hazard")}
                  alt="Scene 2 Hazard State"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = generateSceneArtworkSVG(scene2Prompt, "16:9", 2, "Hazard Threshold", "hazard");
                  }}
                />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/85 backdrop-blur-sm rounded text-[9px] font-mono text-amber-400 font-bold border border-amber-500/30 shadow-md">
                  ✓ Rendered Asset
                </div>
              </div>

              {/* Prompt Directive */}
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-widest text-[#1C1C1C]/60 block">
                  Exact Prompt Directive:
                </span>
                <p className="text-xs text-[#1C1C1C] font-serif leading-relaxed line-clamp-3 bg-white p-2.5 rounded-sm border border-[#1C1C1C]/10">
                  &ldquo;{scene2Prompt}&rdquo;
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1C1C1C]/10 flex items-center justify-between gap-2">
              <button
                onClick={() => handleCopyPrompt(scene2Prompt, "scene_2")}
                className="flex items-center space-x-1 text-[10px] text-[#1C1C1C]/70 hover:text-[#FF5F1F] font-bold uppercase tracking-wider cursor-pointer"
              >
                {copiedPromptIndex === "scene_2" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPromptIndex === "scene_2" ? "Copied" : "Copy Prompt"}</span>
              </button>

              <button
                onClick={() => handleRenderKeyImage("scene_2")}
                disabled={generatingKey === "scene_2"}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#FF5F1F]" />
                <span>{generatingKey === "scene_2" ? "Rendering..." : "Render Scene 2"}</span>
              </button>
            </div>
          </div>

          {/* PANEL 3: CORRECTIVE CONTROL */}
          <div className="bg-[#FDFBF7] rounded-sm border border-[#1C1C1C]/10 p-5 space-y-4 shadow-sm hover:border-[#1C1C1C]/30 transition flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-sm bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold uppercase tracking-widest flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Panel 3 &bull; Corrective Control</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-[#1C1C1C]/60">
                  visual_storyboard.scene_3
                </span>
              </div>

              {/* Rendered Artwork */}
              <div className="relative rounded-sm overflow-hidden border border-[#1C1C1C]/15 bg-[#0F172A] aspect-video group">
                <img
                  src={visualStoryboard.scene_3_image || generateSceneArtworkSVG(scene3Prompt, "16:9", 3, "Corrective Control", "control")}
                  alt="Scene 3 Corrective Control"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = generateSceneArtworkSVG(scene3Prompt, "16:9", 3, "Corrective Control", "control");
                  }}
                />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/85 backdrop-blur-sm rounded text-[9px] font-mono text-emerald-400 font-bold border border-emerald-500/30 shadow-md">
                  ✓ Rendered Asset
                </div>
              </div>

              {/* Prompt Directive */}
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-widest text-[#1C1C1C]/60 block">
                  Exact Prompt Directive:
                </span>
                <p className="text-xs text-[#1C1C1C] font-serif leading-relaxed line-clamp-3 bg-white p-2.5 rounded-sm border border-[#1C1C1C]/10">
                  &ldquo;{scene3Prompt}&rdquo;
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1C1C1C]/10 flex items-center justify-between gap-2">
              <button
                onClick={() => handleCopyPrompt(scene3Prompt, "scene_3")}
                className="flex items-center space-x-1 text-[10px] text-[#1C1C1C]/70 hover:text-[#FF5F1F] font-bold uppercase tracking-wider cursor-pointer"
              >
                {copiedPromptIndex === "scene_3" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPromptIndex === "scene_3" ? "Copied" : "Copy Prompt"}</span>
              </button>

              <button
                onClick={() => handleRenderKeyImage("scene_3")}
                disabled={generatingKey === "scene_3"}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#FF5F1F]" />
                <span>{generatingKey === "scene_3" ? "Rendering..." : "Render Scene 3"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Storyboard Grid — Complete 10-Parameter Scene Definitions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/60">
            <Film className="w-3.5 h-3.5 text-[#FF5F1F]" />
            <span>Complete Scene Sequences &amp; Camera Directives ({scenes.length} Scenes)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {scenes.map((scene, idx) => (
            <div
              key={scene.sceneNumber}
              className="bg-white rounded-sm border border-[#1C1C1C]/10 p-5 shadow-sm flex flex-col justify-between hover:border-[#1C1C1C]/30 transition group space-y-4"
            >
              {/* Visual Canvas / Image */}
              <div className="relative">
                {renderVisualMockup(scene)}
                {scene.imageUrl && (
                  <button
                    onClick={() => setFullscreenSceneIndex(idx)}
                    className="absolute bottom-3 right-3 p-2 rounded-sm bg-[#1C1C1C]/90 hover:bg-[#FF5F1F] text-white border border-white/20 shadow-md text-xs cursor-pointer"
                    title="View Fullscreen"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Scene Details — All 10 Parameters */}
              <div className="space-y-2.5">
                {/* 1. Scene number & 2. Scene title */}
                <div className="flex items-center justify-between border-b border-[#1C1C1C]/5 pb-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1C1C1C]">
                    Scene {scene.sceneNumber}: {scene.caption}
                  </span>
                  {/* 3. Scene duration */}
                  <span className="text-[10px] text-[#1C1C1C]/70 bg-[#F5F2ED] px-2 py-0.5 rounded-sm border border-[#1C1C1C]/10 font-mono font-bold flex items-center space-x-1">
                    <Clock className="w-3 h-3 text-[#FF5F1F]" />
                    <span>{scene.duration || "8s"}</span>
                  </span>
                </div>

                {/* 4. Scene description & Action */}
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-[#1C1C1C]/50 block">Description:</span>
                  <p className="text-xs text-[#1C1C1C]/90 leading-relaxed font-serif">
                    {scene.action || scene.visualDescription}
                  </p>
                </div>

                {/* 5. Narration / Dialogue */}
                {(scene.dialogue || scene.voiceover) && (
                  <div className="p-2.5 rounded-sm bg-[#F9F8F6] border-l-2 border-[#FF5F1F] space-y-0.5">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#FF5F1F] block">Narration / Dialogue:</span>
                    <p className="text-xs text-[#1C1C1C] font-serif italic leading-relaxed">
                      &ldquo;{scene.dialogue || scene.voiceover}&rdquo;
                    </p>
                  </div>
                )}

                {/* 6. On-Screen Text */}
                {scene.onScreenText && (
                  <div className="text-[11px] text-[#1C1C1C] bg-[#F5F2ED] border border-[#1C1C1C]/10 px-2.5 py-1 rounded-sm flex items-center space-x-1.5">
                    <span className="font-bold text-[9px] uppercase tracking-wider text-[#1C1C1C]/60 shrink-0">On-Screen:</span>
                    <span className="font-mono text-[10px] truncate">{scene.onScreenText}</span>
                  </div>
                )}

                {/* 9. Safety message */}
                {scene.safetyMessage && (
                  <div className="text-[11px] text-emerald-800 bg-[#F0FDF4] border border-emerald-200 px-2.5 py-1 rounded-sm flex items-center space-x-1.5">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate"><strong>Safety Rule:</strong> {scene.safetyMessage}</span>
                  </div>
                )}

                {/* 10. Transition to next scene */}
                <div className="flex items-center justify-between text-[10px] text-[#1C1C1C]/60 bg-[#F9F8F6] px-2 py-1 rounded-sm">
                  <span className="font-bold uppercase tracking-wider">Next Transition:</span>
                  <span className="font-bold text-[#FF5F1F] uppercase">{scene.transition || (idx === scenes.length - 1 ? "End Fade" : "Dissolve")}</span>
                </div>
              </div>

              {/* Prompts & Scene Actions */}
              <div className="pt-2.5 border-t border-[#1C1C1C]/10 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] text-[#1C1C1C]/50 truncate max-w-[150px]" title={scene.prompt}>
                    Image: {scene.prompt}
                  </span>
                  <button
                    onClick={() => handleCopyPrompt(scene.prompt, idx)}
                    className="flex items-center space-x-1 text-[10px] text-[#1C1C1C]/70 hover:text-[#FF5F1F] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    {copiedPromptIndex === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedPromptIndex === idx ? "Copied" : "Copy Image Prompt"}</span>
                  </button>
                </div>

                {scene.videoPrompt && (
                  <div className="flex items-center justify-between text-xs bg-[#F5F2ED] p-1.5 rounded-sm">
                    <span className="text-[10px] text-[#1C1C1C]/70 truncate max-w-[150px]" title={scene.videoPrompt}>
                      🎬 Video AI Prompt
                    </span>
                    <button
                      onClick={() => handleCopyPrompt(scene.videoPrompt || "", idx + 100)}
                      className="flex items-center space-x-1 text-[10px] text-[#FF5F1F] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      {copiedPromptIndex === idx + 100 ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedPromptIndex === idx + 100 ? "Copied" : "Copy Video Prompt"}</span>
                    </button>
                  </div>
                )}

                {/* Dedicated Scene Video Action */}
                <div className="pt-1">
                  {onNavigateToVideo ? (
                    <button
                      onClick={onNavigateToVideo}
                      className="w-full flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
                    >
                      <Video className="w-3 h-3 text-[#FF5F1F] group-hover:text-white" />
                      <span>Generate Scene Video</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleGenerateImage(scene.sceneNumber, scene.prompt)}
                      className="w-full flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-[#FF5F1F]" />
                      <span>Render Scene Visual</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fullscreen Crew Slideshow Modal */}
      {fullscreenSceneIndex !== null && (
        <div className="fixed inset-0 z-50 bg-[#1C1C1C]/95 backdrop-blur-md flex flex-col justify-between p-6 sm:p-10">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center space-x-3">
              <span className="px-3 py-1 rounded-sm bg-[#FF5F1F] text-white font-bold text-xs uppercase tracking-widest">
                Scene {fullscreenSceneIndex + 1} of {scenes.length}
              </span>
              <h3 className="text-lg font-serif italic text-white">
                {scenes[fullscreenSceneIndex].caption}
              </h3>
            </div>
            <button
              onClick={() => setFullscreenSceneIndex(null)}
              className="p-2 rounded-sm bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>

          {/* Center Stage Presentation Card */}
          <div className="max-w-4xl mx-auto w-full my-auto space-y-6">
            <img
              src={
                scenes[fullscreenSceneIndex].imageUrl ||
                generateSceneArtworkSVG(
                  scenes[fullscreenSceneIndex].prompt || scenes[fullscreenSceneIndex].visualDescription || campaign.topic,
                  "16:9",
                  scenes[fullscreenSceneIndex].sceneNumber,
                  scenes[fullscreenSceneIndex].caption
                )
              }
              alt={scenes[fullscreenSceneIndex].caption}
              referrerPolicy="no-referrer"
              className="w-full max-h-[52vh] object-contain rounded-sm border border-white/20 shadow-2xl mx-auto"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = generateSceneArtworkSVG(
                  scenes[fullscreenSceneIndex].prompt || scenes[fullscreenSceneIndex].visualDescription || campaign.topic,
                  "16:9",
                  scenes[fullscreenSceneIndex].sceneNumber,
                  scenes[fullscreenSceneIndex].caption
                );
              }}
            />

            <div className="p-6 rounded-sm bg-[#2A2A2A] border border-white/10 space-y-3">
              <div className="flex items-center space-x-2 text-[#FF5F1F] font-bold text-xs uppercase tracking-wider">
                <Camera className="w-4 h-4" />
                <span>Angle: {scenes[fullscreenSceneIndex].cameraAngle}</span>
              </div>
              <p className="text-sm text-white/90 leading-relaxed font-serif">
                {scenes[fullscreenSceneIndex].visualDescription}
              </p>
              {scenes[fullscreenSceneIndex].dialogue && (
                <p className="text-sm font-serif italic text-[#FF5F1F] border-l-2 border-[#FF5F1F] pl-3">
                  {scenes[fullscreenSceneIndex].dialogue}
                </p>
              )}
            </div>
          </div>

          {/* Carousel Navigation Bottom Controls */}
          <div className="flex items-center justify-between max-w-4xl mx-auto w-full pt-4 border-t border-white/10">
            <button
              onClick={() =>
                setFullscreenSceneIndex((prev) =>
                  prev !== null && prev > 0 ? prev - 1 : scenes.length - 1
                )
              }
              className="flex items-center space-x-2 px-4 py-2 rounded-sm bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex space-x-2">
              {scenes.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setFullscreenSceneIndex(i)}
                  className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                    fullscreenSceneIndex === i ? "bg-[#FF5F1F] w-6" : "bg-white/30"
                  }`}
                />
              ))}
            </div>

            <button
              onClick={() =>
                setFullscreenSceneIndex((prev) =>
                  prev !== null && prev < scenes.length - 1 ? prev + 1 : 0
                )
              }
              className="flex items-center space-x-2 px-4 py-2 rounded-sm bg-[#FF5F1F] hover:bg-[#E04E13] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
