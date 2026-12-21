import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { findBestSearchMatch, findMatchSlideIndex } from '../utils/textNormalizer';
import { findMatchingSlideIndex } from '../parser/textRenderer';
import { getControllerSlides } from '../parser/sermonParser';

export const ReaderWorkspace: React.FC = () => {
  const { state, selectReading, toggleLive } = useApp();
  const { activeWorkspace, paragraphs, reading, readingNavigationId, live, isLive, currentMessageIndex, readerHighlightQuery, readerHighlightParagraphNo } = state;

  // Split text into [plain, match, plain, ...] segments for <mark> highlighting
  const renderHighlighted = (text: string): React.ReactNode => {
    if (!text || !readerHighlightQuery) return text;
    const match = findBestSearchMatch(text, readerHighlightQuery);
    if (!match) return text;
    const parts = text.split(match.regex);
    return parts.map((part, i) =>
      i % 2 === 1 ? <mark key={i}>{part}</mark> : part
    );
  };

  const contentRef = useRef<HTMLDivElement>(null);

  // Flatten paragraphs and slides into a single array of slide-cards
  const displayItems = React.useMemo(() => {
    const items: Array<{
      pi: number;
      si: number;
      paragraphNum: number;
      text: string;
      slideNumber: number;
      totalSlides: number;
      pjSlideNumber: number;
      pjTotalSlides: number;
    }> = [];

    paragraphs.forEach((para, pi) => {
      const pjSlides = para.projectorSlides;
      const pjTotal = pjSlides?.length || 1;
      const controllerSlides = getControllerSlides(para);

      if (controllerSlides.length > 0) {
        controllerSlides.forEach((slide, si) => {
          const pjIdx = pjSlides && pjSlides.length > 0
            ? findMatchingSlideIndex(pjSlides, slide.startWord ?? 0)
            : 0;
          items.push({
            pi,
            si,
            paragraphNum: para.paragraph,
            text: slide.lines.join('\n'),
            slideNumber: si + 1,
            totalSlides: controllerSlides.length,
            pjSlideNumber: pjIdx + 1,
            pjTotalSlides: pjTotal,
          });
        });
      } else {
        items.push({
          pi,
          si: 0,
          paragraphNum: para.paragraph,
          text: para.text,
          slideNumber: 1,
          totalSlides: 1,
          pjSlideNumber: 1,
          pjTotalSlides: pjTotal,
        });
      }
    });

    return items;
  }, [paragraphs]);

  const projectorGroups = React.useMemo(() => {
    const groups: Array<{
      key: string;
      pi: number;
      paragraphNum: number;
      pjSlideNumber: number;
      pjTotalSlides: number;
      items: Array<(typeof displayItems)[number] & { globalIdx: number }>;
    }> = [];

    displayItems.forEach((item, globalIdx) => {
      const key = `${item.pi}-${item.pjSlideNumber}`;
      const last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.items.push({ ...item, globalIdx });
      } else {
        groups.push({
          key,
          pi: item.pi,
          paragraphNum: item.paragraphNum,
          pjSlideNumber: item.pjSlideNumber,
          pjTotalSlides: item.pjTotalSlides,
          items: [{ ...item, globalIdx }],
        });
      }
    });

    return groups;
  }, [displayItems]);

  const livePjSlideNumber = React.useMemo(() => {
    if (!isLive || live.messageIndex !== currentMessageIndex || live.paragraphIndex < 0) return -1;
    const livePara = paragraphs[live.paragraphIndex];
    const liveSlide = getControllerSlides(livePara)[live.slideIndex];
    const pjSlides = livePara?.projectorSlides;
    if (!livePara || !liveSlide || !pjSlides || pjSlides.length === 0) return 1;
    return findMatchingSlideIndex(pjSlides, liveSlide.startWord ?? 0) + 1;
  }, [isLive, live, currentMessageIndex, paragraphs]);

  const highlightParagraphIndex = readerHighlightParagraphNo === null
    ? -1
    : paragraphs.findIndex(paragraph => paragraph.paragraph === readerHighlightParagraphNo);
  const highlightSlideIndex = highlightParagraphIndex >= 0
    ? findMatchSlideIndex(getControllerSlides(paragraphs[highlightParagraphIndex]), readerHighlightQuery)
    : -1;

  // Scroll reading pointer card into view
  useEffect(() => {
    if (activeWorkspace !== 'reader') return;

    if (reading.paragraphIndex < 0) return;

    const idx = displayItems.findIndex(
      item => item.pi === reading.paragraphIndex && item.si === reading.slideIndex
    );
    if (idx < 0) return;

    const frame = window.requestAnimationFrame(() => {
      const container = contentRef.current;
      const el = document.getElementById(`slide-card-${idx}`);
      if (!container || !el) return;

      const containerTop = container.getBoundingClientRect().top;
      const targetTop = el.getBoundingClientRect().top - containerTop + container.scrollTop;
      container.scrollTo({ top: targetTop, behavior: 'smooth' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeWorkspace, reading.paragraphIndex, reading.slideIndex, readingNavigationId, displayItems]);

  // Jump event listener for In-Reader search
  useEffect(() => {
    const handleJump = (e: Event) => {
      const customEvent = e as CustomEvent;
      const idx = customEvent.detail?.paragraphIndex;
      if (idx !== undefined && idx >= 0) {
        selectReading(idx, 0);
      }
    };
    window.addEventListener('readerJumpTo', handleJump);
    return () => window.removeEventListener('readerJumpTo', handleJump);
  }, [selectReading]);

  return (
    <div className="reader-workspace">
      {/* Reader Main Content - full width */}
      <div className="reader-content" ref={contentRef} style={{ width: '100%' }}>
        {paragraphs.length === 0 ? (
          <div className="reader-empty">
            <div className="reader-empty-icon">📖</div>
            <p>Select a message from the Search tab to start reading</p>
          </div>
        ) : (
          projectorGroups.map((group) => {
            const isGroupPjLive =
              isLive &&
              group.pi === live.paragraphIndex &&
              live.messageIndex === currentMessageIndex &&
              group.pjSlideNumber === livePjSlideNumber;

            return (
              <div
                key={group.key}
                className={`pj-group-box ${isGroupPjLive ? 'is-pj-live' : ''}`}
              >
                <div className="pj-group-slides">
                  {group.items.map((item) => {
                    const isReadingSlide = item.pi === reading.paragraphIndex && item.si === reading.slideIndex;
                    const isLiveSlide = isLive && item.pi === live.paragraphIndex && item.si === live.slideIndex && live.messageIndex === currentMessageIndex;

                    const label = item.totalSlides > 1
                      ? `¶ ${item.paragraphNum} (${item.slideNumber}/${item.totalSlides})`
                      : `¶ ${item.paragraphNum}`;

                    return (
                      <div
                        key={item.globalIdx}
                        id={`slide-card-${item.globalIdx}`}
                        className={`para-card ${isReadingSlide ? 'is-reading' : ''} ${isLiveSlide ? 'is-live' : ''}`}
                        onClick={() => { console.log('CARD CLICKED pi=' + item.pi + ' si=' + item.si); toggleLive(item.pi, item.si); }}
                      >
                        <div className="para-text para-text-inline" style={{ color: isLiveSlide ? 'var(--green)' : undefined }}>
                          <span className="para-inline-anchor">
                            <span
                              className="para-state-dot"
                              style={{
                                backgroundColor: isLiveSlide ? 'var(--green)' : undefined,
                                boxShadow: isLiveSlide ? '0 0 5px var(--green)' : undefined,
                              }}
                            />
                            <span className="para-num" style={{ color: isLiveSlide ? 'var(--green)' : undefined }}>
                              {label}
                            </span>
                          </span>
                          {item.pi === highlightParagraphIndex && item.si === highlightSlideIndex
                            ? renderHighlighted(item.text)
                            : item.text}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
export default ReaderWorkspace;
