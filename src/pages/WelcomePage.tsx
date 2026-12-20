import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export const WelcomePage: React.FC = () => {
  const [origin, setOrigin] = useState<string>(
    typeof window !== 'undefined'
      ? window.location.origin
      : (import.meta.env.VITE_APP_URL || 'https://wm-bmessages.vercel.app')
  );
  const [copiedDock, setCopiedDock] = useState<boolean>(false);
  const [copiedOverlay, setCopiedOverlay] = useState<boolean>(false);
  const [copiedProjector, setCopiedProjector] = useState<boolean>(false);
  const [copiedBibleDock, setCopiedBibleDock] = useState<boolean>(false);
  const [copiedBibleOverlay, setCopiedBibleOverlay] = useState<boolean>(false);
  const [bibleOrigin, setBibleOrigin] = useState<string>('https://hindienglishbible-dock.vercel.app');
  const [showHowTo, setShowHowTo] = useState<boolean>(false);
  const [showOfflineModal, setShowOfflineModal] = useState<boolean>(false);

  useEffect(() => {
    if (!showHowTo && !showOfflineModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHowTo(false);
        setShowOfflineModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHowTo, showOfflineModal]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
      const host = window.location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        setBibleOrigin(`http://${host}:4174`);
      } else {
        setBibleOrigin('https://hindienglishbible-dock.vercel.app');
      }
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
  const bibleDockUrl = `${bibleOrigin}/dock`;
  const bibleOverlayUrl = `${bibleOrigin}/presentation`;

  return (
    <div className="welcome-body" style={{ position: 'relative' }}>
      {/* Top-Right Offline Download Icon Button */}
      <button
        type="button"
        onClick={() => setShowOfflineModal(true)}
        title="Download for Offline Use"
        aria-label="Download for Offline Use"
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 50,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          borderRadius: '999px',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          background: 'rgba(20, 20, 24, 0.85)',
          color: '#f3f4f6',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: 600,
          backdropFilter: 'blur(8px)',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>Offline</span>
      </button>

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

          {/* Hindi-English Bible Card */}
          <div className="welcome-card">
            <h2>Hindi-English Bible</h2>
            <p>
              Open the bilingual Bible Dock &amp; Presentation overlay (runs locally on port 4174 when started offline).
            </p>
            <div className="welcome-url-box">
              <span className="welcome-url-text">{bibleDockUrl}</span>
              <button
                className="welcome-btn-secondary"
                onClick={() => copyToClipboard(bibleDockUrl, setCopiedBibleDock)}
              >
                {copiedBibleDock ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <div className="welcome-url-box" style={{ marginTop: '8px' }}>
              <span className="welcome-url-text">{bibleOverlayUrl}</span>
              <button
                className="welcome-btn-secondary"
                onClick={() => copyToClipboard(bibleOverlayUrl, setCopiedBibleOverlay)}
              >
                {copiedBibleOverlay ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <a href={bibleOrigin} target="_blank" rel="noopener noreferrer" className="welcome-btn">
              Open Bible Hub
            </a>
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
        {/* Offline Download & Setup Modal */}
        {showOfflineModal && (
          <div className="welcome-modal-backdrop" onClick={() => setShowOfflineModal(false)}>
            <div className="welcome-modal" onClick={(e) => e.stopPropagation()}>
              <div className="welcome-modal-header">
                <h2>Run Offline (No Internet)</h2>
                <button
                  type="button"
                  className="welcome-modal-close"
                  onClick={() => setShowOfflineModal(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
              <div className="welcome-modal-body">
                <div className="welcome-howto-item">
                  <div className="welcome-howto-item-head">
                    <h3>1. Download &amp; Extract</h3>
                    <a
                      href="https://github.com/nazarethsamuel36-max/WMBmessages/releases/download/v1.0.0/WMB-Bible-Offline.zip"
                      className="welcome-btn-secondary welcome-howto-copy-btn"
                      style={{ textDecoration: 'none' }}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Download ZIP (~107 MB)
                    </a>
                  </div>
                  <ul>
                    <li>Download <strong>WMB-Bible-Offline.zip</strong> (includes both WMB Messages and Hindi-English Bible) and extract it to a folder.</li>
                    <li><em>Tip:</em> You can move the entire folder anywhere (Desktop, D: drive, or USB stick) — it will still work.</li>
                  </ul>
                </div>

                <div className="welcome-howto-item">
                  <h3>2. Start Both Apps Offline</h3>
                  <ul>
                    <li>Double-click <strong>Start-WMB-Offline.bat</strong>.</li>
                    <li>It starts <strong>WMB Messages</strong> on <code>http://localhost:4173</code> and <strong>Hindi-English Bible</strong> on <code>http://localhost:4174</code>, then opens this homepage.</li>
                    <li>Keep that launcher window open while presenting; close it when finished.</li>
                  </ul>
                </div>

                <div className="welcome-howto-item">
                  <h3>3. Connect OBS &amp; Projector</h3>
                  <ul>
                    <li>Once the page opens on <code>http://localhost:4173</code>, the <strong>Copy</strong> buttons on the homepage automatically show your local links.</li>
                    <li>Paste <code>/dock</code> into OBS <strong>Custom Browser Docks</strong> and <code>/lowerthirds</code> into an OBS <strong>Browser Source</strong> (1920 × 1080).</li>
                    <li>Because the port (<code>4173</code>) never changes, OBS remembers these links every Sunday.</li>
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
