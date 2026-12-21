/**
 * WMB Text Slide Generation — DOM-Layout Engine
 *
 * Deterministic pure function:
 *   PresentationFrame + Paragraph text  →  TextSlide[]
 *
 * 1. Words are greedily wrapped into lines against the real DOM width/font used
 *    by the overlay.
 * 2. The generated line list is paginated into slides of maxLines per slide.
 */

export interface PresentationFrame {
  quoteWidth: number;
  quoteHeight: number;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
}

export interface TextSlide {
  text: string;
  lines: string[];
  label: string;
  slideNumber: number;
  totalSlides: number;
  startWord: number;
  endWord: number;
}

export interface TextRenderResult {
  slides: TextSlide[];
  requiresSplitting: boolean;
}

let measureCanvasCtx: CanvasRenderingContext2D | null = null;

function getMeasureContext(frame: PresentationFrame): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!measureCanvasCtx) {
    const canvas = document.createElement('canvas');
    measureCanvasCtx = canvas.getContext('2d');
  }
  if (measureCanvasCtx) {
    measureCanvasCtx.font = `normal ${frame.fontSize}px ${frame.fontFamily}`;
  }
  return measureCanvasCtx;
}

export function renderTextToSlides(
  text: string,
  label: string,
  frame: PresentationFrame,
): TextRenderResult {
  const ctx = getMeasureContext(frame);
  if (!ctx) {
    return estimateSplit(text, label, frame);
  }

  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return singleSlide(text, label);
  }

  const lineHeightPx = frame.fontSize * frame.lineHeight;
  const maxWidth = frame.quoteWidth;

  // Greedy wrap into lines using Canvas measureText (fast, zero DOM reflows).
  const lines: string[] = [];
  const lineWordCounts: number[] = [];
  let cur = '';
  let curWords = 0;
  for (const word of words) {
    const candidate = cur ? `${cur} ${word}` : word;
    if (cur && ctx.measureText(candidate).width > maxWidth) {
      lines.push(cur);
      lineWordCounts.push(curWords);
      cur = word;
      curWords = 1;
    } else {
      cur = candidate;
      curWords++;
    }
  }
  if (cur) {
    lines.push(cur);
    lineWordCounts.push(curWords);
  }

  // Paginate greedily wrapped lines into slides of <= maxLines each.
  const maxLines = Math.max(1, Math.floor(frame.quoteHeight / lineHeightPx));
  const slides: TextSlide[] = [];
  const totalSlides = Math.ceil(lines.length / maxLines);

  let wordCursor = 0;
  for (let i = 0; i < lines.length; i += maxLines) {
    const chunk = lines.slice(i, i + maxLines);
    const chunkWordCount = lineWordCounts
      .slice(i, i + maxLines)
      .reduce((sum, count) => sum + count, 0);
    const startWord = wordCursor;
    const endWord = wordCursor + chunkWordCount;
    wordCursor = endWord;

    slides.push({
      text: chunk.join(' '),
      lines: chunk,
      label,
      slideNumber: slides.length + 1,
      totalSlides,
      startWord,
      endWord,
    });
  }

  return { slides, requiresSplitting: totalSlides > 1 };
}

function singleSlide(text: string, label: string): TextRenderResult {
  const wordCount = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  return {
    slides: [{
      text,
      lines: [text],
      label,
      slideNumber: 1,
      totalSlides: 1,
      startWord: 0,
      endWord: wordCount,
    }],
    requiresSplitting: false,
  };
}

function estimateSplit(
  text: string,
  label: string,
  frame: PresentationFrame,
): TextRenderResult {
  const avgCharWidth = frame.fontSize * 0.5;
  const charsPerLine = Math.max(1, Math.floor(frame.quoteWidth / avgCharWidth));
  const maxLines     = Math.max(1, Math.floor(frame.quoteHeight / (frame.fontSize * frame.lineHeight)));

  const words    = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  const lineWordCounts: number[] = [];
  let   line     = '';
  let   lineWords = 0;

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && candidate.length > charsPerLine) {
      lines.push(line);
      lineWordCounts.push(lineWords);
      line = word;
      lineWords = 1;
    } else {
      line = candidate;
      lineWords++;
    }
  }
  if (line) {
    lines.push(line);
    lineWordCounts.push(lineWords);
  }

  const totalSlides = Math.ceil(lines.length / maxLines);
  if (totalSlides <= 1) return singleSlide(text, label);

  const slides: TextSlide[] = [];
  let wordCursor = 0;
  for (let i = 0; i < totalSlides; i++) {
    const chunk = lines.slice(i * maxLines, (i + 1) * maxLines);
    const chunkWordCount = lineWordCounts
      .slice(i * maxLines, (i + 1) * maxLines)
      .reduce((sum, count) => sum + count, 0);
    const startWord = wordCursor;
    const endWord = wordCursor + chunkWordCount;
    wordCursor = endWord;

    slides.push({
      text: chunk.join(' '),
      lines: chunk,
      label,
      slideNumber: i + 1,
      totalSlides,
      startWord,
      endWord,
    });
  }
  return {
    slides,
    requiresSplitting: totalSlides > 1,
  };
}

/**
 * Given a target slide list and a word index from another target's slide,
 * returns the slide index that contains that word.
 */
export function findMatchingSlideIndex(
  slides: Array<{ startWord?: number; endWord?: number }>,
  wordIndex: number,
): number {
  if (!slides || slides.length === 0) return 0;
  const found = slides.findIndex(
    (s) =>
      typeof s.startWord === 'number' &&
      typeof s.endWord === 'number' &&
      wordIndex >= s.startWord &&
      wordIndex < s.endWord,
  );
  if (found !== -1) return found;
  return Math.max(0, Math.min(slides.length - 1, 0));
}
