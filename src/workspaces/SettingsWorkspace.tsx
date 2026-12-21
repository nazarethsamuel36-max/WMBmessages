import React, { useState } from 'react';
import {
  PresentationTheme,
  saveQuoteFontSize,
  saveMetadataFontSize,
  PROJECTOR_FONT_PRESETS,
  ProjectorFontPresetKey,
  loadProjectorQuoteFontSize,
  loadProjectorMetadataFontSize,
  saveProjectorQuoteFontSize,
  saveProjectorMetadataFontSize,
  ASPECT_RATIO_PRESETS,
  LOCKED_BASE_RESOLUTION,
  clampResolution,
  loadDisplaySettings,
  saveDisplaySettings,
} from '../parser/presentationTheme';
import type { AspectRatioPreset, DualDisplaySettings, TargetResolution } from '../types';
import { useApp } from '../context/AppContext';

export const SettingsWorkspace: React.FC = () => {
  const { regenerateSlides, regenerateProjectorSlides } = useApp();
  const [quoteFontSize, setQuoteFontSize] = useState<number>(PresentationTheme.quote.fontSize);
  const [metadataFontSize, setMetadataFontSize] = useState<number>(PresentationTheme.metadata.fontSize);
  const [projectorQuoteFontSize, setProjectorQuoteFontSize] = useState<number>(() => loadProjectorQuoteFontSize());
  const [projectorMetadataFontSize, setProjectorMetadataFontSize] = useState<number>(() => loadProjectorMetadataFontSize());
  const [displaySettings, setDisplaySettings] = useState<DualDisplaySettings>(() => loadDisplaySettings());

  const updateDisplayTarget = async (
    target: 'lowerThird' | 'projector',
    next: Partial<TargetResolution>,
  ) => {
    const merged = clampResolution({
      ...displaySettings[target],
      ...next,
    });
    const updated = saveDisplaySettings({
      ...displaySettings,
      [target]: merged,
    });
    setDisplaySettings(updated);
    const presentationChannel = new BroadcastChannel('presentation_channel');
    presentationChannel.postMessage({ action: 'displaySettingsChange', data: updated });
    presentationChannel.close();
    await regenerateSlides();
  };

  const handleQuoteFontSizeChange = async (value: number) => {
    if (value >= 12 && value <= 120) {
      console.log('[Settings] User changed quote font size to:', value);
      setQuoteFontSize(value);
      // Save to localStorage and update theme
      saveQuoteFontSize(value);
      console.log('[Settings] Saved to localStorage, PresentationTheme.quote.fontSize now:', PresentationTheme.quote.fontSize);
      // Trigger re-render of presentation by updating CSS variables
      updateCSSVariables();
      // Notify presentation page to update CSS variables via BroadcastChannel
      const presentationChannel = new BroadcastChannel('presentation_channel');
      presentationChannel.postMessage({ action: 'themeChange' });
      console.log('[Settings] Dispatched themeChange via BroadcastChannel');
      presentationChannel.close();
      // Regenerate slides with new font size
      console.log('[Settings] Calling regenerateSlides...');
      await regenerateSlides();
      console.log('[Settings] regenerateSlides completed');
    }
  };

  const handleMetadataFontSizeChange = async (value: number) => {
    if (value >= 12 && value <= 72) {
      console.log('[Settings] User changed metadata font size to:', value);
      setMetadataFontSize(value);
      saveMetadataFontSize(value);
      console.log('[Settings] Saved to localStorage, PresentationTheme.metadata.fontSize now:', PresentationTheme.metadata.fontSize);
      updateCSSVariables();
      // Notify presentation page to update CSS variables via BroadcastChannel
      const presentationChannel = new BroadcastChannel('presentation_channel');
      presentationChannel.postMessage({ action: 'themeChange' });
      console.log('[Settings] Dispatched themeChange via BroadcastChannel');
      presentationChannel.close();
      console.log('[Settings] Calling regenerateSlides...');
      await regenerateSlides();
      console.log('[Settings] regenerateSlides completed');
    }
  };

  const handleProjectorPresetChange = async (presetKey: ProjectorFontPresetKey) => {
    const preset = PROJECTOR_FONT_PRESETS[presetKey];
    const savedQuote = saveProjectorQuoteFontSize(preset.quote);
    const savedMeta = saveProjectorMetadataFontSize(preset.metadata);
    setProjectorQuoteFontSize(savedQuote);
    setProjectorMetadataFontSize(savedMeta);
    const presentationChannel = new BroadcastChannel('presentation_channel');
    presentationChannel.postMessage({ action: 'projectorThemeChange' });
    presentationChannel.close();
    await regenerateProjectorSlides();
  };

  const updateCSSVariables = () => {
    const root = document.documentElement;
    root.style.setProperty('--quote-font-size', `${PresentationTheme.quote.fontSize}px`);
    root.style.setProperty('--metadata-font-size', `${PresentationTheme.metadata.fontSize}px`);
    
    // Recalculate derived dimensions
    const overlayHeight = PresentationTheme.canvas.height * PresentationTheme.overlay.heightRatio;
    const metadataLineHeight = PresentationTheme.metadata.fontSize * PresentationTheme.metadata.lineHeight;
    const metadataHeight = metadataLineHeight + PresentationTheme.metadata.padding.top + PresentationTheme.metadata.padding.bottom;
    const quoteLineHeight = PresentationTheme.quote.fontSize * PresentationTheme.quote.lineHeight;
    const quoteBoxHeight = overlayHeight - metadataHeight - PresentationTheme.gap - PresentationTheme.quote.padding.top - PresentationTheme.quote.padding.bottom;
    
    root.style.setProperty('--metadata-height', `${metadataHeight}px`);
    root.style.setProperty('--quote-line-height-px', `${quoteLineHeight}px`);
    root.style.setProperty('--quote-box-height', `${quoteBoxHeight}px`);
  };

  return (
    <div className="settings-workspace">
      <div style={{ fontSize: '2rem', marginBottom: '8px', opacity: 0.3 }}>⚙</div>
      <h3>Settings</h3>
      
      <div className="settings-section" style={{ marginTop: '24px' }}>
        <h4 style={{ marginBottom: '12px', fontSize: '1.1rem', fontWeight: '600' }}>Projector Font Size</h4>
        <div className="setting-item" style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>
            Current: {projectorQuoteFontSize}px text / {projectorMetadataFontSize}px metadata
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {(Object.keys(PROJECTOR_FONT_PRESETS) as ProjectorFontPresetKey[]).map((key) => {
              const preset = PROJECTOR_FONT_PRESETS[key];
              const isSelected =
                projectorQuoteFontSize === preset.quote &&
                projectorMetadataFontSize === preset.metadata;
              return (
                <button
                  key={key}
                  onClick={() => handleProjectorPresetChange(key)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    border: isSelected ? '1px solid #22c55e' : '1px solid #ddd',
                    background: isSelected ? 'rgba(34, 197, 94, 0.14)' : '#f5f5f5',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {preset.label} ({preset.quote}px / {preset.metadata}px)
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="settings-section" style={{ marginTop: '24px' }}>
        <h4 style={{ marginBottom: '12px', fontSize: '1.1rem', fontWeight: '600' }}>Presentation Typography</h4>
        
        {/* Quote Font Size Control */}
        <div className="setting-item" style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>
            Quote Font Size
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => handleQuoteFontSizeChange(quoteFontSize - 2)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                background: '#f5f5f5',
                cursor: 'pointer',
                fontSize: '1.2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              −
            </button>
            <input
              type="number"
              value={quoteFontSize}
              onChange={(e) => handleQuoteFontSizeChange(parseInt(e.target.value) || 36)}
              min="12"
              max="120"
              style={{
                width: '80px',
                height: '36px',
                textAlign: 'center',
                borderRadius: '6px',
                border: '1px solid #ddd',
                fontSize: '1rem',
                padding: '0 8px'
              }}
            />
            <button
              onClick={() => handleQuoteFontSizeChange(quoteFontSize + 2)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                background: '#f5f5f5',
                cursor: 'pointer',
                fontSize: '1.2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              +
            </button>
            <span style={{ marginLeft: '8px', fontSize: '0.9rem', color: '#666' }}>px</span>
          </div>
        </div>

        {/* Metadata Font Size Control */}
        <div className="setting-item">
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>
            Metadata Font Size
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => handleMetadataFontSizeChange(metadataFontSize - 2)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                background: '#f5f5f5',
                cursor: 'pointer',
                fontSize: '1.2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              −
            </button>
            <input
              type="number"
              value={metadataFontSize}
              onChange={(e) => handleMetadataFontSizeChange(parseInt(e.target.value) || 24)}
              min="12"
              max="72"
              style={{
                width: '80px',
                height: '36px',
                textAlign: 'center',
                borderRadius: '6px',
                border: '1px solid #ddd',
                fontSize: '1rem',
                padding: '0 8px'
              }}
            />
            <button
              onClick={() => handleMetadataFontSizeChange(metadataFontSize + 2)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                border: '1px solid #ddd',
                background: '#f5f5f5',
                cursor: 'pointer',
                fontSize: '1.2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              +
            </button>
            <span style={{ marginLeft: '8px', fontSize: '0.9rem', color: '#666' }}>px</span>
          </div>
        </div>
      </div>

      <div className="settings-section" style={{ marginTop: '28px' }}>
        <h4 style={{ marginBottom: '6px', fontSize: '1.1rem', fontWeight: '600' }}>
          Display Resolution &amp; Aspect Ratio
        </h4>
        <p style={{ fontSize: '0.82rem', color: '#888', marginBottom: '16px' }}>
          Locked minimum base: {LOCKED_BASE_RESOLUTION.width}×{LOCKED_BASE_RESOLUTION.height}px for both screens.
        </p>

        {/* Lower Thirds (/presentation) */}
        <div className="setting-item" style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666', fontWeight: 600 }}>
            Lower Thirds (/lowerthirds)
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <input
              type="number"
              min={LOCKED_BASE_RESOLUTION.width}
              step={10}
              value={displaySettings.lowerThird.width}
              onChange={(e) =>
                updateDisplayTarget('lowerThird', {
                  width: parseInt(e.target.value, 10) || LOCKED_BASE_RESOLUTION.width,
                  aspectRatio: 'custom',
                })
              }
              style={{ width: '90px', height: '34px', textAlign: 'center', borderRadius: '6px', border: '1px solid #ddd', padding: '0 8px' }}
            />
            <span>×</span>
            <input
              type="number"
              min={LOCKED_BASE_RESOLUTION.height}
              step={10}
              value={displaySettings.lowerThird.height}
              onChange={(e) =>
                updateDisplayTarget('lowerThird', {
                  height: parseInt(e.target.value, 10) || LOCKED_BASE_RESOLUTION.height,
                  aspectRatio: 'custom',
                })
              }
              style={{ width: '90px', height: '34px', textAlign: 'center', borderRadius: '6px', border: '1px solid #ddd', padding: '0 8px' }}
            />
            <button
              onClick={() => updateDisplayTarget('lowerThird', { width: 1920, height: 1080, aspectRatio: '16:9' })}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #ddd', background: '#f5f5f5', cursor: 'pointer', fontSize: '0.82rem' }}
            >
              Reset 1920×1080
            </button>
          </div>
        </div>

        {/* Fullscreen Projector (/projector) */}
        <div className="setting-item" style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: '#666', fontWeight: 600 }}>
            Fullscreen Projector (/projector)
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            {(Object.keys(ASPECT_RATIO_PRESETS) as Array<Exclude<AspectRatioPreset, 'custom'>>).map((key) => {
              const preset = ASPECT_RATIO_PRESETS[key];
              const isSelected = displaySettings.projector.aspectRatio === key;
              return (
                <button
                  key={key}
                  onClick={() =>
                    updateDisplayTarget('projector', {
                      width: preset.width,
                      height: preset.height,
                      aspectRatio: key,
                    })
                  }
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: isSelected ? '1px solid #22c55e' : '1px solid #ddd',
                    background: isSelected ? 'rgba(34, 197, 94, 0.14)' : '#f5f5f5',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <input
              type="number"
              min={LOCKED_BASE_RESOLUTION.width}
              step={10}
              value={displaySettings.projector.width}
              onChange={(e) =>
                updateDisplayTarget('projector', {
                  width: parseInt(e.target.value, 10) || LOCKED_BASE_RESOLUTION.width,
                  aspectRatio: 'custom',
                })
              }
              style={{ width: '90px', height: '34px', textAlign: 'center', borderRadius: '6px', border: '1px solid #ddd', padding: '0 8px' }}
            />
            <span>×</span>
            <input
              type="number"
              min={LOCKED_BASE_RESOLUTION.height}
              step={10}
              value={displaySettings.projector.height}
              onChange={(e) =>
                updateDisplayTarget('projector', {
                  height: parseInt(e.target.value, 10) || LOCKED_BASE_RESOLUTION.height,
                  aspectRatio: 'custom',
                })
              }
              style={{ width: '90px', height: '34px', textAlign: 'center', borderRadius: '6px', border: '1px solid #ddd', padding: '0 8px' }}
            />
          </div>
        </div>
      </div>

      <div style={{ marginTop: '24px', padding: '12px', background: '#f9f9f9', borderRadius: '6px', fontSize: '0.85rem', color: '#666' }}>
        <strong>Note:</strong> Font size and resolution changes are applied immediately. Slides regenerate automatically for both Lower Thirds and Projector.
      </div>
    </div>
  );
};
