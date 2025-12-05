'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, AlertCircle, Trash2, Clock, LineChart } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { removeWidget, fetchWidgetData } from '@/app/store/widgetsSlice';
import { getValueByPath } from '@/lib/utils';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
} from 'recharts';

export default function WidgetChart({ widget }) {
  const dispatch = useDispatch();
  const [timeSinceUpdate, setTimeSinceUpdate] = useState('');
  const [chartType, setChartType] = useState('line');

  useEffect(() => {
    if (widget.apiUrl) {
      dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl }));
      
      const interval = setInterval(() => {
        dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl }));
      }, widget.refreshInterval * 1000);
      
      return () => clearInterval(interval);
    }
  }, [dispatch, widget.id, widget.apiUrl, widget.refreshInterval]);

  useEffect(() => {
    const updateTime = () => {
      if (widget.lastUpdated) {
        const seconds = Math.floor((Date.now() - new Date(widget.lastUpdated).getTime()) / 1000);
        setTimeSinceUpdate(seconds < 60 ? `${seconds}s ago` : `${Math.floor(seconds / 60)}m ago`);
      }
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [widget.lastUpdated]);

  const handleRefresh = () => {
    dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl }));
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this widget?')) {
      dispatch(removeWidget(widget.id));
    }
  };

  const getChartData = () => {
    if (!widget.data || widget.selectedFields.length < 2) return [];
    
    // Try to find an array in the data
    const findArray = (obj) => {
      if (Array.isArray(obj)) return obj;
      if (typeof obj === 'object' && obj !== null) {
        for (const key in obj) {
          const result = findArray(obj[key]);
          if (result) return result;
        }
      }
      return null;
    };
    
    const dataArray = findArray(widget.data);
    if (!dataArray || !Array.isArray(dataArray)) return [];
    
    // Transform data for charting
    return dataArray.slice(0, 50).map((item, index) => {
      const transformed = { index };
      widget.selectedFields.forEach(fieldPath => {
        const value = getValueByPath(item, fieldPath);
        const label = fieldPath.split('.').pop();
        transformed[label] = typeof value === 'number' ? value : index;
      });
      return transformed;
    });
  };

  const chartData = getChartData();
  const chartFields = widget.selectedFields.map(path => path.split('.').pop());

  const renderChart = () => {
    if (chartData.length === 0) return null;

    const commonProps = {
      data: chartData,
      margin: { top: 5, right: 30, left: 20, bottom: 5 },
    };

    const renderLines = () => 
      chartFields.slice(1).map((field, index) => (
        <Line
          key={field}
          type="monotone"
          dataKey={field}
          stroke={`hsl(${index * 60}, 70%, 50%)`}
          strokeWidth={2}
          dot={chartData.length < 20}
          activeDot={{ r: 6 }}
        />
      ));

    const renderAreas = () => 
      chartFields.slice(1).map((field, index) => (
        <Area
          key={field}
          type="monotone"
          dataKey={field}
          stroke={`hsl(${index * 60}, 70%, 50%)`}
          fill={`hsl(${index * 60}, 70%, 50%, 0.3)`}
          strokeWidth={2}
        />
      ));

    const renderBars = () => 
      chartFields.slice(1).map((field, index) => (
        <Bar
          key={field}
          dataKey={field}
          fill={`hsl(${index * 60}, 70%, 50%)`}
        />
      ));

    switch (chartType) {
      case 'area':
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey={chartFields[0]} stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
              }}
            />
            <Legend />
            {renderAreas()}
          </AreaChart>
        );
      
      case 'bar':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey={chartFields[0]} stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
              }}
            />
            <Legend />
            {renderBars()}
          </BarChart>
        );
      
      default: // line
        return (
          <RechartsLineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey={chartFields[0]} stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
              }}
            />
            <Legend />
            {renderLines()}
          </RechartsLineChart>
        );
    }
  };

  if (widget.error) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-4">
        <div className="flex justify-between items-start mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
            {widget.name}
          </h3>
          <button
            onClick={handleDelete}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <Trash2 className="h-4 w-4 text-gray-400" />
          </button>
        </div>
        
        <div className="flex items-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <AlertCircle className="h-5 w-5 text-red-500 mr-3 flex-shrink-0" />
          <div>
            <p className="text-sm text-red-600 dark:text-red-400">
              Failed to fetch data
            </p>
            <p className="text-xs text-red-500 dark:text-red-300 mt-1">
              {widget.error}
            </p>
            <button
              onClick={handleRefresh}
              className="mt-2 text-sm bg-red-100 dark:bg-red-900 hover:bg-red-200 dark:hover:bg-red-800 text-red-700 dark:text-red-300 px-3 py-1 rounded transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (widget.loading && !widget.data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4">
        <div className="flex justify-between items-center mb-4">
          <div className="h-6 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </div>
        <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow p-4">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
            {widget.name}
          </h3>
          <div className="flex items-center mt-1 space-x-2">
            <Clock className="h-3 w-3 text-gray-400" />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Updated {timeSinceUpdate}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              • {chartData.length} data points
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="flex border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
            {['line', 'area', 'bar'].map((type) => (
              <button
                key={type}
                onClick={() => setChartType(type)}
                className={`px-3 py-1 text-sm capitalize ${chartType === type ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
              >
                {type}
              </button>
            ))}
          </div>
          
          <button
            onClick={handleRefresh}
            disabled={widget.loading}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw className={`h-4 w-4 text-gray-500 ${widget.loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            title="Delete widget"
          >
            <Trash2 className="h-4 w-4 text-gray-400 hover:text-red-500" />
          </button>
        </div>
      </div>

      <div className="h-64 mb-4">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
            <LineChart className="h-12 w-12 text-gray-400 mb-2" />
            <p className="text-gray-500 dark:text-gray-400">
              {widget.selectedFields.length < 2 
                ? 'Select at least 2 fields for charting'
                : 'No chartable data found'}
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              Try selecting numeric fields from array data
            </p>
          </div>
        )}
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center mb-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 mr-2" />
          <span>X-Axis: {chartFields[0] || 'Not selected'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {chartFields.slice(1).map((field, index) => (
            <div key={field} className="flex items-center">
              <div 
                className="w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: `hsl(${index * 60}, 70%, 50%)` }}
              />
              <span className="truncate">{field}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}