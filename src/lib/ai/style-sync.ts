import { fetchMutation } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export interface ExtractedSwatch {
  name: string;
  hexColor: string;
  description?: string;
}

export interface ExtractedStyleGuide {
  theme: string;
  description: string;
  colorSections: {
    primary: { title: "Primary Colours"; swatches: ExtractedSwatch[] };
    secondary: { title: "Secondary & Accent Colors"; swatches: ExtractedSwatch[] };
    uiComponents: { title: "UI Component Colors"; swatches: ExtractedSwatch[] };
    status: { title: "Status & Feedback Colors"; swatches: ExtractedSwatch[] };
  };
  typography: Array<{
    title: string;
    styles: Array<{
      name: string;
      fontFamily: string;
      fontSize: string;
      fontWeight: string;
      lineHeight: string;
      letterSpacing: string;
      description?: string;
    }>;
  }>;
}

// Common Tailwind color tokens mapped to hex for accurate extraction when code uses utility classes
const TAILWIND_HEX_MAP: Record<string, string> = {
  "slate-950": "#020617",
  "slate-900": "#0F172A",
  "slate-800": "#1E293B",
  "slate-700": "#334155",
  "slate-500": "#64748B",
  "slate-400": "#94A3B8",
  "slate-200": "#E2E8F0",
  "slate-100": "#F1F5F9",
  "slate-50": "#F8FAFC",
  "zinc-950": "#09090B",
  "zinc-900": "#18181B",
  "zinc-800": "#27272A",
  "zinc-700": "#3F3F46",
  "zinc-400": "#A1A1AA",
  "zinc-200": "#E4E4E7",
  "zinc-100": "#F4F4F5",
  "zinc-50": "#FAFAFA",
  "neutral-950": "#0A0A0A",
  "neutral-900": "#171717",
  "neutral-800": "#262626",
  "neutral-100": "#F5F5F5",
  "stone-950": "#0C0A09",
  "stone-900": "#1C1917",
  "stone-100": "#F5F5F4",
  "indigo-600": "#4F46E5",
  "indigo-500": "#6366F1",
  "indigo-400": "#818CF8",
  "indigo-300": "#A5B4FC",
  "violet-600": "#7C3AED",
  "violet-500": "#8B5CF6",
  "violet-400": "#A78BFA",
  "purple-600": "#9333EA",
  "purple-500": "#A855F7",
  "purple-400": "#C084FC",
  "blue-600": "#2563EB",
  "blue-500": "#3B82F6",
  "blue-400": "#60A5FA",
  "sky-500": "#0EA5E9",
  "sky-400": "#38BDF8",
  "sky-300": "#7DD3FC",
  "cyan-500": "#06B6D4",
  "cyan-400": "#22D3EE",
  "teal-500": "#14B8A6",
  "emerald-500": "#10B981",
  "emerald-400": "#34D399",
  "green-500": "#22C55E",
  "amber-500": "#F59E0B",
  "amber-400": "#FBBF24",
  "orange-500": "#F97316",
  "rose-500": "#F43F5E",
  "rose-400": "#FB7185",
  "red-500": "#EF4444",
  "pink-500": "#EC4899",
  "fuchsia-500": "#D946EF",
};

function expandHex(hex: string): string | null {
  const clean = hex.replace(/^#/, "").trim();
  if (/^[0-9a-f]{6}$/i.test(clean)) return `#${clean.toUpperCase()}`;
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return `#${clean
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function getColorMetrics(hex: string): {
  lum: number;
  sat: number;
  hue: number;
} {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const lum = 0.2126 * rn + 0.7152 * gn + 0.0722 * bn;
  const sat = max === 0 ? 0 : d / max;
  let hue = 0;
  if (d !== 0) {
    if (max === rn) hue = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) hue = ((bn - rn) / d + 2) * 60;
    else hue = ((rn - gn) / d + 4) * 60;
  }
  return { lum, sat, hue };
}

function isNearDuplicate(hex: string, list: string[]): boolean {
  const a = hexToRgb(hex);
  return list.some((other) => {
    const b = hexToRgb(other);
    const dist = Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
    return dist < 24;
  });
}

function extractFonts(code: string): {
  displayFont: string;
  bodyFont: string;
  monoFont: string;
} {
  const fontCandidates: string[] = [];

  // Look for fontFamily / font-['...'] / Google Fonts references
  const quotedFonts = code.matchAll(
    /(?:fontFamily\s*[:=]\s*['"]|font-\[['"]?)([A-Za-z][A-Za-z0-9\s-]{2,28})/g
  );
  for (const m of quotedFonts) {
    const name = m[1].split(",")[0].replace(/['"\]]/g, "").trim();
    if (
      name &&
      !/^(sans|serif|mono|inherit|system-ui|ui-sans-serif)$/i.test(name) &&
      !fontCandidates.includes(name)
    ) {
      fontCandidates.push(name);
    }
  }

  const hasSerif = /\bfont-serif\b/i.test(code);
  const hasMono = /\bfont-mono\b/i.test(code);

  const displayFont =
    fontCandidates[0] || (hasSerif ? "Playfair Display" : "Plus Jakarta Sans");
  const bodyFont = fontCandidates[1] || fontCandidates[0] || "Inter";
  const monoFont = hasMono ? "JetBrains Mono" : "JetBrains Mono";

  return { displayFont, bodyFont, monoFont };
}

function detectHeadingSize(code: string): {
  displaySize: string;
  displayLineHeight: string;
  headingSize: string;
  headingLineHeight: string;
} {
  let displaySize = "48px";
  let displayLineHeight = "1.08";
  if (/\btext-7xl\b/.test(code)) {
    displaySize = "72px";
    displayLineHeight = "1.02";
  } else if (/\btext-6xl\b/.test(code)) {
    displaySize = "60px";
    displayLineHeight = "1.05";
  } else if (/\btext-5xl\b/.test(code)) {
    displaySize = "48px";
    displayLineHeight = "1.08";
  } else if (/\btext-4xl\b/.test(code)) {
    displaySize = "36px";
    displayLineHeight = "1.14";
  }

  let headingSize = "24px";
  let headingLineHeight = "1.25";
  if (/\btext-3xl\b/.test(code)) {
    headingSize = "30px";
    headingLineHeight = "1.2";
  } else if (/\btext-2xl\b/.test(code)) {
    headingSize = "24px";
    headingLineHeight = "1.25";
  } else if (/\btext-xl\b/.test(code)) {
    headingSize = "20px";
    headingLineHeight = "1.3";
  }

  return { displaySize, displayLineHeight, headingSize, headingLineHeight };
}

/**
 * Deterministically extracts a complete Drawply `StyleGuide` JSON (colors + typography)
 * directly from generated React/TSX or HTML code with 0 extra AI tokens.
 */
export function extractStyleGuideFromCode(code: string): ExtractedStyleGuide {
  const counts = new Map<string, number>();

  const bump = (hex: string, weight = 1) => {
    counts.set(hex, (counts.get(hex) ?? 0) + weight);
  };

  // 1. Collect explicit hex colors (higher weight for bg-/from-/to- roles)
  const hexMatches = code.matchAll(/(bg-|from-|via-|to-|text-|border-)?\[?(#[0-9a-fA-F]{3,6})\b/g);
  for (const m of hexMatches) {
    const normalized = expandHex(m[2]);
    if (!normalized) continue;
    const prefix = m[1] || "";
    const weight = prefix === "bg-" || prefix === "from-" ? 3 : 2;
    bump(normalized, weight);
  }

  // 2. Collect Tailwind utility color tokens
  const twMatches = code.matchAll(
    /\b(?:bg|text|border|from|via|to|ring)-([a-z]+-\d{2,3})\b/g
  );
  for (const m of twMatches) {
    const hex = TAILWIND_HEX_MAP[m[1]];
    if (hex) bump(hex, 1);
  }

  const ranked = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);

  const darkNeutrals: string[] = [];
  const lightNeutrals: string[] = [];
  const accents: string[] = [];
  const greens: string[] = [];
  const ambers: string[] = [];
  const reds: string[] = [];

  for (const hex of ranked) {
    const { lum, sat, hue } = getColorMetrics(hex);
    if (sat < 0.22) {
      if (lum < 0.35 && !isNearDuplicate(hex, darkNeutrals)) {
        darkNeutrals.push(hex);
      } else if (lum >= 0.35 && !isNearDuplicate(hex, lightNeutrals)) {
        lightNeutrals.push(hex);
      }
    } else {
      if (!isNearDuplicate(hex, accents)) accents.push(hex);
      if (hue >= 95 && hue <= 165 && !isNearDuplicate(hex, greens)) greens.push(hex);
      if (hue >= 28 && hue <= 62 && !isNearDuplicate(hex, ambers)) ambers.push(hex);
      if ((hue <= 16 || hue >= 340) && !isNearDuplicate(hex, reds)) reds.push(hex);
    }
  }

  // Determine whether the screen is predominantly dark or light
  const isDarkTheme =
    darkNeutrals.length > 0 &&
    (/\bbg-(?:black|slate-950|slate-900|zinc-950|zinc-900|neutral-950|neutral-900|#0|#1)/i.test(
      code
    ) ||
      darkNeutrals.length >= lightNeutrals.length);

  const primaryHex = accents[0] ?? "#6366F1";
  const primaryAltHex = accents[1] ?? "#C3C0FF";
  const secondaryHex = accents[2] ?? "#7BD0FF";
  const secondaryAltHex = accents[3] ?? "#8B5CF6";

  const bgHex = isDarkTheme
    ? darkNeutrals[0] ?? "#06060B"
    : lightNeutrals[0] ?? "#FFFFFF";
  const surfaceHex = isDarkTheme
    ? darkNeutrals[1] ?? "#11111A"
    : lightNeutrals[1] ?? "#F8FAFC";
  const elevatedHex = isDarkTheme
    ? darkNeutrals[2] ?? "#181824"
    : lightNeutrals[2] ?? "#E2E8F0";
  const inkHex = isDarkTheme
    ? lightNeutrals[0] ?? "#E4E1EE"
    : darkNeutrals[0] ?? "#0F172A";

  const { displayFont, bodyFont, monoFont } = extractFonts(code);
  const { displaySize, displayLineHeight, headingSize, headingLineHeight } =
    detectHeadingSize(code);

  const hasTightTracking = /\btracking-tight(?:er)?\b/.test(code);
  const hasBoldDisplay = /\bfont-(?:bold|extrabold|black)\b/.test(code);

  return {
    theme: isDarkTheme ? "Dark Product System" : "Light Editorial System",
    description:
      "Automatically synced from your live generated canvas screens and latest visual edits.",
    colorSections: {
      primary: {
        title: "Primary Colours",
        swatches: [
          { name: "Primary Accent", hexColor: primaryHex, description: "Main brand CTA & interactive focus" },
          { name: "Primary Soft", hexColor: primaryAltHex, description: "Secondary emphasis & active highlights" },
        ],
      },
      secondary: {
        title: "Secondary & Accent Colors",
        swatches: [
          { name: "Secondary Accent", hexColor: secondaryHex, description: "Complementary visual accent" },
          { name: "Highlight Tone", hexColor: secondaryAltHex, description: "Badges, rings, and gradients" },
        ],
      },
      uiComponents: {
        title: "UI Component Colors",
        swatches: [
          { name: "Canvas Background", hexColor: bgHex, description: "Base page backdrop" },
          { name: "Surface Low", hexColor: surfaceHex, description: "Cards & container panels" },
          { name: "Surface Elevated", hexColor: elevatedHex, description: "Hover states, inputs, and borders" },
          { name: "Primary Ink", hexColor: inkHex, description: "High-contrast readable text" },
        ],
      },
      status: {
        title: "Status & Feedback Colors",
        swatches: [
          { name: "Success", hexColor: greens[0] ?? "#34D399", description: "Positive states & confirmations" },
          { name: "Warning", hexColor: ambers[0] ?? "#FBBF24", description: "Pending notices & caution" },
          { name: "Error", hexColor: reds[0] ?? "#FB7185", description: "Destructive & error feedback" },
        ],
      },
    },
    typography: [
      {
        title: "Core Typography",
        styles: [
          {
            name: "Display / H1",
            fontFamily: displayFont,
            fontSize: displaySize,
            fontWeight: hasBoldDisplay ? "700" : "600",
            lineHeight: displayLineHeight,
            letterSpacing: hasTightTracking ? "-0.035em" : "-0.02em",
            description: "Hero headlines & top-level screen titles",
          },
          {
            name: "Section / H2",
            fontFamily: displayFont,
            fontSize: headingSize,
            fontWeight: "600",
            lineHeight: headingLineHeight,
            letterSpacing: "-0.02em",
            description: "Section headers & card titles",
          },
          {
            name: "Body & UI",
            fontFamily: bodyFont,
            fontSize: "14px",
            fontWeight: "400",
            lineHeight: "1.6",
            letterSpacing: "0em",
            description: "Paragraphs, buttons, inputs, and controls",
          },
          {
            name: "Code / Mono",
            fontFamily: monoFont,
            fontSize: "12px",
            fontWeight: "500",
            lineHeight: "1.5",
            letterSpacing: "0.02em",
            description: "Badges, metrics, and technical metadata",
          },
        ],
      },
    ],
  };
}

function isLikelyConvexId(id?: string): id is string {
  return Boolean(id && /^[a-z0-9]{20,}$/i.test(id.trim()));
}

/**
 * Automatically syncs the project's Convex Style Guide & Typography whenever a
 * screen is generated or edited. Never throws so generation UX is unaffected.
 */
export async function syncProjectStyleGuideFromCode(params: {
  projectId?: string;
  code: string;
  convexToken?: string | null;
}): Promise<ExtractedStyleGuide | null> {
  if (!params.projectId || !isLikelyConvexId(params.projectId)) return null;
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) return null;

  try {
    const styleGuide = extractStyleGuideFromCode(params.code);
    await fetchMutation(
      api.projects.updateProjectStyleGuide,
      {
        projectId: params.projectId as Id<"projects">,
        styleGuide,
      },
      params.convexToken ? { token: params.convexToken } : undefined
    );
    return styleGuide;
  } catch (err) {
    console.warn("Auto style-guide sync skipped:", err);
    return null;
  }
}
