import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  userName: '',
  sourceLang: 'ru',
  targetLang: 'en',
  sourceText: '',
  translatedText: '',
  activeSenderId: null,
  assumedSourceLang: null,
  isTranslating: false,
  hasError: false,
  errorMessage: '',
};

const translatorSlice = createSlice({
  name: 'translator',
  initialState,
  reducers: {
    setUserName(state, action) {
      state.userName = action.payload;
    },
    setTargetLang(state, action) {
      state.targetLang = action.payload;
    },
    swapTexts(state) {
      const prevText = state.sourceText;
      state.sourceText = state.translatedText;
      state.translatedText = prevText;
      state.sourceLang = 'ru';
      state.hasError = false;
      state.errorMessage = '';
    },
    setSourceText(state, action) {
      state.sourceText = action.payload.slice(0, 500);
      state.hasError = false;
      state.errorMessage = '';
    },
    clearSourceText(state) {
      state.sourceText = '';
      state.translatedText = '';
      state.activeSenderId = null;
      state.isTranslating = false;
      state.hasError = false;
      state.errorMessage = '';
    },
    clearTranslatedText(state) {
      state.translatedText = '';
      state.hasError = false;
      state.errorMessage = '';
    },
    setSenderAssigned(state, action) {
      state.activeSenderId = action.payload;
      state.isTranslating = true;
      state.hasError = false;
      state.errorMessage = '';
    },
    setTranslationUpdate(state, action) {
      const { sender_id, payload, error, assumed_source_lang } = action.payload;
      if (sender_id !== state.activeSenderId) return;

      state.isTranslating = false;
      if (error) {
        state.hasError = true;
        state.errorMessage = 'При отправке сообщения возникла ошибка';
        return;
      }

      state.translatedText = payload;
      if (assumed_source_lang) {
        state.assumedSourceLang = assumed_source_lang;
      }
      state.hasError = false;
      state.errorMessage = '';
    },
    setApplicationError(state, action) {
      if (!action.payload) {
        state.hasError = false;
        state.errorMessage = '';
        return;
      }
      state.isTranslating = false;
      state.hasError = true;
      state.errorMessage = action.payload;
    },
    resetSession(state) {
      Object.assign(state, { ...initialState });
    },
  },
});

export const {
  setUserName,
  setTargetLang,
  swapTexts,
  setSourceText,
  clearSourceText,
  clearTranslatedText,
  setSenderAssigned,
  setTranslationUpdate,
  setApplicationError,
  resetSession,
} = translatorSlice.actions;

export default translatorSlice.reducer;
