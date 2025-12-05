'use client';

import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
// Remove these imports since they're causing issues
// import {
//   restrictToVerticalAxis,
//   restrictToWindowEdges,
// } from '@dnd-kit/modifiers';
import WidgetCard from './WidgetCard';
import WidgetTable from './WidgetTable';
import WidgetChart from './WidgetChart';
import SortableWidget from './SortableWidget';
import { selectAllWidgets, reorderWidgets } from '@/app/store/widgetsSlice';
import { Plus, Grid3x3, List, AlertCircle } from 'lucide-react';

export default function DashboardGrid({ onAddWidget }) {
  const dispatch = useDispatch();
  const widgets = useSelector(selectAllWidgets);
  const [activeId, setActiveId] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (active.id !== over.id) {
      dispatch(reorderWidgets({
        activeId: active.id,
        overId: over.id,
      }));
    }
  };

  const getWidgetComponent = (widget) => {
    switch (widget.mode) {
      case 'card':
        return <WidgetCard widget={widget} />;
      case 'table':
        return <WidgetTable widget={widget} />;
      case 'chart':
        return <WidgetChart widget={widget} />;
      default:
        return <WidgetCard widget={widget} />;
    }
  };

  const activeWidget = widgets.find(w => w.id === activeId);

  if (widgets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
          <Grid3x3 className="h-12 w-12 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          No widgets yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400 max-w-md mb-8">
          Start building your finance dashboard by adding widgets that connect to any financial API.
          Monitor stocks, currencies, market trends, and more in real-time.
        </p>
        <button
          onClick={onAddWidget}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Your First Widget
        </button>
        
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
              <div className="w-6 h-6 bg-blue-500 rounded" />
            </div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Card Widgets</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Display key metrics like stock prices, percentages, and indicators
            </p>
          </div>
          
          <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mb-4">
              <div className="w-6 h-3 bg-green-500" />
            </div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Table Widgets</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Show detailed data in sortable, searchable tables with pagination
            </p>
          </div>
          
          <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
              <div className="w-6 h-6 border-2 border-purple-500 rounded" />
            </div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Chart Widgets</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Visualize trends with interactive line, area, and bar charts
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Finance Dashboard
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {widgets.length} widget{widgets.length !== 1 ? 's' : ''} • Real-time data
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 ${viewMode === 'grid' ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
            >
              <Grid3x3 className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 ${viewMode === 'list' ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
            >
              <List className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
          
          <button
            onClick={onAddWidget}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Widget
          </button>
        </div>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-start">
          <AlertCircle className="h-5 w-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-blue-800 dark:text-blue-300">
              <strong>Pro Tip:</strong> Try these example APIs to get started:
            </p>
            <ul className="mt-2 text-xs text-blue-700 dark:text-blue-400 space-y-1">
              <li>
                <code className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">
                  https://api.stockdata.org/v1/data/quote?symbols=AAPL,MSFT,GOOGL&api_token=demo
                </code>
                - Stock quotes
              </li>
              <li>
                <code className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">
                  https://api.exchangerate-api.com/v4/latest/USD
                </code>
                - Currency exchange rates
              </li>
              <li>
                <code className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">
                  https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd
                </code>
                - Cryptocurrency data
              </li>
            </ul>
          </div>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        // Remove the modifiers prop or keep it empty
      >
        <SortableContext
          items={widgets.map(w => w.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
            {widgets.map((widget) => (
              <SortableWidget key={widget.id} id={widget.id}>
                {getWidgetComponent(widget)}
              </SortableWidget>
            ))}
          </div>
        </SortableContext>
        
        <DragOverlay>
          {activeId && activeWidget && (
            <div className="opacity-80 rotate-3">
              {getWidgetComponent(activeWidget)}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}