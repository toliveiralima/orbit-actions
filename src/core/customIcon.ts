/**
 * Pure, offline-first validation and processing utilities for custom slot icons.
 * Enforces strict MIME allowlists, size bounds, and static SVG sanitization so
 * uploaded or persisted custom icons are always safe when rendered inside <img>.
 */

export const MAX_CUSTOM_ICON_FILE_BYTES = 256 * 1024; // 256 KB raw upload limit
export const MAX_CUSTOM_ICON_DATA_URL_LENGTH = 96_000; // ~70 KB decoded
export const CUSTOM_ICON_RENDER_DIMENSION = 96; // Crisp downscaled raster target (px)

export const ALLOWED_CUSTOM_ICON_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/svg+xml",
] as const;

export type AllowedCustomIconMimeType = (typeof ALLOWED_CUSTOM_ICON_MIME_TYPES)[number];

export interface CustomIconValidationResult {
  ok: boolean;
  dataUrl?: string;
  name?: string;
  error?: string;
}

const SAFE_DATA_URL_PATTERN =
  /^data:image\/(png|jpeg|webp|x-icon|vnd\.microsoft\.icon|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

const FORBIDDEN_SVG_PATTERNS: readonly RegExp[] = [
  /<\s*script\b/i,
  /<\s*foreignobject\b/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /<\s*link\b/i,
  /<\s*meta\b/i,
  /\bon[a-z]+\s*=/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /(?:xlink:href|href)\s*=\s*["']\s*(?:https?:|\/\/)/i,
  /url\s{0,8}\(\s{0,8}["']?\s{0,8}(?:https?:|\/\/)/i,
];

function decodeBase64Utf8(base64: string): string | null {
  try {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Validates that raw SVG text is strictly static, local-only, and contains no scripts,
 * event handlers, embedded HTML/objects, or external network references.
 */
export function validateSvgMarkup(svgText: string): { valid: boolean; reason?: string } {
  const trimmed = svgText.trim();
  if (!trimmed) {
    return { valid: false, reason: "O arquivo SVG está vazio." };
  }
  if (!/<svg[\s>]/i.test(trimmed) || !/<\/svg>/i.test(trimmed)) {
    return { valid: false, reason: "O arquivo não possui um elemento <svg> válido." };
  }
  for (const pattern of FORBIDDEN_SVG_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        valid: false,
        reason: "O SVG contém scripts, eventos inline ou referências externas bloqueadas por segurança.",
      };
    }
  }
  return { valid: true };
}

/**
 * Validates a persisted or newly created custom icon data URL.
 * Rejects unsafe schemes, oversized payloads, and non-static SVG content.
 */
export function isValidCustomIconDataUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_CUSTOM_ICON_DATA_URL_LENGTH) return false;

  const match = trimmed.match(SAFE_DATA_URL_PATTERN);
  if (!match) return false;

  if (match[1] === "svg+xml") {
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx === -1) return false;
    const decoded = decodeBase64Utf8(trimmed.slice(commaIdx + 1));
    if (!decoded) return false;
    return validateSvgMarkup(decoded).valid;
  }

  return true;
}

export function sanitizeCustomIconName(rawName: unknown): string | undefined {
  if (typeof rawName !== "string") return undefined;
  const cleaned = rawName
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>:"/\\|?*]/g, "")
    .trim()
    .slice(0, 48);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function inferMimeFromFileName(fileName: string): AllowedCustomIconMimeType | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".ico")) return "image/x-icon";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return null;
}

export function isAllowedCustomIconMime(mime: string): mime is AllowedCustomIconMimeType {
  return (ALLOWED_CUSTOM_ICON_MIME_TYPES as readonly string[]).includes(mime.toLowerCase());
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Falha ao ler arquivo de imagem."));
      }
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo selecionado."));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Falha ao ler arquivo SVG."));
      }
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo SVG."));
    reader.readAsText(file);
  });
}

function downscaleRasterDataUrl(rawDataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || typeof Image === "undefined") {
      resolve(rawDataUrl);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        resolve(rawDataUrl);
        return;
      }

      const maxDim = CUSTOM_ICON_RENDER_DIMENSION;
      const scale = Math.min(1, maxDim / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      // Keep small PNG/WebP data URLs untouched if already compact
      if (scale === 1 && rawDataUrl.length <= 24_000) {
        resolve(rawDataUrl);
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, targetW, targetH);

      try {
        const optimized = canvas.toDataURL("image/png");
        resolve(optimized.length < rawDataUrl.length ? optimized : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

/**
 * Validates and converts a user-selected File into a safe, compact data URL ready for local persistence.
 */
export async function processCustomIconFile(file: File): Promise<CustomIconValidationResult> {
  if (!file) {
    return { ok: false, error: "Nenhum arquivo selecionado." };
  }

  if (file.size === 0) {
    return { ok: false, error: "O arquivo selecionado está vazio." };
  }

  if (file.size > MAX_CUSTOM_ICON_FILE_BYTES) {
    return {
      ok: false,
      error: "O arquivo ultrapassa o limite de 256 KB. Escolha um ícone mais leve.",
    };
  }

  const normalizedMime = file.type ? file.type.toLowerCase() : "";
  const resolvedMime = isAllowedCustomIconMime(normalizedMime)
    ? normalizedMime
    : inferMimeFromFileName(file.name);

  if (!resolvedMime) {
    return {
      ok: false,
      error: "Formato não suportado. Use PNG, SVG, WebP, JPG ou ICO.",
    };
  }

  const cleanName = sanitizeCustomIconName(file.name) ?? "icone-personalizado";

  try {
    if (resolvedMime === "image/svg+xml") {
      const svgText = await readFileAsText(file);
      const check = validateSvgMarkup(svgText);
      if (!check.valid) {
        return { ok: false, error: check.reason };
      }
      const encoded = `data:image/svg+xml;base64,${encodeUtf8Base64(svgText.trim())}`;
      if (!isValidCustomIconDataUrl(encoded)) {
        return {
          ok: false,
          error: "O arquivo SVG excedeu o tamanho máximo permitido após codificação.",
        };
      }
      return { ok: true, dataUrl: encoded, name: cleanName };
    }

    const rawDataUrl = await readFileAsDataUrl(file);
    const processed = await downscaleRasterDataUrl(rawDataUrl);
    if (!isValidCustomIconDataUrl(processed)) {
      return {
        ok: false,
        error: "A imagem selecionada não pôde ser validada ou excedeu o tamanho limite.",
      };
    }
    return { ok: true, dataUrl: processed, name: cleanName };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao processar o ícone selecionado.",
    };
  }
}
