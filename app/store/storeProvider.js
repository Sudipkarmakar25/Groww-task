'use client';

import { useRef, useEffect } from 'react';
import { Provider } from 'react-redux';
import { store, loadState } from './store';
import { hydrateWidgets } from './widgetsSlice';

export default function StoreProvider({ children }) {
  const storeRef = useRef(null);
  const loadedRef = useRef(false); // Track if we've loaded initial state
  
  if (!storeRef.current) {
    storeRef.current = store;
  }
  
  // Load initial state from localStorage (client-side only)
  useEffect(() => {
    if (!loadedRef.current) {
      const persistedState = loadState();
      if (persistedState?.widgets?.items) {
        console.log('Hydrating widgets from localStorage:', persistedState.widgets.items);
        storeRef.current.dispatch(hydrateWidgets(persistedState.widgets.items));
      } else {
        console.log('No widgets found in localStorage, starting fresh');
      }
      loadedRef.current = true;
    }
  }, []);
  
  // Subscribe to store changes (client-side only)
  useEffect(() => {
    const unsubscribe = storeRef.current.subscribe(() => {
      const state = storeRef.current.getState();
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('finboard-state', JSON.stringify(state));
        }
      } catch (err) {
        console.error('Error saving state to localStorage:', err);
      }
    });
    
    return () => unsubscribe();
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}