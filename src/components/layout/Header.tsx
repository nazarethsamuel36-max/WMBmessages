import React from 'react';
import { useApp } from '../../context/AppContext';

interface HeaderProps {
  searchSlot?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({ searchSlot }) => {
  const { state, addToSetlist } = useApp();
  const { activeWorkspace, messages, currentMessageIndex, isLive, live, reading, paragraphs, setlist } = state;

  const isReaderMode = activeWorkspace === 'reader' || activeWorkspace === 'reader-with-sidebar';
  const currentMsg = messages[currentMessageIndex];
  const livePara = paragraphs[live.paragraphIndex];
  const activePi = reading.paragraphIndex >= 0
    ? reading.paragraphIndex
    : (isLive ? live.paragraphIndex : -1);
  const canAddToList = isReaderMode && currentMessageIndex >= 0 && activePi >= 0 && Boolean(paragraphs[activePi]);
  const alreadyInList = canAddToList && setlist.some(
    (s) => s.messageIndex === currentMessageIndex && s.paragraphIndex === activePi
  );

  return (
    <header className="app-header">
      <div className="header-left">
        <span className="app-title">WMB</span>
        {currentMsg && (
          <>
            <span className="header-sep">·</span>
            <span className="header-current-msg">{currentMsg.date} — {currentMsg.title}</span>
          </>
        )}
      </div>
      {searchSlot && <div className="header-search-slot" style={{ flex: 1, maxWidth: '460px', margin: '0 12px' }}>{searchSlot}</div>}
      <div className="header-right">
        {canAddToList && (
          <button
            className={`header-add-list-btn ${alreadyInList ? 'is-added' : ''}`}
            title={alreadyInList ? 'Already in Setlist' : `Add ¶ ${paragraphs[activePi]?.paragraph} to List`}
            onClick={() => addToSetlist(activePi)}
          >
            {alreadyInList ? '✓' : '+'}
          </button>
        )}
        <div className={`live-badge ${isLive ? 'is-live' : ''}`}>
          <div className="live-dot" />
          {isLive
            ? `LIVE ¶${livePara?.paragraph ?? ''}`
            : 'READY'
          }
        </div>
      </div>
    </header>
  );
};
