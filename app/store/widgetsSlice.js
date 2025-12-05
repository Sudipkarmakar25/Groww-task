import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getValueByPath } from '@/lib/utils';

// Helper to fetch widget data
export const fetchWidgetData = createAsyncThunk(
  'widgets/fetchWidgetData',
  async ({ id, apiUrl }, { rejectWithValue }) => {
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      return { id, data };
    } catch (error) {
      return rejectWithValue({ id, error: error.message });
    }
  }
);

const widgetsSlice = createSlice({
  name: 'widgets',
  initialState: {
    items: [],
    loading: false,
    errors: {},
  },
  reducers: {
    addWidget: (state, action) => {
      state.items.push({
        ...action.payload,
        id: Date.now().toString(),
        data: null,
        loading: false,
        error: null,
        lastUpdated: null,
      });
    },
    updateWidget: (state, action) => {
      const index = state.items.findIndex(w => w.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = { ...state.items[index], ...action.payload };
      }
    },
    removeWidget: (state, action) => {
      state.items = state.items.filter(w => w.id !== action.payload);
    },
    reorderWidgets: (state, action) => {
      const { activeId, overId } = action.payload;
      const oldIndex = state.items.findIndex(w => w.id === activeId);
      const newIndex = state.items.findIndex(w => w.id === overId);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const [removed] = state.items.splice(oldIndex, 1);
        state.items.splice(newIndex, 0, removed);
      }
    },
    setWidgetData: (state, action) => {
      const { id, data } = action.payload;
      const widget = state.items.find(w => w.id === id);
      if (widget) {
        widget.data = data;
        widget.loading = false;
        widget.error = null;
        widget.lastUpdated = new Date().toISOString();
      }
    },
    setWidgetLoading: (state, action) => {
      const { id, loading } = action.payload;
      const widget = state.items.find(w => w.id === id);
      if (widget) {
        widget.loading = loading;
      }
    },
    setWidgetError: (state, action) => {
      const { id, error } = action.payload;
      const widget = state.items.find(w => w.id === id);
      if (widget) {
        widget.error = error;
        widget.loading = false;
      }
    },
    clearWidgetError: (state, action) => {
      const widget = state.items.find(w => w.id === action.payload);
      if (widget) {
        widget.error = null;
      }
    },
    hydrateWidgets: (state, action) => {
      state.items = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWidgetData.pending, (state, action) => {
        const widget = state.items.find(w => w.id === action.meta.arg.id);
        if (widget) {
          widget.loading = true;
          widget.error = null;
        }
      })
      .addCase(fetchWidgetData.fulfilled, (state, action) => {
        const { id, data } = action.payload;
        const widget = state.items.find(w => w.id === id);
        if (widget) {
          widget.data = data;
          widget.loading = false;
          widget.error = null;
          widget.lastUpdated = new Date().toISOString();
        }
      })
      .addCase(fetchWidgetData.rejected, (state, action) => {
        const { id, error } = action.payload;
        const widget = state.items.find(w => w.id === id);
        if (widget) {
          widget.error = error;
          widget.loading = false;
        }
      });
  },
});

export const {
  addWidget,
  updateWidget,
  removeWidget,
  reorderWidgets,
  setWidgetData,
  setWidgetLoading,
  setWidgetError,
  clearWidgetError,
  hydrateWidgets,
} = widgetsSlice.actions;

export default widgetsSlice.reducer;

// Selectors
export const selectAllWidgets = (state) => state.widgets.items;
export const selectWidgetById = (id) => (state) => 
  state.widgets.items.find(w => w.id === id);
export const selectWidgetsLoading = (state) => state.widgets.loading;