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

    const prompts: VisualStoryboardPrompts = {
      scene_1: s1,
      scene_2: s2,
      scene_3: s3,
      scene_1_image: s1_img,
      scene_2_image: s2_img,
      scene_3_image: s3_img,
    };

    // Retain existing visual_storyboard values if present
    if (c.visual_storyboard) {
      Object.entries(c.visual_storyboard).forEach(([k, v]) => {
        if (v) prompts[k] = v;
      });
    }

    // Populate dynamic keys for all scenes in storyboard
    (c.storyboard || []).forEach((s, idx) => {
      const num = s.sceneNumber || idx + 1;
      const key = `scene_${num}`;
      if (!prompts[key]) {
        prompts[key] = s.prompt || s.visualDescription || `Detailed image prompt for Scene ${num}: ${s.caption}`;
      }
      const imgKey = `${key}_image`;
      if (!prompts[imgKey] && s.imageUrl) {
        prompts[imgKey] = s.imageUrl;
      }
    });

    return prompts;
  };

  const getInitialScenes = (c: SafetyCampaign, vPrompts: VisualStoryboardPrompts): StoryboardScene[] => {
    const rawScenes = c.storyboard && c.storyboard.length > 0
      ? c.storyboard
      : [
          { sceneNumber: 1, caption: "Setup & Equipment Baseline", visualDescription: "Baseline work area", prompt: vPrompts.scene_1, action: "Inspecting tools" },
          { sceneNumber: 2, caption: "Hazard Threshold", visualDescription: "Unsafe act or condition identified", prompt: vPrompts.scene_2, action: "Critical hazard recognized" },
          { sceneNumber: 3, caption: "Corrective Safety Control", visualDescription: "Life-critical protocol applied", prompt: vPrompts.scene_3, action: "Zero-risk control established" },
        ];

    return rawScenes.map((s, idx) => {
      const num = s.sceneNumber || idx + 1;
      const key = `scene_${num}`;
      const imgKey = `${key}_image`;
      const role: "setup" | "hazard" | "control" = num === 1 ? "setup" : num === 2 ? "hazard" : "control";
      const promptToUse = vPrompts[key] || s.prompt || s.visualDescription || c.topic;
      const defaultImg =
        vPrompts[imgKey] ||
        s.imageUrl ||
        generateSceneArtworkSVG(promptToUse, "16:9", num, s.caption || `Scene ${num}`, role);

      return {
        ...s,
        sceneNumber: num,
        duration: s.duration || "8s",
        transition: s.transition || (idx === 0 ? "Fade" : "Dissolve"),
        onScreenText: s.onScreenText || s.safetyMessage || "VERIFIED SAFETY PROTOCOL",
        prompt: promptToUse,
        imageUrl: defaultImg,
      };
    });
  };

  const [visualStoryboard, setVisualStoryboard] = useState<VisualStoryboardPrompts>(() => getInitialPrompts(campaign));
  const [scenes, setScenes] = useState<StoryboardScene[]>(() => getInitialScenes(campaign, getInitialPrompts(campaign)));
  const [sceneErrors, setSceneErrors] = useState<Record<string, string>>({});

  // Synchronize when campaign changes
  useEffect(() => {
    const vPrompts = getInitialPrompts(campaign);
    setVisualStoryboard(vPrompts);
    setScenes(getInitialScenes(campaign, vPrompts));
    setSceneErrors({});
  }, [campaign.id, campaign.campaignTitle]);

  const [generatingScene, setGeneratingScene] = useState<number | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [isRenderingAll, setIsRenderingAll] = useState(false);
  const [fullscreenSceneIndex, setFullscreenSceneIndex] = useState<number | null>(null);
  const [copiedPromptIndex, setCopiedPromptIndex] = useState<string | number | null>(null);
  const [showJsonSchemaModal, setShowJsonSchemaModal] = useState(false);
  const [quotaNotification, setQuotaNotification] = useState<string | null>(null);

  // Exact JavaScript mapping referencing JSON keys:
  const scene1Prompt = visualStoryboard.scene_1 || "Baseline setup and verified equipment inspection";
  const scene2Prompt = visualStoryboard.scene_2 || "Hazard threshold and unsafe condition recognized";
  const scene3Prompt = visualStoryboard.scene_3 || "Corrective control and life-critical lockout established";

  // Render individual scene image referencing exact JSON key dynamically
  const handleRenderKeyImage = async (key: string, sceneNumberOverride?: number) => {
    const sceneNumber = sceneNumberOverride || (key.startsWith("scene_") ? parseInt(key.replace("scene_", ""), 10) : 1);
    const promptToUse =
      visualStoryboard[key] ||
      scenes.find((s) => s.sceneNumber === sceneNumber)?.prompt ||
      `Visual scene directive for ${key}`;

    await handleRenderScene(sceneNumber, key, promptToUse);
  };

  // Dedicated scene rendering method with accurate error handling and retry support
  const handleRenderScene = async (sceneNumber: number, key: string, promptText: string) => {
    setGeneratingKey(key);
    setGeneratingScene(sceneNumber);

    // Clear previous error for this key
    setSceneErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    const role: "setup" | "hazard" | "control" = sceneNumber === 1 ? "setup" : sceneNumber === 2 ? "hazard" : "control";
    const promptToUse = promptText || visualStoryboard[key] || `Visual scene directive for Scene ${sceneNumber}`;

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

      const contentType = res.headers.get("content-type");
      const isJson = contentType && contentType.includes("application/json");
      const data = isJson ? await res.json() : null;

      if ((res.ok || data?.imageUrl) && data?.imageUrl) {
        const finalUrl = data.imageUrl;
        const imgField = `${key}_image`;

        setVisualStoryboard((prev) => ({
          ...prev,
          [imgField]: finalUrl,
        }));

        setScenes((prev) =>
          prev.map((s) => (s.sceneNumber === sceneNumber ? { ...s, imageUrl: finalUrl, videoStatus: "generated" } : s))
        );

        if (onUpdateSceneImage) {
          onUpdateSceneImage(sceneNumber, finalUrl);
        }

        if (data.quotaExceeded) {
          setQuotaNotification(
            "Compliant production frame rendered. (Note: Free-tier Gemini AI image diffusion quota exceeded. To enable direct photorealistic AI image generation, select a billing-enabled API key in Settings > Secrets)."
          );
        }
      } else {
        const errorMsg = data?.error || `Image model unavailable (Status ${res.status}).`;
        setSceneErrors((prev) => ({ ...prev, [key]: errorMsg }));
      }
    } catch (err: any) {
      console.error(`Direct image render error for ${key}:`, err);
      setSceneErrors((prev) => ({
        ...prev,
        [key]: err.message || "Network error while connecting to image service. Click Retry.",
      }));
    } finally {
      setGeneratingKey(null);
      setGeneratingScene(null);
    }
  };

  // Batch render all visual storyboard images dynamically referencing all JSON keys
  const handleRenderAllVisuals = async () => {
    setIsRenderingAll(true);
    setSceneErrors({});

    for (const scene of scenes) {
      const num = scene.sceneNumber;
      const key = `scene_${num}`;
      const promptToUse =
        visualStoryboard[key] ||
        scene.prompt ||
        scene.visualDescription ||
        `Visual directive for Scene ${num}`;

      setGeneratingKey(key);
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

        const contentType = res.headers.get("content-type");
        const data = contentType && contentType.includes("application/json") ? await res.json() : null;

        if ((res.ok || data?.imageUrl) && data?.imageUrl) {
          const finalUrl = data.imageUrl;
          const imgField = `${key}_image`;
          setVisualStoryboard((prev) => ({ ...prev, [imgField]: finalUrl }));
          setScenes((prev) =>
            prev.map((s) => (s.sceneNumber === num ? { ...s, imageUrl: finalUrl, videoStatus: "generated" } : s))
          );
          if (onUpdateSceneImage) {
            onUpdateSceneImage(num, finalUrl);
          }
          if (data.quotaExceeded) {
            setQuotaNotification(
              "Compliant production frame rendered. (Note: Free-tier Gemini AI image diffusion quota exceeded. To enable direct photorealistic AI image generation, select a billing-enabled API key in Settings > Secrets)."
            );
          }
        } else {
          const errorMsg = data?.error || `Image generation failed for Scene ${num}.`;
          setSceneErrors((prev) => ({ ...prev, [key]: errorMsg }));
        }
      } catch (err: any) {
        setSceneErrors((prev) => ({
          ...prev,
          [key]: err.message || `Failed to render Scene ${num}.`,
        }));
      }
    }

    setGeneratingKey(null);
    setIsRenderingAll(false);
  };

  const handleGenerateImage = async (sceneNumber: number, prompt: string) => {
    const key = `scene_${sceneNumber}`;
    await handleRenderScene(sceneNumber, key, prompt);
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

      {/* Multi-Modal Visual Storyboard: Dynamic Scene Progression & Production Frame Asset Rendering */}
      <div className="p-6 sm:p-8 rounded-sm bg-white border border-[#1C1C1C]/10 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1C1C1C]/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-[#FF5F1F]">
              <Layers className="w-3.5 h-3.5" />
              <span>Visual Storyboard &bull; Dynamic Scene Progression</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-serif italic text-[#1C1C1C]">
              Image Rendering via Exact JSON Keys
            </h3>
            <p className="text-xs text-[#1C1C1C]/60 font-serif italic">
              Direct access mapping to{" "}
              {scenes.map((s, idx) => {
                const num = s.sceneNumber;
                const isLast = idx === scenes.length - 1;
                const isSecondLast = idx === scenes.length - 2;
                return (
                  <React.Fragment key={num}>
                    <code className="bg-[#F5F2ED] px-1 py-0.5 rounded font-mono text-[#FF5F1F] text-xs">
                      {idx === 0 ? `visual_storyboard.scene_${num}` : `scene_${num}`}
                    </code>
                    {isSecondLast ? (scenes.length === 2 ? " and " : ", and ") : !isLast ? ", " : "."}
                  </React.Fragment>
                );
              })}
            </p>
          </div>

          <button
            onClick={handleRenderAllVisuals}
            disabled={isRenderingAll || generatingKey !== null}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isRenderingAll ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FF5F1F]" />
                <span>Rendering All {scenes.length} Visuals...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#FF5F1F]" />
                <span>RENDER ALL {scenes.length} VISUALS</span>
              </>
            )}
          </button>
        </div>

        {/* Quota Exhaustion Information Banner */}
        {quotaNotification && (
          <div className="flex items-start justify-between p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-sm text-xs text-amber-900 animate-in fade-in">
            <div className="flex items-start space-x-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-amber-950 block">AI Image Quota Notice</span>
                <span className="font-serif italic leading-relaxed text-amber-900 block">{quotaNotification}</span>
              </div>
            </div>
            <button
              onClick={() => setQuotaNotification(null)}
              className="text-amber-700 hover:text-amber-950 font-bold ml-3 text-base leading-none cursor-pointer p-0.5"
              title="Dismiss Notice"
            >
              &times;
            </button>
          </div>
        )}

        {/* Dynamic Panels Stack Matching Exact UI Reference */}
        <div className="space-y-6">
          {scenes.map((scene) => {
            const num = scene.sceneNumber;
            const key = `scene_${num}`;
            const imgKey = `${key}_image`;
            const role: "setup" | "hazard" | "control" =
              num === 1 ? "setup" : num === 2 ? "hazard" : "control";
            const stageLabel =
              num === 1
                ? "SETUP"
                : num === 2
                ? "HAZARD / RISK STATE"
                : num === 3
                ? "CORRECTIVE CONTROL"
                : (scene.caption || `SCENE ${num}`).toUpperCase();

            const promptText =
              visualStoryboard[key] ||
              scene.prompt ||
              scene.visualDescription ||
              `Visual directive for Scene ${num}`;

            const currentImage =
              visualStoryboard[imgKey] ||
              scene.imageUrl ||
              generateSceneArtworkSVG(promptText, "16:9", num, stageLabel, role);

            const isRenderingThis = generatingKey === key;
            const hasError = !!sceneErrors[key];

            return (
              <div
                key={key}
                className="bg-white rounded-sm border border-[#1C1C1C]/10 p-5 sm:p-6 shadow-sm hover:border-[#1C1C1C]/30 transition space-y-4"
              >
                {/* Header row with Stage Badge and Exact JSON Key */}
                <div className="flex items-center justify-between">
                  {num === 1 ? (
                    <span className="px-2.5 py-1 rounded-sm bg-blue-50 text-blue-700 border border-blue-200 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                      PANEL 1 &bull; SETUP
                    </span>
                  ) : num === 2 ? (
                    <span className="px-2.5 py-1 rounded-sm bg-amber-50 text-amber-800 border border-amber-200 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>PANEL 2 &bull; HAZARD / RISK STATE</span>
                    </span>
                  ) : num === 3 ? (
                    <span className="px-2.5 py-1 rounded-sm bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider flex items-center space-x-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>PANEL 3 &bull; CORRECTIVE CONTROL</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-sm bg-slate-100 text-slate-800 border border-slate-200 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                      PANEL {num} &bull; {stageLabel}
                    </span>
                  )}

                  <span className="font-mono text-xs text-[#1C1C1C]/60 font-medium">
                    visual_storyboard.{key}
                  </span>
                </div>

                {/* Production Frame Image Preview Area */}
                <div className="relative rounded-sm overflow-hidden border border-[#1C1C1C]/15 bg-[#0B0F19] aspect-video group shadow-inner">
                  <img
                    src={currentImage}
                    alt={`Scene ${num} ${stageLabel}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.01]"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = generateSceneArtworkSVG(
                        promptText,
                        "16:9",
                        num,
                        stageLabel,
                        role
                      );
                    }}
                  />

                  {/* Cinematic Production Frame Overlay Header */}
                  <div className="absolute top-0 inset-x-0 bg-gradient-to-b from-black/80 via-black/40 to-transparent p-3 pt-2.5 flex items-center justify-between text-[10px] font-mono border-b border-red-500/30 pointer-events-none">
                    <span className="font-bold tracking-wider text-red-500 flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      <span>SAFETYSTORY AI &bull; PRODUCTION FRAME</span>
                    </span>
                    <span className="text-slate-400 tracking-wider">4K CINEMATIC RATIO</span>
                  </div>

                  {/* Bottom Badges */}
                  <div className="absolute bottom-3 left-3 flex items-center space-x-2 z-10 pointer-events-none">
                    <div className="px-2 py-0.5 bg-black/85 backdrop-blur-sm rounded text-[9px] font-mono text-emerald-400 font-bold border border-emerald-500/30 shadow-md">
                      ✓ Rendered Asset
                    </div>
                  </div>

                  <div className="absolute bottom-3 right-3 z-10 pointer-events-none">
                    <div className="px-2.5 py-0.5 bg-[#FF5F1F] rounded-full text-[9px] font-mono text-white font-bold tracking-wider shadow-md">
                      ✓ COMPLIANT STORYBOARD ASSET
                    </div>
                  </div>

                  {/* Active Rendering Overlay */}
                  {isRenderingThis && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-2 z-20 text-white animate-in fade-in">
                      <RefreshCw className="w-8 h-8 text-[#FF5F1F] animate-spin" />
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-100">
                        Generating Scene {num} Visual...
                      </span>
                      <span className="text-[10px] text-slate-400 font-serif italic">
                        Sending prompt to image generation model
                      </span>
                    </div>
                  )}

                  {/* Error Overlay with Direct Retry */}
                  {hasError && !isRenderingThis && (
                    <div className="absolute inset-x-3 bottom-12 p-3 bg-red-950/90 border border-red-500/60 rounded-sm text-white text-xs z-20 flex items-center justify-between shadow-xl backdrop-blur-sm animate-in fade-in">
                      <div className="flex items-center space-x-2 overflow-hidden mr-2">
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                        <span className="text-red-200 font-serif text-[11px] truncate">
                          {sceneErrors[key]}
                        </span>
                      </div>
                      <button
                        onClick={() => handleRenderScene(num, key, promptText)}
                        className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-sm cursor-pointer shrink-0 transition"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                </div>

                {/* Prompt Directive Block */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/60 block">
                    EXACT PROMPT DIRECTIVE:
                  </span>
                  <div className="p-3.5 bg-[#FDFBF7] rounded-sm border border-[#1C1C1C]/10 text-xs sm:text-sm text-[#1C1C1C] font-serif italic leading-relaxed select-all">
                    &ldquo;{promptText}&rdquo;
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-2 border-t border-[#1C1C1C]/10">
                  <button
                    onClick={() => handleCopyPrompt(promptText, key)}
                    className="flex items-center space-x-1.5 text-xs text-[#1C1C1C]/70 hover:text-[#FF5F1F] font-bold uppercase tracking-wider cursor-pointer transition"
                  >
                    {copiedPromptIndex === key ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>COPY PROMPT</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleRenderScene(num, key, promptText)}
                    disabled={isRenderingThis || isRenderingAll}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-sm bg-[#1C1C1C] hover:bg-[#FF5F1F] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {isRenderingThis ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin text-[#FF5F1F]" />
                        <span>RENDERING...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-[#FF5F1F]" />
                        <span>RENDER SCENE {num}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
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
