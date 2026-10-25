/**
 * Frontend SVG Module with Dynamic Text Wrapping and High-Resolution Canvas PNG Export
 */

export interface PosterSVGData {
  mainHeadline: string;
  subheadline: string;
  directivePrompt: string;
  paletteColor?: string;
}

function escapeXml(unsafe: string): string {
  return String(unsafe || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapSvgLines(text: string, maxCharsPerLine: number, maxLines: number = 3): string[] {
  const words = String(text || "").trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if (!currentLine) {
      currentLine = word;
    } else if ((currentLine + " " + word).length <= maxCharsPerLine) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
      if (lines.length >= maxLines - 1) {
        break;
      }
    }
  }
  if (currentLine && lines.length < maxLines) {
    const consumedWords = lines.join(" ").split(/\s+/).filter(Boolean).length;
    const remaining = words.slice(consumedWords).join(" ");
    lines.push(remaining.length > maxCharsPerLine + 8 ? remaining.slice(0, maxCharsPerLine + 5) + "..." : remaining);
  }
  return lines.length > 0 ? lines : [""];
}

// Fix 1: Dynamically wrapped SVG markup generator
export function generatePosterSVG(data: PosterSVGData): string {
  const bgColor = data.paletteColor || "#FFC107";
  const isDarkBg = bgColor.toUpperCase() === "#1C1C1C" || bgColor.toUpperCase() === "#0F172A";
  const primaryTextColor = isDarkBg ? "#FFFFFF" : "#000000";
  const secondaryTextColor = isDarkBg ? "#F8FAFC" : "#111111";
  const strokeColor = isDarkBg ? "#FF5F1F" : "#000000";
  const subBoxFill = isDarkBg ? "#FF5F1F" : "#000000";

  const headlineLines = wrapSvgLines(data.mainHeadline, 22, 3);
  const directiveLines = wrapSvgLines(data.directivePrompt, 46, 3);

  const headlineTspans = headlineLines
    .map((line, idx) => `<tspan x="400" dy="${idx === 0 ? 0 : 62}">${escapeXml(line)}</tspan>`)
    .join("");

  const directiveTspans = directiveLines
    .map((line, idx) => `<tspan x="400" dy="${idx === 0 ? 0 : 34}">${escapeXml(line)}</tspan>`)
    .join("");

  const startYHeadline = headlineLines.length === 1 ? 320 : headlineLines.length === 2 ? 285 : 250;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" width="100%" height="100%">
    <style>
      .title { font-family: 'Impact', 'Arial Black', sans-serif; font-size: 54px; fill: ${primaryTextColor}; text-anchor: middle; font-weight: 900; }
      .sub-box { fill: ${subBoxFill}; rx: 8px; }
      .sub-text { font-family: 'Arial', sans-serif; font-size: 22px; fill: #FFFFFF; text-anchor: middle; font-weight: bold; }
      .directive { font-family: 'Georgia', serif; font-size: 24px; fill: ${secondaryTextColor}; text-anchor: middle; font-style: italic; }
      .meta { font-family: 'Arial', sans-serif; font-size: 16px; fill: ${primaryTextColor}; font-weight: bold; letter-spacing: 3px; }
    </style>
    
    <rect width="800" height="1200" fill="${bgColor}" stroke="${strokeColor}" stroke-width="20"/>
    <text x="400" y="62" text-anchor="middle" class="meta">SAFETY DIRECTIVE • ZERO COMPROMISE</text>
    <line x1="40" y1="80" x2="760" y2="80" stroke="${strokeColor}" stroke-width="4"/>
    
    <text x="400" y="${startYHeadline}" class="title">${headlineTspans}</text>
    
    <rect x="80" y="480" width="640" height="140" class="sub-box" rx="8"/>
    <foreignObject x="100" y="500" width="600" height="100">
      <div xmlns="http://www.w3.org/1999/xhtml" style="color: #FFF; font-family: sans-serif; font-weight: bold; font-size: 20px; text-align: center; text-transform: uppercase; line-height: 1.3; display: flex; align-items: center; justify-content: center; height: 100%;">
        "${escapeXml(data.subheadline)}"
      </div>
    </foreignObject>
    
    <text x="400" y="720" class="directive">${directiveTspans}</text>
    
    <line x1="40" y1="1110" x2="760" y2="1110" stroke="${strokeColor}" stroke-width="2" stroke-opacity="0.5"/>
    <text x="400" y="1148" text-anchor="middle" class="meta">SAFETYSTORY AI • SITE PROTOCOL</text>
  </svg>`;
}

// Fix 2: Convert SVG to PNG download for universal gallery compatibility
export function downloadPosterAsPNG(
  svgElement: SVGElement | string,
  fileName: string = "SafetyPoster.png"
): void {
  const svgData =
    typeof svgElement === "string"
      ? svgElement
      : new XMLSerializer().serializeToString(svgElement);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = new Image();

  // Set high-resolution poster dimensions
  canvas.width = 1600;
  canvas.height = 2400;

  img.onload = () => {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngUrl = canvas.toDataURL("image/png");

    const downloadLink = document.createElement("a");
    downloadLink.href = pngUrl;
    downloadLink.download = fileName;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
}

// Helper: Download SVG directly
export function downloadPosterAsSVG(
  svgContent: string,
  fileName: string = "SafetyPoster.svg"
): void {
  const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);
}

// Helper: Generate high-contrast safety storyboard scene SVG data URI for instant client-side rendering
export function generateSceneArtworkSVG(
  prompt: string,
  aspectRatio: string = "16:9",
  sceneNumber?: number,
  subtitle?: string,
  role?: "setup" | "hazard" | "control"
): string {
  const cleanPrompt = escapeXml(String(prompt || "Workplace safety control verification").slice(0, 140));
  const is16by9 = aspectRatio === "16:9" || !aspectRatio;
  const width = is16by9 ? 960 : 720;
  const height = is16by9 ? 540 : 720;

  const isFire = /fire|hot|weld|flame|burn|arc|plasma/i.test(prompt);
  const isElectric = /electric|wire|energy|lockout|loto|breaker|switch|psi|gauge/i.test(prompt);
  const isHeight = /height|fall|scaffold|ladder|beam|roof|lanyard|harness/i.test(prompt);
  const isChemical = /chemical|spill|fume|gas|toxic|h2s|confined/i.test(prompt);
  const isForklift = /forklift|warehouse|aisle|pedestrian|pallet|truck/i.test(prompt);

  const accentColor =
    role === "control"
      ? "#10B981"
      : role === "hazard"
      ? "#F59E0B"
      : isFire
      ? "#EF4444"
      : isElectric
      ? "#F59E0B"
      : isHeight
      ? "#3B82F6"
      : isChemical
      ? "#10B981"
      : isForklift
      ? "#06B6D4"
      : "#FF5F1F";

  const badgeLabel =
    role === "control"
      ? "CORRECTIVE CONTROL • VERIFIED ZERO-RISK"
      : role === "hazard"
      ? "HAZARD THRESHOLD • CRITICAL DECISION POINT"
      : role === "setup"
      ? "BASELINE SETUP • OPERATIONAL CONTEXT"
      : isFire
      ? "THERMAL / ARC HAZARD CONTROL"
      : isElectric
      ? "ZERO-ENERGY LOTO VERIFICATION"
      : isHeight
      ? "FALL ARREST & TIE-OFF PROTOCOL"
      : isChemical
      ? "ATMOSPHERIC & HAZMAT CONTROL"
      : isForklift
      ? "3-METER PEDESTRIAN EXCLUSION ZONE"
      : "VERIFIED SITE SAFETY PROTOCOL";

  const lines = wrapSvgLines(prompt || "Workplace safety control verification", 54, 2);
  const line1 = escapeXml(lines[0] || "");
  const line2 = escapeXml(lines[1] || "");
  const sceneHeader = sceneNumber ? `SCENE #${sceneNumber}` : "STORYBOARD FRAME";
  const subLabel = subtitle ? escapeXml(subtitle) : "HD 4K PRODUCTION ASSET";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0F19" />
      <stop offset="50%" stop-color="#151D2F" />
      <stop offset="100%" stop-color="#07090E" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accentColor}" />
      <stop offset="100%" stop-color="#FF5F1F" />
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#FFFFFF" stroke-width="0.5" stroke-opacity="0.07" />
    </pattern>
    <radialGradient id="glow" cx="50%" cy="40%" r="50%">
      <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Background Layer -->
  <rect width="${width}" height="${height}" fill="url(#bgGrad)" />
  <rect width="${width}" height="${height}" fill="url(#glow)" />
  <rect width="${width}" height="${height}" fill="url(#grid)" />

  <!-- Industrial Viewport Frame -->
  <rect x="20" y="20" width="${width - 40}" height="${height - 40}" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.18" rx="8" />
  <line x1="20" y1="64" x2="${width - 20}" y2="64" stroke="${accentColor}" stroke-width="2.5" stroke-opacity="0.9" />

  <!-- Top Metadata Bar -->
  <text x="44" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="800" fill="${accentColor}" letter-spacing="2">SAFETYSTORY AI • ${badgeLabel}</text>
  <text x="${width - 44}" y="47" font-family="monospace" font-size="11" font-weight="700" fill="#94A3B8" text-anchor="end">${sceneHeader} • ${subLabel}</text>

  <!-- Center Artwork Symbol / Emblem -->
  <circle cx="${width / 2}" cy="${height / 2 - 32}" r="50" fill="#151D2F" stroke="${accentColor}" stroke-width="3" />
  <polygon points="${width / 2},${height / 2 - 62} ${width / 2 - 28},${height / 2 - 10} ${width / 2 + 28},${height / 2 - 10}" fill="none" stroke="${accentColor}" stroke-width="3.5" stroke-linejoin="round" />
  <line x1="${width / 2}" y1="${height / 2 - 42}" x2="${width / 2}" y2="${height / 2 - 24}" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
  <circle cx="${width / 2}" cy="${height / 2 - 16}" r="2.5" fill="#FFFFFF" />

  <!-- Lower Directive Card -->
  <rect x="50" y="${height - 146}" width="${width - 100}" height="94" rx="8" fill="#0B0F19" fill-opacity="0.92" stroke="#FFFFFF" stroke-width="1.2" stroke-opacity="0.15" />
  <text x="${width / 2}" y="${height - 114}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="800" fill="${accentColor}" text-anchor="middle" letter-spacing="2">VISUAL SCENE DIRECTIVE</text>
  <text x="${width / 2}" y="${height - 88}" font-family="Georgia, serif" font-style="italic" font-size="14" fill="#F8FAFC" text-anchor="middle">"${line1}"</text>
  ${line2 ? `<text x="${width / 2}" y="${height - 66}" font-family="Georgia, serif" font-style="italic" font-size="14" fill="#CBD5E1" text-anchor="middle">"${line2}"</text>` : ""}

  <!-- Bottom Accent Tag -->
  <rect x="${width / 2 - 105}" y="${height - 24}" width="210" height="20" rx="10" fill="url(#accentGrad)" />
  <text x="${width / 2}" y="${height - 10}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">✓ RENDERED SAFETY ASSET</text>
</svg>`;

  try {
    return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
  } catch (e) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
}

