import React from 'react';
import {
  LOWER_THIRD_QUOTE_DEFAULT,
  LOWER_THIRD_METADATA_DEFAULT,
  PROJECTOR_QUOTE_DEFAULT,
  PROJECTOR_METADATA_DEFAULT,
  LOCKED_BASE_RESOLUTION,
} from '../parser/presentationTheme';

export const SettingsWorkspace: React.FC = () => {
  return (
    <div className="settings-workspace">
      <div style={{ fontSize: '2rem', marginBottom: '8px', opacity: 0.3 }}>⚙</div>
      <h3>Settings</h3>

      <div className="settings-section" style={{ marginTop: '24px' }}>
        <h4 style={{ marginBottom: '12px', fontSize: '1.1rem', fontWeight: '600' }}>
          Active Display Layout
        </h4>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            maxWidth: '420px',
          }}
        >
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              background: 'rgba(255, 255, 255, 0.04)',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>Lower Thirds</div>
            <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>
              {LOWER_THIRD_QUOTE_DEFAULT}px text / {LOWER_THIRD_METADATA_DEFAULT}px metadata · {LOCKED_BASE_RESOLUTION.width}×{LOCKED_BASE_RESOLUTION.height}
            </div>
          </div>

          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(34, 197, 94, 0.35)',
              background: 'rgba(34, 197, 94, 0.08)',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>Projector</div>
            <div style={{ fontSize: '0.9rem', opacity: 0.85 }}>
              {PROJECTOR_QUOTE_DEFAULT}px text / {PROJECTOR_METADATA_DEFAULT}px metadata · {LOCKED_BASE_RESOLUTION.width}×{LOCKED_BASE_RESOLUTION.height}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
