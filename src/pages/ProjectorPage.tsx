import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Slide, TargetResolution } from '../types';
import { PresentationTheme, loadDisplaySettings } from '../parser/presentationTheme';

export const ProjectorPage: React.FC = () => {
  const [activeSlide, setActiveSlide] = useState<Slide | null>(null);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [stageRes, setStageRes] = useState<TargetResolution>(() => loadDisplaySettings().projector);
  const [fontSize, setFontSize] = useState<number>(() => PresentationTheme.quote.fontSize);
  const [metadataFontSize, setMetadataFontSize] = useState<number>(() => PresentationTheme.metadata.fontSize);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1920, h: 1080 }
  );

  // Track viewport size for proportional scaling across 16:9, 16:10, 4:3, 21:9, etc.
  useEffect(() => {
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen toggle failed:', err);
    }
  }, []);

  // BroadcastChannel and localStorage listeners for instant updates
  useEffect(() => {
    const handleCommand = (cmd: { action: string; data: any }) => {
      if (!cmd) return;

      switch (cmd.action) {
        case 'showSlide': {
          const slide: Slide = cmd.data?.projectorSlide ?? cmd.data;
          if (cmd.data?.displaySettings?.projector) {
            setStageRes(cmd.data.displaySettings.projector);
          } else {
            setStageRes(loadDisplaySettings().projector);
          }
          setActiveSlide(slide);
          setIsActive(true);
          break;
        }
        case 'clearDisplay':
          setIsActive(false);
          break;
        case 'themeChange':
        case 'displaySettingsChange':
          setStageRes(loadDisplaySettings().projector);
          setFontSize(Number(localStorage.getItem('quoteFontSize')) || PresentationTheme.quote.fontSize);
          setMetadataFontSize(Number(localStorage.getItem('metadataFontSize')) || PresentationTheme.metadata.fontSize);
          break;
        default:
          break;
      }
    };

    const presentationChannel = new BroadcastChannel('presentation_channel');
    presentationChannel.onmessage = (event) => {
      handleCommand(event.data);
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'presentationCommand' && e.newValue) {
        try {
          handleCommand(JSON.parse(e.newValue));
        } catch (err) {
          console.error('Failed to parse command from localStorage', err);
        }
      } else if (e.key === 'displaySettings') {
        setStageRes(loadDisplaySettings().projector);
      }
    };

    window.addEventListener('storage', handleStorageChange);

    const initialCmd = localStorage.getItem('presentationCommand');
    if (initialCmd) {
      try {
        handleCommand(JSON.parse(initialCmd));
      } catch (e) {}
    }

    return () => {
      presentationChannel.close();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Ensure presentation font is ready
  useEffect(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.load(`${fontSize}px "Noto Serif"`);
    }
  }, [fontSize]);

  const scale = useMemo(() => {
    if (stageRes.width <= 0 || stageRes.height <= 0) return 1;
    return Math.min(viewport.w / stageRes.width, viewport.h / stageRes.height);
  }, [viewport.w, viewport.h, stageRes.width, stageRes.height]);

  const metaDate = activeSlide?.metadata?.date || '';
  const metaTitle = activeSlide?.metadata?.title || '';
  const paraNumber = activeSlide?.metadata?.paragraph || '';
  const isCabBook = /^CAB-(0[0-9]|1[01])$/i.test(metaDate.trim());
  const cleanLine = (l: string) => l.replace(/^["']|["']$/g, '');
  const lines = activeSlide?.lines ?? [];

  return (
    <div
      className={`projector-viewport ${isFullscreen ? 'is-fullscreen' : ''}`}
      onDoubleClick={toggleFullscreen}
      title={isFullscreen ? 'Double-click or press Esc to exit fullscreen' : 'Double-click to enter fullscreen'}
    >
      <div
        className={`projector-stage ${isActive ? 'active' : ''}`}
        style={{
          width: `${stageRes.width}px`,
          height: `${stageRes.height}px`,
          transform: `scale(${scale})`,
        }}
      >
        {/* Top Metadata Header */}
        <div
          className="projector-metadata-bar"
          style={{ fontSize: `${metadataFontSize}px` }}
        >
          {!isCabBook && <div className="projector-meta-left">{metaDate}</div>}
          <div className="projector-meta-center">{metaTitle}</div>
          {!isCabBook && (
            <div className="projector-meta-right">
              {paraNumber ? `¶ ${paraNumber}` : ''}
            </div>
          )}
        </div>

        {/* Centered Full-Screen Quote Area */}
        <div className="projector-quote-container">
          <div
            className="projector-quote-text"
            style={{
              fontSize: `${fontSize}px`,
              lineHeight: PresentationTheme.quote.lineHeight,
            }}
          >
            {lines.map((line, i) => (
              <span key={i} className="projector-quote-line">
                {cleanLine(line)}
              </span>
            ))}
          </div>
        </div>

        <div className="projector-footer" />
      </div>

      {!isFullscreen && (
        <div className="projector-fs-hint">
          Double-click anywhere for fullscreen • Esc to exit
        </div>
      )}
    </div>
  );
};
