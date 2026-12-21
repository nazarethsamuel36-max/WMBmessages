import { renderTextToSlides, type PresentationFrame } from './textRenderer';
import { buildLowerThirdFrame, buildProjectorFrame, loadDisplaySettings } from './presentationTheme';
import { Paragraph, SermonData, Slide } from '../types';

export const BIBLE_FRAME_SPEC = {
  quoteWidth: 1720,
  quoteHeight: 270,
  fontFamily: "'Noto Serif', serif",
  fontSize: 50,
  lineHeight: 1.3
};

export function createSlides(
  paragraph: { text: string; paragraph: number },
  frame: PresentationFrame | null,
  metadata: { messageNumber: string; title: string; date: string }
): Slide[] {
  const label = String(paragraph.paragraph);
  const activeFrame = frame ?? buildLowerThirdFrame();
  const result = renderTextToSlides(paragraph.text, label, activeFrame);

  return result.slides.map((slide) => ({
    slideNumber: slide.slideNumber,
    totalSlides: slide.totalSlides,
    lines: slide.lines,
    quoteLines: slide.lines,
    startWord: slide.startWord,
    endWord: slide.endWord,
    metadata: {
      book: metadata.messageNumber,
      paragraph: paragraph.paragraph,
      title: metadata.title,
      date: metadata.date
    }
  }));
}

export function getControllerSlides(para: Paragraph | undefined): Slide[] {
  if (!para) return [];
  const lt = para.slides ?? [];
  const pj = para.projectorSlides ?? [];
  return pj.length > lt.length ? pj : lt;
}

export function parseSermonToSlides(sermonData: { messageNumber: string; title: string; date: string; paragraphs: Paragraph[] }): SermonData {
  const meta = { messageNumber: sermonData.date, title: sermonData.title, date: sermonData.date };
  const settings = loadDisplaySettings();
  const lowerThirdFrame = buildLowerThirdFrame(settings.lowerThird);
  const projectorFrame = buildProjectorFrame(settings.projector);

  return {
    metadata: meta,
    paragraphs: sermonData.paragraphs.map(p => ({
      paragraph: p.paragraph,
      text: p.text,
      slides: createSlides(p, lowerThirdFrame, meta),
      projectorSlides: createSlides(p, projectorFrame, meta),
    }))
  };
}
