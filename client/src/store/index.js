import { configureStore } from '@reduxjs/toolkit';
import translatorReducer from './translatorSlice.js';

export const store = configureStore({
  reducer: {
    translator: translatorReducer,
  },
});
