/**
 * Fast, allocation-light color helper converting hex / rgba strings
 * with an optional opacity multiplier (0..1) for canvas shape rendering.
 */
export function normalizeHex(raw?: string | null, fallback = "#ffffff"): string {
  if (!raw || raw === "transparent") return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^#[0-9a-f]{4}$/i.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^#[0-9a-f]{8}$/i.test(trimmed)) {
    return trimmed.slice(0, 7).toLowerCase();
  }
  const rgbMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const toHex = (n: string) =>
      Math.max(0, Math.min(255, Number.parseInt(n, 10)))
        .toString(16)
        .padStart(2, "0");
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`;
  }
  return fallback;
}

export function applyColorOpacity(
  color: string | null | undefined,
  opacity: number = 1
): string {
  if (!color || color === "transparent") return "transparent";
  const clamped = Math.max(0, Math.min(1, opacity));
  if (clamped >= 0.999) return color;

  const trimmed = color.trim();
  const rgbaMatch = trimmed.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i
  );
  if (rgbaMatch) {
    const baseA = rgbaMatch[4] !== undefined ? Number.parseFloat(rgbaMatch[4]) : 1;
    const finalA = Math.max(0, Math.min(1, baseA * clamped));
    return `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, ${Number(finalA.toFixed(3))})`;
  }

  const hex = normalizeHex(trimmed, "");
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return color;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Number(clamped.toFixed(3))})`;
}

export function strokeDashArrayFor(
  style: "solid" | "dashed" | "dotted" | undefined,
  strokeWidth: number
): string | undefined {
  const w = Math.max(1, strokeWidth);
  if (style === "dashed") return `${w * 3.5} ${w * 2.2}`;
  if (style === "dotted") return `0.1 ${w * 2.4}`;
  return undefined;
}
