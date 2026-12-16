import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export const WelcomePage: React.FC = () => {
  const [origin, setOrigin] = useState<string>(import.meta.env.VITE_APP_URL || 'https://wm-bmessages.vercel.app');
  const [copiedDock, setCopiedDock] = useState<boolean>(false);
  const [copiedOverlay, setCopiedOverlay] = useState<boolean>(false);
  const [copiedProjector, setCopiedProjector] = useState<boolean>(false);
  const [showHowTo, setShowHowTo] = useState<boolean>(false);

  useEffect(() => {
    if (!showHowTo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHowTo(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHowTo]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(import.meta.env.VITE_APP_URL || 'https://wm-bmessages.vercel.app');
    }
  }, []);

  const copyToClipboard = (text: string, setCopiedState: (v: boolean) => void) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedState(true);
      setTimeout(() => setCopiedState(false), 2000);
    });
  };

  const dockUrl = `${origin}/dock`;
  const overlayUrl = `${origin}/lowerthirds`;
  const projectorUrl = `${origin}/projector`;

  return (
    <div className="welcome-body">
      <div className="welcome-container">
        <h1 className="welcome-title">William Marrion Branham</h1>
        <p className="welcome-subtitle">Sermon Presentation &amp; Controller Hub</p>

        <div className="welcome-cards">
          {/* Dock Card */}
          <div className="welcome-card">
            <h2>Dock Controller</h2>
            <p>
              Open the presentation workspace to find sermons, read scripture, structure setlists, and control overlays in real time.
            </p>
            <div className="welcome-url-box">
              <span className="welcome-url-text">{dockUrl}</span>
              <button
                className="welcome-btn-secondary"
                onClick={() => copyToClipboard(dockUrl, setCopiedDock)}
              >
                {copiedDock ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <Link to="/dock" target="_blank" rel="noopener noreferrer" className="welcome-btn">
              Open Dock
            </Link>
          </div>

          {/* Lower Thirds Card */}
          <div className="welcome-card">
            <h2>Lower Thirds</h2>
            <p>
              Open this display window on your lower-thirds output monitor or load it directly as a transparent browser source in OBS.
            </p>
            <div className="welcome-url-box">
              <span className="welcome-url-text">{overlayUrl}</span>
              <button
                className="welcome-btn-secondary"
                onClick={() => copyToClipboard(overlayUrl, setCopiedOverlay)}
              >
                {copiedOverlay ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <Link to="/lowerthirds" target="_blank" rel="noopener noreferrer" className="welcome-btn">
              Open Lower Thirds
            </Link>
          </div>

          {/* Projector Card */}
          <div className="welcome-card">
            <h2>Projector Display</h2>
            <p>
              Open this display window on your projector or external screen for full-screen sermon reading. Double-click for fullscreen.
            </p>
            <div className="welcome-url-box">
              <span className="welcome-url-text">{projectorUrl}</span>
              <button
                className="welcome-btn-secondary"
                onClick={() => copyToClipboard(projectorUrl, setCopiedProjector)}
              >
                {copiedProjector ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <Link to="/projector" target="_blank" rel="noopener noreferrer" className="welcome-btn">
              Open Projector
            </Link>
          </div>
        </div>

        {/* How to Use Pill */}
        <div className="welcome-howto-trigger-wrap">
          <button
            type="button"
            className="welcome-howto-pill"
            onClick={() => setShowHowTo(true)}
          >
            How to Use
          </button>
        </div>

        {/* How to Use Popup Modal */}
        {showHowTo && (
          <div className="welcome-modal-backdrop" onClick={() => setShowHowTo(false)}>
            <div className="welcome-modal" onClick={(e) => e.stopPropagation()}>
              <div className="welcome-modal-header">
                <h2>How to Use</h2>
                <button
                  type="button"
                  className="welcome-modal-close"
                  onClick={() => setShowHowTo(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
              <div className="welcome-modal-body">
                <div className="welcome-howto-item">
                  <div className="welcome-howto-item-head">
                    <h3>1. Dock Controller</h3>
                    <button
                      type="button"
                      className="welcome-btn-secondary welcome-howto-copy-btn"
                      onClick={() => copyToClipboard(dockUrl, setCopiedDock)}
                    >
                      {copiedDock ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                  <ul>
                    <li><strong>In Browser:</strong> Click <strong>Open Dock</strong> to control slides from a tab.</li>
                    <li><strong>Inside OBS:</strong> Go to <strong>Docks → Custom Browser Docks</strong>, name it <strong>WMB Dock</strong>, paste the Dock link, and click <strong>Apply</strong>.</li>
                  </ul>
                </div>
                <div className="welcome-howto-item">
                  <div className="welcome-howto-item-head">
                    <h3>2. Lower Thirds</h3>
                    <button
                      type="button"
                      className="welcome-btn-secondary welcome-howto-copy-btn"
                      onClick={() => copyToClipboard(overlayUrl, setCopiedOverlay)}
                    >
                      {copiedOverlay ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                  <ul>
                    <li>In OBS, select your <strong>Scene</strong> → under <strong>Sources</strong>, click <strong>+</strong> → choose <strong>Browser</strong>.</li>
                    <li>Paste the <strong>Lower Thirds</strong> link (<code>/lowerthirds</code>) and set the size to <strong>1920 × 1080</strong>.</li>
                  </ul>
                </div>
                <div className="welcome-howto-item">
                  <div className="welcome-howto-item-head">
                    <h3>3. Projector Display</h3>
                    <button
                      type="button"
                      className="welcome-btn-secondary welcome-howto-copy-btn"
                      onClick={() => copyToClipboard(projectorUrl, setCopiedProjector)}
                    >
                      {copiedProjector ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                  <ul>
                    <li>Click <strong>Open Projector</strong> (<code>/projector</code>) in a new browser tab and drag that window to your projector screen.</li>
                    <li><strong>Double-click</strong> anywhere on the page to enter <strong>Fullscreen</strong> (press <strong>Esc</strong> or double-click again to exit).</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
