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

export function createBoxInBoxSlides(
  paragraph: { text: string; paragraph: number },
  projectorFrame: PresentationFrame,
  lowerThirdFrame: PresentationFrame,
  metadata: { messageNumber: string; title: string; date: string }
): { projectorSlides: Slide[]; slides: Slide[] } {
  const projectorSlides = createSlides(paragraph, projectorFrame, metadata);
  const label = String(paragraph.paragraph);
  const nestedLowerThirdSlides: Slide[] = [];

  for (const pjSlide of projectorSlides) {
    const pjText = pjSlide.lines.join(' ');
    const pjStartWord = pjSlide.startWord ?? 0;
    const ltResult = renderTextToSlides(pjText, label, lowerThirdFrame);

    for (const ltSlide of ltResult.slides) {
      nestedLowerThirdSlides.push({
        slideNumber: 0,
        totalSlides: 0,
        lines: ltSlide.lines,
        quoteLines: ltSlide.lines,
        startWord: pjStartWord + ltSlide.startWord,
        endWord: pjStartWord + ltSlide.endWord,
        metadata: {
          book: metadata.messageNumber,
          paragraph: paragraph.paragraph,
          title: metadata.title,
          date: metadata.date
        }
      });
    }
  }

  const total = nestedLowerThirdSlides.length;
  const slides = nestedLowerThirdSlides.map((s, idx) => ({
    ...s,
    slideNumber: idx + 1,
    totalSlides: total,
  }));

  return { projectorSlides, slides };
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
    paragraphs: sermonData.paragraphs.map(p => {
      const { projectorSlides, slides } = createBoxInBoxSlides(p, projectorFrame, lowerThirdFrame, meta);
      return {
        paragraph: p.paragraph,
        text: p.text,
        slides,
        projectorSlides,
      };
    })
  };
}
