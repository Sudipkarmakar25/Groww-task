import { configureStore } from '@reduxjs/toolkit';
import widgetsReducer from './widgetsSlice';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/storage';

export const store = configureStore({
  reducer: {
    widgets: widgetsReducer,
  },
});

export const loadState = () => {
  return getLocalStorageItem('finboard-state');
};

export const saveState = (state) => {
  setLocalStorageItem('finboard-state', state);
};