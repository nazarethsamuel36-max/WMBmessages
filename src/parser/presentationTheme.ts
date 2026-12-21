import type { AspectRatioPreset, DualDisplaySettings, TargetResolution } from '../types';
import type { PresentationFrame } from './textRenderer';

/**
 * PresentationTheme - Single source of truth for presentation layout configuration
 * 
 * This configuration drives both the parser (slide generation) and the React renderer (CSS).
 * Changing typography, spacing, or dimensions should only require updating this file.
 */

export const LOCKED_BASE_RESOLUTION = {
  width: 1920,
  height: 1080,
} as const;

export const ASPECT_RATIO_PRESETS: Record<
  Exclude<AspectRatioPreset, 'custom'>,
  { label: string; width: number; height: number }
> = {
  '16:9': { label: '16:9 (1920×1080)', width: 1920, height: 1080 },
  '16:10': { label: '16:10 (1920×1200)', width: 1920, height: 1200 },
  '4:3': { label: '4:3 (1920×1440)', width: 1920, height: 1440 },
  '21:9': { label: '21:9 (2560×1080)', width: 2560, height: 1080 },
};

export const DEFAULT_DISPLAY_SETTINGS: DualDisplaySettings = {
  lowerThird: { width: 1920, height: 1080, aspectRatio: '16:9' },
  projector: { width: 1920, height: 1080, aspectRatio: '16:9' },
};

/**
 * Enforces the locked 1920×1080 minimum base resolution so neither screen
 * can ever shrink below the base presentation capacity.
 */
export function clampResolution(res: Partial<TargetResolution> | undefined): TargetResolution {
  const width = Math.max(LOCKED_BASE_RESOLUTION.width, Math.round(Number(res?.width) || LOCKED_BASE_RESOLUTION.width));
  const height = Math.max(LOCKED_BASE_RESOLUTION.height, Math.round(Number(res?.height) || LOCKED_BASE_RESOLUTION.height));
  const aspectRatio: AspectRatioPreset = res?.aspectRatio || '16:9';
  return { width, height, aspectRatio };
}

export function loadDisplaySettings(): DualDisplaySettings {
  if (typeof window === 'undefined') return DEFAULT_DISPLAY_SETTINGS;
  try {
    const raw = localStorage.getItem('displaySettings');
    if (!raw) return DEFAULT_DISPLAY_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      lowerThird: clampResolution(parsed?.lowerThird),
      projector: clampResolution(parsed?.projector),
    };
  } catch {
    return DEFAULT_DISPLAY_SETTINGS;
  }
}

export function saveDisplaySettings(settings: DualDisplaySettings): DualDisplaySettings {
  const clamped: DualDisplaySettings = {
    lowerThird: clampResolution(settings.lowerThird),
    projector: clampResolution(settings.projector),
  };
  if (typeof window !== 'undefined') {
    localStorage.setItem('displaySettings', JSON.stringify(clamped));
  }
  return clamped;
}

export interface PresentationTheme {
  canvas: {
    width: number;
    height: number;
  };
  overlay: {
    heightRatio: number; // Ratio of canvas height (0.30 = 30%)
  };
  metadata: {
    fontSize: number;
    lineHeight: number;
    padding: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    borderBottomWidth: number;
  };
  gap: number;
  quote: {
    fontSize: number;
    lineHeight: number;
    padding: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
  };
  fontFamily: {
    metadata: string;
    quote: string;
  };
}

// Default theme values matching Bible presentation spec exactly
const defaultTheme: PresentationTheme = {
  canvas: {
    width: 1920,
    height: 1080
  },
  overlay: {
    heightRatio: 0.30 // 30% of canvas height (324px)
  },
  metadata: {
    fontSize: 52,
    lineHeight: 1.0,
    padding: {
      top: 0,
      right: 45,
      bottom: 0,
      left: 45
    },
    borderBottomWidth: 0
  },
  gap: 0,
  quote: {
    fontSize: 50,
    lineHeight: 1.3,
    padding: {
      top: 0,
      right: 60,
      bottom: 0,
      left: 60
    }
  },
  fontFamily: {
    metadata: "'Noto Sans', sans-serif",
    quote: "'Noto Serif', serif"
  }
};

// Load user preferences from localStorage if available
function loadUserPreferences(): Partial<PresentationTheme> {
  if (typeof window === 'undefined') return {};
  
  try {
    const savedQuoteFontSize = localStorage.getItem('quoteFontSize');
    const savedMetadataFontSize = localStorage.getItem('metadataFontSize');
    
    const preferences: Partial<PresentationTheme> = {};
    
    if (savedQuoteFontSize) {
      preferences.quote = { ...defaultTheme.quote, fontSize: parseInt(savedQuoteFontSize, 10) };
    }
    
    if (savedMetadataFontSize) {
      preferences.metadata = { ...defaultTheme.metadata, fontSize: parseInt(savedMetadataFontSize, 10) };
    }
    
    return preferences;
  } catch (e) {
    console.error('Failed to load user preferences:', e);
    return {};
  }
}

// Merge defaults with user preferences
export const PresentationTheme: PresentationTheme = {
  ...defaultTheme,
  ...loadUserPreferences(),
  quote: {
    ...defaultTheme.quote,
    ...(loadUserPreferences().quote || {})
  },
  metadata: {
    ...defaultTheme.metadata,
    ...(loadUserPreferences().metadata || {})
  }
};

// Save user preference
export function saveQuoteFontSize(size: number): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('quoteFontSize', size.toString());
    PresentationTheme.quote.fontSize = size;
  }
}

export function saveMetadataFontSize(size: number): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('metadataFontSize', size.toString());
    PresentationTheme.metadata.fontSize = size;
  }
}

export const PROJECTOR_QUOTE_MIN = 50;
export const PROJECTOR_QUOTE_MAX = 100;
export const PROJECTOR_METADATA_MIN = 52;
export const PROJECTOR_METADATA_MAX = 102;

export type ProjectorFontPresetKey = 'normal' | 'bigger' | 'biggest';

export const PROJECTOR_FONT_PRESETS: Record<
  ProjectorFontPresetKey,
  { label: string; quote: number; metadata: number }
> = {
  normal: { label: 'Normal', quote: 50, metadata: 52 },
  bigger: { label: 'Bigger', quote: 70, metadata: 72 },
  biggest: { label: 'Biggest', quote: 100, metadata: 102 },
};

export function clampProjectorQuoteFontSize(size: number): number {
  return Math.min(PROJECTOR_QUOTE_MAX, Math.max(PROJECTOR_QUOTE_MIN, Math.round(size || PROJECTOR_QUOTE_MIN)));
}

export function clampProjectorMetadataFontSize(size: number): number {
  return Math.min(PROJECTOR_METADATA_MAX, Math.max(PROJECTOR_METADATA_MIN, Math.round(size || PROJECTOR_METADATA_MIN)));
}

export function loadProjectorQuoteFontSize(): number {
  if (typeof window === 'undefined') return PROJECTOR_QUOTE_MIN;
  const raw = localStorage.getItem('projectorQuoteFontSize');
  return raw ? clampProjectorQuoteFontSize(parseInt(raw, 10)) : PROJECTOR_QUOTE_MIN;
}

export function loadProjectorMetadataFontSize(): number {
  if (typeof window === 'undefined') return PROJECTOR_METADATA_MIN;
  const raw = localStorage.getItem('projectorMetadataFontSize');
  return raw ? clampProjectorMetadataFontSize(parseInt(raw, 10)) : PROJECTOR_METADATA_MIN;
}

export function saveProjectorQuoteFontSize(size: number): number {
  const clamped = clampProjectorQuoteFontSize(size);
  if (typeof window !== 'undefined') {
    localStorage.setItem('projectorQuoteFontSize', clamped.toString());
  }
  return clamped;
}

export function saveProjectorMetadataFontSize(size: number): number {
  const clamped = clampProjectorMetadataFontSize(size);
  if (typeof window !== 'undefined') {
    localStorage.setItem('projectorMetadataFontSize', clamped.toString());
  }
  return clamped;
}

/**
 * Derived layout calculations based on theme
 * These are computed at runtime to ensure consistency
 */
export function calculateLayoutDimensions(theme: PresentationTheme) {
  const overlayHeight = theme.canvas.height * theme.overlay.heightRatio;
  
  const metadataLineHeight = theme.metadata.fontSize * theme.metadata.lineHeight;
  const metadataHeight = metadataLineHeight + theme.metadata.padding.top + theme.metadata.padding.bottom;
  
  const quoteLineHeight = theme.quote.fontSize * theme.quote.lineHeight;
  
  const quoteBoxHeight = overlayHeight - metadataHeight - theme.gap - theme.quote.padding.top - theme.quote.padding.bottom;
  const quoteBoxWidth = theme.canvas.width - theme.quote.padding.left - theme.quote.padding.right;
  
  // Calculate how many lines can fit based on available height
  const maxVisibleLines = Math.floor(quoteBoxHeight / quoteLineHeight);
  
  return {
    overlayHeight,
    metadataHeight,
    metadataLineHeight,
    quoteLineHeight,
    quoteBoxHeight,
    quoteBoxWidth,
    maxVisibleLines
  };
}

/**
 * Generate CSS custom properties from theme for React renderer
 */
export function themeToCSSVariables(theme: PresentationTheme): Record<string, string> {
  const dimensions = calculateLayoutDimensions(theme);
  
  return {
    '--canvas-width': `${theme.canvas.width}px`,
    '--canvas-height': `${theme.canvas.height}px`,
    '--overlay-height': `${dimensions.overlayHeight}px`,
    '--metadata-font-size': `${theme.metadata.fontSize}px`,
    '--metadata-line-height': theme.metadata.lineHeight.toString(),
    '--metadata-padding-top': `${theme.metadata.padding.top}px`,
    '--metadata-padding-right': `${theme.metadata.padding.right}px`,
    '--metadata-padding-bottom': `${theme.metadata.padding.bottom}px`,
    '--metadata-padding-left': `${theme.metadata.padding.left}px`,
    '--metadata-height': `${dimensions.metadataHeight}px`,
    '--quote-font-size': `${theme.quote.fontSize}px`,
    '--quote-line-height': theme.quote.lineHeight.toString(),
    '--quote-padding-top': `${theme.quote.padding.top}px`,
    '--quote-padding-right': `${theme.quote.padding.right}px`,
    '--quote-padding-bottom': `${theme.quote.padding.bottom}px`,
    '--quote-padding-left': `${theme.quote.padding.left}px`,
    '--quote-line-height-px': `${dimensions.quoteLineHeight}px`,
    '--quote-box-height': `${dimensions.quoteBoxHeight}px`,
    '--quote-box-width': `${dimensions.quoteBoxWidth}px`,
    '--gap': `${theme.gap}px`,
    '--metadata-font-family': theme.fontFamily.metadata,
    '--quote-font-family': theme.fontFamily.quote
  };
}

/**
 * Builds the text measurement frame for the Lower Thirds screen (/presentation).
 * At the locked 1920×1080 base, matches the 1720×270 quote box.
 */
export function buildLowerThirdFrame(res?: TargetResolution): PresentationFrame {
  const clamped = clampResolution(res ?? loadDisplaySettings().lowerThird);
  const horizontalMargin = 200; // 1920 - 200 = 1720 at base
  const quoteHeight = Math.round(clamped.height * 0.25); // 270 at 1080p
  return {
    quoteWidth: Math.max(1720, clamped.width - horizontalMargin),
    quoteHeight: Math.max(270, quoteHeight),
    fontFamily: PresentationTheme.fontFamily.quote,
    fontSize: PresentationTheme.quote.fontSize,
    lineHeight: PresentationTheme.quote.lineHeight,
  };
}

/**
 * Builds the text measurement frame for the Fullscreen Projector screen (/projector).
 * Uses the full virtual stage minus safe outer padding and top/bottom metadata margins.
 */
export function buildProjectorFrame(res?: TargetResolution): PresentationFrame {
  const clamped = clampResolution(res ?? loadDisplaySettings().projector);
  const horizontalPadding = 240; // 120px left + 120px right
  const metadataFontSize = loadProjectorMetadataFontSize();
  const quoteFontSize = loadProjectorQuoteFontSize();
  // Stage top/bottom padding (104) + metadata bar (fontSize*1.1 + 26) + quote container padding (48) + footer (36)
  const metadataBarHeight = Math.ceil(metadataFontSize * 1.1) + 26;
  const verticalChrome = 104 + metadataBarHeight + 48 + 36;
  return {
    quoteWidth: Math.max(1680, clamped.width - horizontalPadding),
    quoteHeight: Math.max(130, clamped.height - verticalChrome),
    fontFamily: PresentationTheme.fontFamily.quote,
    fontSize: quoteFontSize,
    lineHeight: PresentationTheme.quote.lineHeight,
  };
}
