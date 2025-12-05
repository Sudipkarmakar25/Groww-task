'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { removeWidget, fetchWidgetData } from '@/app/store/widgetsSlice';

export default function WidgetCard({ widget }) {
  const dispatch = useDispatch();
  const [lastUpdate, setLastUpdate] = useState('');

  // Fetch data
  useEffect(() => {
    if (!widget?.apiUrl) return;
    
    dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl }));
    
    const interval = setInterval(() => {
      dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl }));
    }, (widget.refreshInterval || 30) * 1000);
    
    return () => clearInterval(interval);
  }, [dispatch, widget?.id, widget?.apiUrl, widget?.refreshInterval]);

  // Update time
  useEffect(() => {
    if (!widget?.lastUpdated) return;
    
    const updateTime = () => {
      const seconds = Math.floor((Date.now() - new Date(widget.lastUpdated).getTime()) / 1000);
      setLastUpdate(seconds < 60 ? `${seconds}s ago` : `${Math.floor(seconds / 60)}m ago`);
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [widget?.lastUpdated]);

  // Get first item from data (handles arrays and objects)
  const getFirstItem = () => {
    if (!widget?.data) return null;
    
    if (Array.isArray(widget.data)) {
      return widget.data[0] || null;
    }
    
    if (typeof widget.data === 'object') {
      return widget.data;
    }
    
    return null;
  };

  // Simple value display
  const displayValue = (value) => {
    if (value === null || value === undefined) return '-';
    
    if (typeof value === 'number') {
      if (value > 1000) {
        return `$${value.toLocaleString()}`;
      }
      if (value > -100 && value < 100) {
        return `${value.toFixed(2)}%`;
      }
      return value.toString();
    }
    
    if (typeof value === 'object') {
      return 'Object';
    }
    
    return String(value);
  };

  const firstItem = getFirstItem();

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold text-gray-900 truncate">
            {widget?.name || 'Widget'}
          </h3>
          <div className="flex items-center mt-1 text-xs text-gray-500">
            <span>Updated {lastUpdate}</span>
            <span className="mx-2">•</span>
            <span>Every {widget?.refreshInterval || 30}s</span>
          </div>
        </div>
        
        <div className="flex space-x-1">
          <button
            onClick={() => widget?.apiUrl && dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl }))}
            className="p-2 hover:bg-gray-100 rounded-lg"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4 text-gray-500" />
          </button>
          <button
            onClick={() => window.confirm('Delete widget?') && dispatch(removeWidget(widget.id))}
            className="p-2 hover:bg-red-50 rounded-lg"
            title="Delete"
          >
            <Trash2 className="h-4 w-4 text-gray-400 hover:text-red-500" />
          </button>
        </div>
      </div>

      {/* Error State */}
      {widget?.error && (
        <div className="p-3 bg-red-50 rounded-lg mb-4">
          <p className="text-sm text-red-600">Error: {widget.error}</p>
        </div>
      )}

      {/* Loading State */}
      {widget?.loading && !firstItem && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      )}

      {/* Data Display */}
      {firstItem && widget?.selectedFields?.length > 0 ? (
        <div className="space-y-3">
          {widget.selectedFields.map((fieldPath, index) => {
            // Clean field path (remove array indices like "0.name")
            const cleanPath = fieldPath.replace(/^\d+\./, '');
            const value = firstItem[cleanPath];
            
            // Get field name for display
            const fieldName = cleanPath
              .replace(/_/g, ' ')
              .replace(/\b\w/g, l => l.toUpperCase());
            
            return (
              <div key={index} className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm font-medium text-gray-600 uppercase">
                  {fieldName}
                </div>
                <div className="mt-1 text-xl font-bold text-gray-900">
                  {displayValue(value)}
                </div>
              </div>
            );
          })}
        </div>
      ) : firstItem ? (
        // Show ALL data if no specific fields selected
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {Object.entries(firstItem).map(([key, value]) => (
            <div key={key} className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">{key}</span>
              <span className="text-sm font-medium text-gray-900">
                {displayValue(value)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        // No data
        <div className="text-center py-8 text-gray-500">
          No data available
        </div>
      )}
    </div>
  );
}