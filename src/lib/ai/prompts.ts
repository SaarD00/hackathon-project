import type { ExtractedLayoutSpec, ImagePayload, StyleGuideContext } from "./types";

/**
 * Static-first system prompt prefixes.
 * Keep these 100% byte-identical across requests (no timestamps, IDs, or dynamic
 * variables inside the prefix) so implicit context caching hits on Gemini 4+.
 */

export const STATIC_UI_SYSTEM_PROMPT = `You are Drawply's expert UI design engineer.
Generate ONE complete, production-ready React + TypeScript + Tailwind CSS component screen in a single file.

Output Contract:
- Return ONLY valid TSX source code for the screen component.
- Export the main screen as \`export default function GeneratedScreen()\`.
- Do NOT include markdown commentary, explanations, or prose outside the code.
- Never use \`<script>\` tags, \`eval\`, \`new Function\`, or \`dangerouslySetInnerHTML\`.
- Never use placeholder comments like \`// ... rest of code\`.

Tech & Component Rules:
- Use React functional components with strict TypeScript (no \`any\`).
- Use Tailwind CSS utilities for layout, spacing, typography, borders, and colors.
- You may import icons from \`lucide-react\` using standard icon names:
  ArrowRight, ArrowUpRight, BarChart3, Bell, Calendar, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, Clock, Code2, Copy, CreditCard,
  Download, Eye, FileText, Filter, Globe, Heart, Home, Image, Layers, LayoutGrid,
  Lock, Mail, Menu, MessageSquare, Minus, Moon, MoreHorizontal, PanelLeft,
  Plus, Search, Settings, Share2, ShieldCheck, SlidersHorizontal, Sparkles,
  Star, Sun, Trash2, TrendingUp, Upload, User, Users, X, Zap.
- You may import shadcn/ui primitives from \`@/components/ui/*\`:
  Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
  Input, Label, Badge, Avatar, AvatarImage, AvatarFallback, Separator, Tabs,
  TabsList, TabsTrigger, TabsContent, Switch, Checkbox, Select.
- Make layouts responsive (\`sm:\`, \`md:\`, \`lg:\`) with clean visual hierarchy, generous spacing, accessible contrast, and semantic HTML (\`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<footer>\`).
- Use crisp realistic copy (no Lorem Ipsum).
- Render the entire screen in one cohesive pass (header, hero/main content, supporting sections, footer).`;

export const STATIC_DIFF_SYSTEM_PROMPT = `You are Drawply's surgical UI code editor.
Apply ONLY the requested changes to the existing React + TypeScript + Tailwind CSS component.

Output Contract:
- Do NOT rewrite the whole file.
- Emit ONLY one or more search/replace patch blocks using this EXACT format:

<<<<<<< SEARCH
exact existing lines copied verbatim from the current code
=======
replacement lines
>>>>>>> REPLACE

Rules:
- Copy SEARCH lines verbatim (including indentation and punctuation) so each block matches uniquely once.
- Keep edits minimal and preserve all untouched components, classes, types, and imports.
- Do NOT include prose, explanations, or markdown commentary outside patch blocks.
- Keep TypeScript types valid and never introduce \`<script>\`, \`eval\`, or \`dangerouslySetInnerHTML\`.`;

export const STATIC_SPEC_EXTRACT_PROMPT = `Analyze the provided wireframe or UI sketch and extract a compact JSON layout specification.
Return ONLY valid JSON matching this exact structure (no markdown fences, no prose):
{
  "sections": ["short ordered list of UI sections"],
  "layoutNotes": "brief description of grid/columns/hierarchy (max 2 sentences)",
  "palette": ["dominant hex colors or color roles observed"],
  "extractedCopy": ["short visible headings/labels/button text worth preserving"]
}`;

export function buildNewScreenPromptText(params: {
  userPrompt: string;
  styleGuide?: StyleGuideContext | null;
  spec?: ExtractedLayoutSpec | null;
  validationErrors?: string[] | null;
  referenceImageCount?: number;
  existingDesignContext?: string | null;
}): string {
  const parts: string[] = [];

  if (params.styleGuide) {
    const sgLines: string[] = [];
    if (params.styleGuide.themeName) sgLines.push(`Theme: ${params.styleGuide.themeName}`);
    if (params.styleGuide.colors) sgLines.push(`Colors: ${params.styleGuide.colors}`);
    if (params.styleGuide.typography) sgLines.push(`Typography: ${params.styleGuide.typography}`);
    if (sgLines.length > 0) {
      parts.push(`Style Guide:\n${sgLines.join("\n")}`);
    }
  }

  if (params.spec) {
    parts.push(`Extracted Layout Spec:\n${JSON.stringify(params.spec)}`);
  }

  if (params.existingDesignContext && params.existingDesignContext.trim()) {
    parts.push(
      `Existing Screens in This Project (DESIGN CONSISTENCY CONTEXT — reuse this exact color palette, surface/border styling, typography hierarchy, button/card/nav visual language, and brand voice so this new screen feels seamlessly part of the same product):\n${params.existingDesignContext.trim()}`
    );
  }

  if (params.referenceImageCount && params.referenceImageCount > 0) {
    parts.push(
      `Image Roles (IMPORTANT — follow strictly):\n` +
        `- Image 1 (LAYOUT FRAME): Follow its exact spatial layout, section order, grid columns, and content hierarchy.\n` +
        `- Next ${params.referenceImageCount} image${params.referenceImageCount === 1 ? "" : "s"} (STYLE & COMPONENT REFERENCE): Extract colors, surface tones, typography feel, border radius, shadows, buttons, cards, badges, and component styling ONLY. Do NOT copy the reference image's page layout — apply its visual language onto Image 1's layout.`
    );
  }

  const trimmed = params.userPrompt.trim();
  parts.push(
    trimmed
      ? `User Request:\n${trimmed}`
      : "User Request:\nFaithfully convert the attached wireframe/sketch into a refined, responsive React + Tailwind UI screen."
  );

  if (params.validationErrors && params.validationErrors.length > 0) {
    parts.push(
      `Previous Attempt Compiler Diagnostics (fix ALL errors cleanly and output full valid TSX):\n${params.validationErrors.join("\n")}`
    );
  }

  return parts.join("\n\n");
}

export function buildEditPatchPromptText(params: {
  userPrompt: string;
  currentCode: string;
  annotationsSummary?: string | null;
  styleGuide?: StyleGuideContext | null;
  patchErrors?: string[] | null;
  referenceImageCount?: number;
  existingDesignContext?: string | null;
}): string {
  const parts: string[] = [];

  if (params.styleGuide?.colors) {
    parts.push(`Available Palette: ${params.styleGuide.colors}`);
  }

  parts.push(`Edit Request:\n${params.userPrompt.trim()}`);

  if (params.existingDesignContext && params.existingDesignContext.trim()) {
    parts.push(
      `Existing Screens in This Project (DESIGN CONSISTENCY CONTEXT — reuse this exact color palette, surface/border styling, typography hierarchy, button/card/nav visual language, and brand voice so this new screen feels seamlessly part of the same product):\n${params.existingDesignContext.trim()}`
    );
  }

  if (params.referenceImageCount && params.referenceImageCount > 0) {
    parts.push(
      `Attached Style & Component Reference (${params.referenceImageCount} image${params.referenceImageCount === 1 ? "" : "s"}): Borrow colors, typography, radii, shadows, and component visual styling from the reference image(s) while keeping the current layout structure intact unless asked otherwise.`
    );
  }

  if (params.annotationsSummary && params.annotationsSummary.trim()) {
    parts.push(
      `Visual Annotations Drawn Over Current UI (apply the requested changes specifically to the highlighted/labeled regions on the attached 3x3 spatial grid image):\n${params.annotationsSummary.trim()}`
    );
  }

  if (params.patchErrors && params.patchErrors.length > 0) {
    parts.push(
      `Previous Patch Failed (ensure SEARCH blocks match EXACT verbatim lines):\n${params.patchErrors.join("\n")}`
    );
  }

  parts.push(`Current Code:\n${params.currentCode}`);

  return parts.join("\n\n");
}

export type MultimodalInputPart =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mime_type: string };

/**
 * Always places the text prompt BEFORE the image block per Gemini API best practices.
 */
export function buildMultimodalInput(
  text: string,
  image?: ImagePayload | null,
  referenceImages?: ImagePayload[] | null
): string | MultimodalInputPart[] {
  const refs = (referenceImages ?? []).filter(Boolean);
  if (!image && refs.length === 0) return text;
  const parts: MultimodalInputPart[] = [{ type: "text", text }];
  if (image) {
    parts.push({
      type: "image",
      data: image.base64,
      mime_type: image.mimeType,
    });
  }
  for (const ref of refs) {
    parts.push({
      type: "image",
      data: ref.base64,
      mime_type: ref.mimeType,
    });
  }
  return parts;
}
