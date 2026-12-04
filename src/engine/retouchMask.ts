import { RetouchBrushSettings, RetouchBrushType, RetouchMaskData } from '../types/editor';

export const BRUSH_CHANNEL_INDEX: Record<Exclude<RetouchBrushType, 'eraser'>, number> = {
  beard: 0,      // R: 青髭補正
  darkCircle: 1, // G: クマ・影軽減
  blemish: 2,    // B: 肌荒れ・シミ補正
  shine: 3,      // A: テカリ軽減
};

export function createEmptyRetouchMask(
  imgWidth: number,
  imgHeight: number,
  maxDim = 512
): RetouchMaskData {
  const safeW = Math.max(1, imgWidth);
  const safeH = Math.max(1, imgHeight);
  const scale = Math.min(1, maxDim / Math.max(safeW, safeH));
  const width = Math.max(16, Math.round(safeW * scale));
  const height = Math.max(16, Math.round(safeH * scale));
  return {
    width,
    height,
    data: new Uint8Array(width * height * 4),
    version: 0,
  };
}

export function cloneRetouchMask(mask: RetouchMaskData | null): RetouchMaskData | null {
  if (!mask) return null;
  return {
    width: mask.width,
    height: mask.height,
    data: new Uint8Array(mask.data),
    version: mask.version,
  };
}

export function hasRetouchMaskContent(mask: RetouchMaskData | null): boolean {
  if (!mask) return false;
  const d = mask.data;
  for (let i = 0; i < d.length; i++) {
    if (d[i] > 0) return true;
  }
  return false;
}

export function hasRetouchChannelContent(
  mask: RetouchMaskData | null,
  type: Exclude<RetouchBrushType, 'eraser'>
): boolean {
  if (!mask) return false;
  const ch = BRUSH_CHANNEL_INDEX[type];
  const d = mask.data;
  for (let i = ch; i < d.length; i += 4) {
    if (d[i] > 0) return true;
  }
  return false;
}

/**
 * Stamps a soft circular brush along the segment (x0Norm, y0Norm) -> (x1Norm, y1Norm).
 * Coordinates are normalized 0..1 relative to the image.
 * Mutates `mask.data` in-place and increments `mask.version`.
 */
export function stampRetouchStroke(
  mask: RetouchMaskData,
  x0Norm: number,
  y0Norm: number,
  x1Norm: number,
  y1Norm: number,
  settings: RetouchBrushSettings
): void {
  const { width, height, data } = mask;
  const minDim = Math.min(width, height);
  // settings.size (8..140) maps to radius in mask pixels (~1.2% .. 18% of minDim)
  const radiusPx = Math.max(2, (settings.size / 100) * minDim * 0.13);
  const softness = Math.min(1, Math.max(0.05, settings.softness / 100));
  const innerRadius = radiusPx * (1 - softness);
  const strength = Math.min(1, Math.max(0.05, settings.strength / 100));
  // Per-dab flow scaled so smooth strokes build up naturally without harsh banding
  const dabFlow = settings.type === 'eraser' ? strength * 0.55 : strength * 0.34;

  const px0 = x0Norm * width;
  const py0 = y0Norm * height;
  const px1 = x1Norm * width;
  const py1 = y1Norm * height;

  const dist = Math.hypot(px1 - px0, py1 - py0);
  const spacing = Math.max(1, radiusPx * 0.22);
  const steps = Math.max(1, Math.ceil(dist / spacing));

  const isEraser = settings.type === 'eraser';
  const chIndex = settings.type === 'eraser' ? -1 : BRUSH_CHANNEL_INDEX[settings.type];
  const targetMax = Math.round(strength * 255);

  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    const cx = px0 + (px1 - px0) * t;
    const cy = py0 + (py1 - py0) * t;

    const minX = Math.max(0, Math.floor(cx - radiusPx));
    const maxX = Math.min(width - 1, Math.ceil(cx + radiusPx));
    const minY = Math.max(0, Math.floor(cy - radiusPx));
    const maxY = Math.min(height - 1, Math.ceil(cy + radiusPx));

    for (let y = minY; y <= maxY; y++) {
      const dy = y + 0.5 - cy;
      const dy2 = dy * dy;
      const rowOffset = y * width;
      for (let x = minX; x <= maxX; x++) {
        const dx = x + 0.5 - cx;
        const d2 = dx * dx + dy2;
        if (d2 >= radiusPx * radiusPx) continue;

        const d = Math.sqrt(d2);
        let falloff = 1.0;
        if (d > innerRadius) {
          const u = (d - innerRadius) / Math.max(0.0001, radiusPx - innerRadius);
          // Smooth cubic falloff
          falloff = 1.0 - u * u * (3 - 2 * u);
        }

        const alpha = falloff * dabFlow;
        const idx = (rowOffset + x) * 4;

        if (isEraser) {
          const keep = 1.0 - alpha;
          data[idx] = Math.round(data[idx] * keep);
          data[idx + 1] = Math.round(data[idx + 1] * keep);
          data[idx + 2] = Math.round(data[idx + 2] * keep);
          data[idx + 3] = Math.round(data[idx + 3] * keep);
        } else {
          const cur = data[idx + chIndex];
          // Build up smoothly toward targetMax (never over-saturate past user strength in one stroke)
          const next = cur + (targetMax - cur) * alpha;
          if (next > cur) {
            data[idx + chIndex] = Math.min(255, Math.round(next));
          }
        }
      }
    }
  }

  mask.version += 1;
}

export function clearRetouchMask(
  mask: RetouchMaskData,
  type?: Exclude<RetouchBrushType, 'eraser'>
): RetouchMaskData {
  const next = cloneRetouchMask(mask)!;
  if (!type) {
    next.data.fill(0);
  } else {
    const ch = BRUSH_CHANNEL_INDEX[type];
    for (let i = ch; i < next.data.length; i += 4) {
      next.data[i] = 0;
    }
  }
  next.version += 1;
  return next;
}
