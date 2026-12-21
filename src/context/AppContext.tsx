import React, { createContext, useContext, useReducer, useCallback, useEffect, useRef } from 'react';
import { Workspace, Message, Paragraph, SermonData, SetlistEntry } from '../types';
import { getMessages, getParagraphs, preloadSearchIndex } from '../services/messageService';
import { parseSermonToSlides, createSlides, createBoxInBoxSlides, getControllerSlides } from '../parser/sermonParser';
import { buildLowerThirdFrame, buildProjectorFrame, loadDisplaySettings } from '../parser/presentationTheme';
import { findMatchingSlideIndex } from '../parser/textRenderer';
import { findMatchSlideIndex } from '../utils/textNormalizer';

// ─── Broadcast Channel ───────────────────────────────────────────────────────
const presentationChannel =
  typeof window !== 'undefined' ? new BroadcastChannel('presentation_channel') : null;

function sendToPresentation(action: string, data: unknown) {
  const cmd = { action, data };
  console.log('sendToPresentation()');
  console.log('Action:', action);
  console.log('Payload:', data);
  console.trace();
  presentationChannel?.postMessage(cmd);
  localStorage.setItem('presentationCommand', JSON.stringify(cmd));
}

function broadcastLiveSlide(current: AppState, pi: number, si: number) {
  const activePara = current.paragraphs[pi];
  if (!activePara) return;

  const meta = {
    messageNumber: current.presentationData?.metadata?.messageNumber ?? '',
    title: current.presentationData?.metadata?.title ?? '',
    date: current.presentationData?.metadata?.date ?? '',
  };
  const settings = loadDisplaySettings();

  let ltSlides = activePara.slides ?? [];
  if (ltSlides.length === 0 && activePara.text) {
    ltSlides = createSlides(activePara, buildLowerThirdFrame(settings.lowerThird), meta);
  }

  let projectorSlides = activePara.projectorSlides ?? [];
  if (projectorSlides.length === 0 && activePara.text) {
    projectorSlides = createSlides(activePara, buildProjectorFrame(settings.projector), meta);
  }

  const controllerSlides = getControllerSlides(activePara);
  const clickedSlide = controllerSlides[si] ?? ltSlides[si] ?? ltSlides[0] ?? projectorSlides[0];
  if (!clickedSlide) {
    console.error('[broadcastLiveSlide] No slide available for pi=', pi, 'si=', si);
    return;
  }

  const startWord = clickedSlide.startWord ?? 0;
  const ltIdx = ltSlides.length > 0 ? findMatchingSlideIndex(ltSlides, startWord) : 0;
  const lowerThirdSlide = ltSlides[ltIdx] ?? clickedSlide;

  const projectorIdx = projectorSlides.length > 0
    ? findMatchingSlideIndex(projectorSlides, startWord)
    : 0;
  const projectorSlide = projectorSlides[projectorIdx] ?? lowerThirdSlide;

  sendToPresentation('showSlide', {
    ...lowerThirdSlide,
    projectorSlide,
    displaySettings: settings,
  });
}

// ─── State Shape ─────────────────────────────────────────────────────────────
export interface AppState {
  activeWorkspace: Workspace;
  messages: Message[];
  currentMessageIndex: number;
  paragraphs: Paragraph[];
  presentationData: SermonData | null;
  reading: { paragraphIndex: number; slideIndex: number };
  readingNavigationId: number;
  live: { messageIndex: number; paragraphIndex: number; slideIndex: number };
  isLive: boolean;
  setlist: SetlistEntry[];
  readerQuery: string;
  searchQuery: string;
  readerHighlightQuery: string;
  readerHighlightParagraphNo: number | null;
  toastMessage: string | null;
}

const initialState: AppState = {
  activeWorkspace: 'search',
  messages: [],
  currentMessageIndex: -1,
  paragraphs: [],
  presentationData: null,
  reading: { paragraphIndex: -1, slideIndex: 0 },
  readingNavigationId: 0,
  live: { messageIndex: -1, paragraphIndex: -1, slideIndex: 0 },
  isLive: false,
  setlist: [],
  readerQuery: '',
  searchQuery: '',
  readerHighlightQuery: '',
  readerHighlightParagraphNo: null,
  toastMessage: null,
};

// ─── Actions ─────────────────────────────────────────────────────────────────
type Action =
  | { type: 'SET_WORKSPACE'; payload: Workspace }
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'SET_MESSAGE'; payload: { index: number; paragraphs: Paragraph[]; data: SermonData } }
  | { type: 'SET_READING'; payload: { paragraphIndex: number; slideIndex: number } }
  | { type: 'SET_LIVE'; payload: { messageIndex: number; paragraphIndex: number; slideIndex: number } }
  | { type: 'SET_IS_LIVE'; payload: boolean }
  | { type: 'CLEAR_LIVE' }
  | { type: 'ADD_TO_SETLIST'; payload: SetlistEntry }
  | { type: 'REMOVE_FROM_SETLIST'; payload: number }
  | { type: 'SET_READER_QUERY'; payload: string }
  | { type: 'SET_SEARCH_QUERY'; payload: string }
  | { type: 'SET_READER_HIGHLIGHT'; payload: { query: string; paragraphNo: number | null } }
  | { type: 'SELECT_READER_SEARCH_RESULT'; payload: { paragraphIndex: number; slideIndex: number; query: string } }
  | { type: 'SHOW_TOAST'; payload: string | null };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_WORKSPACE':
      return { ...state, activeWorkspace: action.payload };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'SET_MESSAGE':
      return {
        ...state,
        currentMessageIndex: action.payload.index,
        paragraphs: action.payload.paragraphs,
        presentationData: action.payload.data,
        reading: { paragraphIndex: 0, slideIndex: 0 },
      };
    case 'SET_READING':
      return {
        ...state,
        reading: action.payload,
        readingNavigationId: state.readingNavigationId + 1,
      };
    case 'SET_LIVE':
      return { ...state, live: action.payload, isLive: true };
    case 'SET_IS_LIVE':
      return { ...state, isLive: action.payload };
    case 'CLEAR_LIVE':
      return { ...state, isLive: false, live: { messageIndex: -1, paragraphIndex: -1, slideIndex: 0 } };
    case 'ADD_TO_SETLIST':
      return { ...state, setlist: [...state.setlist, action.payload] };
    case 'REMOVE_FROM_SETLIST':
      return { ...state, setlist: state.setlist.filter((_, i) => i !== action.payload) };
    case 'SET_READER_QUERY':
      return { ...state, readerQuery: action.payload };
    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.payload };
    case 'SET_READER_HIGHLIGHT':
      return {
        ...state,
        readerHighlightQuery: action.payload.query,
        readerHighlightParagraphNo: action.payload.paragraphNo,
      };
    case 'SELECT_READER_SEARCH_RESULT':
      return {
        ...state,
        reading: {
          paragraphIndex: action.payload.paragraphIndex,
          slideIndex: action.payload.slideIndex,
        },
        readingNavigationId: state.readingNavigationId + 1,
        readerHighlightQuery: action.payload.query,
        readerHighlightParagraphNo: state.paragraphs[action.payload.paragraphIndex]?.paragraph ?? null,
      };
    case 'SHOW_TOAST':
      return { ...state, toastMessage: action.payload };
    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────
interface AppContextValue {
  state: AppState;
  setWorkspace: (w: Workspace) => void;
  openMessage: (index: number, paragraphNo?: number, query?: string) => Promise<void>;
  selectReading: (pi: number, si: number) => void;
  toggleLive: (pi: number, si?: number) => void;
  regenerateSlides: () => Promise<void>;
  regenerateProjectorSlides: () => Promise<void>;
  addToSetlist: (pi: number) => void;
  removeFromSetlist: (idx: number) => void;
  setReaderQuery: (q: string) => void;
  setSearchQuery: (q: string) => void;
  selectReaderSearchResult: (paragraphIndex: number, query: string) => void;
  handleSearchResult: (messageIndex: number, paragraphNo?: number, query?: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppContextProvider');
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AppContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  // Keep a ref to latest state for use in callbacks without stale closures
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  // Load messages once on mount
  useEffect(() => {
    preloadSearchIndex();
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.load("50px \"Noto Serif\"");
    }
    getMessages()
      .then(msgs => dispatch({ type: 'SET_MESSAGES', payload: msgs }))
      .catch(err => console.error('[AppContext] loadMessages failed:', err));
  }, []);

  const openMessage = useCallback(async (index: number, paragraphNo?: number, query?: string) => {
    const current = stateRef.current;
    const msg = current.messages[index];
    if (!msg) return;

    // Reuse already-loaded data for same message
    let paras = current.paragraphs;

    if (index !== current.currentMessageIndex) {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        try {
        await document.fonts.load("50px \"Noto Serif\"");
      } catch {
        await document.fonts.ready;
      }
      }
      const result = await getParagraphs(msg.id);
      const parsed = parseSermonToSlides({
        messageNumber: result.message.date,
        title: result.message.title,
        date: result.message.date,
        paragraphs: result.paragraphs,
      });
      paras = parsed.paragraphs;
      dispatch({ type: 'SET_MESSAGE', payload: { index, paragraphs: paras, data: parsed } });
      sendToPresentation('loadPresentation', parsed);
    }

    // Jump to a specific paragraph (and matching slide) if requested
    if (paragraphNo !== undefined && paras.length > 0) {
      const pi = paras.findIndex(p => String(p.paragraph) === String(paragraphNo));
      if (pi >= 0) {
        const slideIndex = query
          ? findMatchSlideIndex(paras[pi].slides, query)
          : 0;
        dispatch({ type: 'SET_READING', payload: { paragraphIndex: pi, slideIndex } });
      }
    }
  }, []);

  // Regenerate current message slides with new theme settings
  const regenerateSlides = useCallback(async () => {
    const current = stateRef.current;
    if (current.currentMessageIndex === -1 || !current.presentationData) return;

    const msg = current.messages[current.currentMessageIndex];
    if (!msg) return;

    const result = await getParagraphs(msg.id);
    const parsed = parseSermonToSlides({
      messageNumber: result.message.date,
      title: result.message.title,
      date: result.message.date,
      paragraphs: result.paragraphs,
    });

    const currentReading = current.reading;
    dispatch({ type: 'SET_MESSAGE', payload: { index: current.currentMessageIndex, paragraphs: parsed.paragraphs, data: parsed } });
    sendToPresentation('loadPresentation', parsed);

    if (currentReading.paragraphIndex < parsed.paragraphs.length) {
      dispatch({ type: 'SET_READING', payload: currentReading });
    }
  }, []);

  // Regenerate box-in-box slides (Projector-first, Lower Thirds nested inside each Projector slide)
  const regenerateProjectorSlides = useCallback(async () => {
    const current = stateRef.current;
    if (current.currentMessageIndex === -1 || !current.presentationData) return;

    const settings = loadDisplaySettings();
    const projectorFrame = buildProjectorFrame(settings.projector);
    const lowerThirdFrame = buildLowerThirdFrame(settings.lowerThird);
    const meta = current.presentationData.metadata;

    const updatedParagraphs = current.paragraphs.map((p) => {
      const { projectorSlides, slides } = createBoxInBoxSlides(p, projectorFrame, lowerThirdFrame, meta);
      return {
        ...p,
        slides,
        projectorSlides,
      };
    });
    const updatedData: SermonData = {
      ...current.presentationData,
      paragraphs: updatedParagraphs,
    };

    const currentReading = current.reading;
    dispatch({
      type: 'SET_MESSAGE',
      payload: { index: current.currentMessageIndex, paragraphs: updatedParagraphs, data: updatedData },
    });
    if (currentReading.paragraphIndex >= 0 && currentReading.paragraphIndex < updatedParagraphs.length) {
      dispatch({ type: 'SET_READING', payload: currentReading });
    }

    if (current.isLive && current.live.messageIndex === current.currentMessageIndex) {
      broadcastLiveSlide(
        { ...current, paragraphs: updatedParagraphs, presentationData: updatedData },
        current.live.paragraphIndex,
        current.live.slideIndex
      );
    }
  }, []);

  // When web fonts finish loading, automatically re-measure to prevent orphan word wraps
  useEffect(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        const cur = stateRef.current;
        if (cur.currentMessageIndex !== -1 && cur.presentationData) {
          regenerateSlides();
        }
      });
    }
  }, [regenerateSlides]);

  const selectReading = useCallback((pi: number, si: number) => {
    const current = stateRef.current;
    dispatch({ type: 'SET_READING', payload: { paragraphIndex: pi, slideIndex: si } });

    if (current.isLive) {
      dispatch({
        type: 'SET_LIVE',
        payload: { messageIndex: current.currentMessageIndex, paragraphIndex: pi, slideIndex: si },
      });
      broadcastLiveSlide(current, pi, si);
    }
  }, []);

  const toggleLive = useCallback((pi: number, si = 0) => {
    const current = stateRef.current;
    const alreadyLive = current.isLive
      && current.live.paragraphIndex === pi
      && current.live.slideIndex === si
      && current.live.messageIndex === current.currentMessageIndex;

    console.log('========== toggleLive ==========');
    console.log('Time:', new Date().toISOString());
    console.log('Paragraph:', pi);
    console.log('Slide:', si);
    console.log('alreadyLive:', alreadyLive);
    console.trace();

    // Always move reading pointer to this paragraph
    dispatch({ type: 'SET_READING', payload: { paragraphIndex: pi, slideIndex: si } });

    console.log('Sending action:', alreadyLive ? 'clearDisplay' : 'showSlide');

    if (alreadyLive) {
      dispatch({ type: 'CLEAR_LIVE' });
      sendToPresentation('clearDisplay', {});
    } else {
      dispatch({
        type: 'SET_LIVE',
        payload: { messageIndex: current.currentMessageIndex, paragraphIndex: pi, slideIndex: si },
      });
      broadcastLiveSlide(current, pi, si);
    }
  }, []);

  const addToSetlist = useCallback((pi: number) => {
    const current = stateRef.current;
    const para = current.paragraphs[pi];
    const msg = current.messages[current.currentMessageIndex];
    if (!para || !msg) return;
    if (current.setlist.some(s => s.messageIndex === current.currentMessageIndex && s.paragraphIndex === pi)) return;
    dispatch({
      type: 'ADD_TO_SETLIST',
      payload: {
        messageIndex: current.currentMessageIndex,
        paragraphIndex: pi,
        msgDate: msg.date,
        paraNum: para.paragraph,
      },
    });
    dispatch({ type: 'SHOW_TOAST', payload: 'Added to list' });
    setTimeout(() => {
      dispatch({ type: 'SHOW_TOAST', payload: null });
    }, 2000);
  }, []);

  const removeFromSetlist = useCallback((idx: number) => {
    dispatch({ type: 'REMOVE_FROM_SETLIST', payload: idx });
  }, []);

  const setReaderQuery = useCallback((q: string) => {
    dispatch({ type: 'SET_READER_QUERY', payload: q });
  }, []);

  const setSearchQuery = useCallback((q: string) => {
    dispatch({ type: 'SET_SEARCH_QUERY', payload: q });
  }, []);

  const selectReaderSearchResult = useCallback((paragraphIndex: number, query: string) => {
    const current = stateRef.current;
    const paragraph = current.paragraphs[paragraphIndex];
    if (!paragraph) return;

    const normalizedQuery = query.trim();
    const slideIndex = normalizedQuery
      ? findMatchSlideIndex(paragraph.slides, normalizedQuery)
      : 0;

    dispatch({
      type: 'SELECT_READER_SEARCH_RESULT',
      payload: { paragraphIndex, slideIndex, query: normalizedQuery },
    });
  }, []);

  const setWorkspace = useCallback((w: Workspace) => {
    dispatch({ type: 'SET_WORKSPACE', payload: w });
  }, []);

  // Navigate from search result → open message → switch to reader
  const handleSearchResult = useCallback(async (messageIndex: number, paragraphNo?: number, query?: string) => {
    dispatch({
      type: 'SET_READER_HIGHLIGHT',
      payload: { query: query?.trim() || '', paragraphNo: paragraphNo ?? null },
    });
    await openMessage(messageIndex, paragraphNo, query);
    dispatch({ type: 'SET_WORKSPACE', payload: 'reader' });
  }, [openMessage]);

  return (
    <AppContext.Provider value={{
      state,
      setWorkspace,
      openMessage,
      selectReading,
      toggleLive,
      regenerateSlides,
      regenerateProjectorSlides,
      addToSetlist,
      removeFromSetlist,
      setReaderQuery,
      setSearchQuery,
      selectReaderSearchResult,
      handleSearchResult,
    }}>
      {children}
    </AppContext.Provider>
  );
};
