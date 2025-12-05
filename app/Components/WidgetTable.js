'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { RefreshCw, AlertCircle, Trash2, Clock, Search, ChevronUp, ChevronDown } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { removeWidget, fetchWidgetData } from '@/app/store/widgetsSlice';
import { getValueByPath, formatCurrency, formatPercent } from '@/lib/utils';

export default function WidgetTable({ widget }) {
  const dispatch = useDispatch();
  const [timeSinceUpdate, setTimeSinceUpdate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [localError, setLocalError] = useState(null);
  const rowsPerPage = 10;
  const intervalRef = useRef(null);
  const timeIntervalRef = useRef(null);

  // Debug logging
  useEffect(() => {
    console.log('WidgetTable Debug:', {
      widgetId: widget?.id,
      selectedFields: widget?.selectedFields,
      dataLength: widget?.data?.length || 0,
      firstItem: widget?.data?.[0]
    });
  }, [widget]);

  // Clean selected fields - remove array indices (like "0.name" → "name")
  const validatedSelectedFields = useMemo(() => {
    if (!widget?.selectedFields || !Array.isArray(widget.selectedFields)) {
      return [];
    }
    
    console.log('Original selected fields:', widget.selectedFields);
    
    // Clean field paths: remove array indices and keep only field names
    const cleanedFields = widget.selectedFields.map(fieldPath => {
      // Remove any leading numbers and dots (e.g., "0.name" → "name")
      return fieldPath.replace(/^\d+\./, '').trim();
    });
    
    // Remove duplicates
    const uniqueFields = [...new Set(cleanedFields)];
    
    console.log('Cleaned selected fields:', uniqueFields);
    
    // Validate that we have at least one field
    if (uniqueFields.length === 0) {
      console.warn('No valid fields after cleaning');
    }
    
    return uniqueFields;
  }, [widget?.selectedFields]);

  // Validate widget props
  useEffect(() => {
    if (!widget || typeof widget !== 'object') {
      setLocalError('Invalid widget configuration');
      return;
    }

    if (!widget.id) {
      setLocalError('Widget ID is required');
      return;
    }

    if (validatedSelectedFields.length === 0) {
      setLocalError('No valid fields selected for table display');
    }
  }, [widget, validatedSelectedFields]);

  // Safe data fetching
  const fetchData = useCallback(async () => {
    if (!widget?.apiUrl) return;

    try {
      setLocalError(null);
      await dispatch(fetchWidgetData({ id: widget.id, apiUrl: widget.apiUrl })).unwrap();
    } catch (error) {
      console.error(`Failed to fetch table data for widget ${widget.id}:`, error);
      setLocalError(error.message || 'Failed to fetch data');
    }
  }, [dispatch, widget?.id, widget?.apiUrl]);

  // Data fetching with interval
  useEffect(() => {
    if (!widget?.apiUrl || localError) return;

    // Clear existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Initial fetch
    fetchData();

    // Set up interval with minimum 10 seconds
    const interval = Math.max(widget.refreshInterval || 30, 10);
    intervalRef.current = setInterval(() => {
      fetchData();
    }, interval * 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [widget?.apiUrl, widget?.refreshInterval, fetchData, localError]);

  // Time since update
  useEffect(() => {
    const updateTime = () => {
      try {
        if (widget?.lastUpdated) {
          const lastUpdated = new Date(widget.lastUpdated);
          if (isNaN(lastUpdated.getTime())) {
            setTimeSinceUpdate('Invalid date');
            return;
          }

          const seconds = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
          
          if (seconds < 60) {
            setTimeSinceUpdate(`${seconds}s ago`);
          } else if (seconds < 3600) {
            const minutes = Math.floor(seconds / 60);
            setTimeSinceUpdate(`${minutes}m ago`);
          } else if (seconds < 86400) {
            const hours = Math.floor(seconds / 3600);
            setTimeSinceUpdate(`${hours}h ago`);
          } else {
            const days = Math.floor(seconds / 86400);
            setTimeSinceUpdate(`${days}d ago`);
          }
        } else {
          setTimeSinceUpdate('Never');
        }
      } catch (error) {
        console.error('Error calculating time:', error);
        setTimeSinceUpdate('Unknown');
      }
    };

    updateTime();
    
    // Clear existing interval
    if (timeIntervalRef.current) {
      clearInterval(timeIntervalRef.current);
    }
    
    timeIntervalRef.current = setInterval(updateTime, 10000);
    
    return () => {
      if (timeIntervalRef.current) {
        clearInterval(timeIntervalRef.current);
        timeIntervalRef.current = null;
      }
    };
  }, [widget?.lastUpdated]);

  const handleRefresh = () => {
    if (!widget?.apiUrl) {
      setLocalError('No API URL configured');
      return;
    }
    fetchData();
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this table widget?')) {
      try {
        dispatch(removeWidget(widget.id));
      } catch (error) {
        console.error('Failed to delete widget:', error);
        setLocalError('Failed to delete widget');
      }
    }
  };

  const handleSort = useCallback((key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
    setCurrentPage(1); // Reset to first page when sorting
  }, []);

  // Simple data extraction for CoinGecko API
  const getDataArray = useCallback(() => {
    try {
      if (!widget?.data) {
        console.log('No widget data available');
        return [];
      }

      // CoinGecko API returns an array directly
      if (Array.isArray(widget.data)) {
        return widget.data;
      }

      // If data is an object, check for common array properties
      if (typeof widget.data === 'object' && widget.data !== null) {
        const arrayProps = ['data', 'results', 'items', 'coins', 'markets'];
        
        for (const prop of arrayProps) {
          if (Array.isArray(widget.data[prop])) {
            return widget.data[prop];
          }
        }
        
        // If no array found, wrap in array
        return [widget.data];
      }

      return [];
    } catch (error) {
      console.error('Error extracting data array:', error);
      return [];
    }
  }, [widget?.data]);

  // Safe value rendering
  const renderValue = useCallback((value) => {
    try {
      if (value === null || value === undefined || value === '') {
        return <span className="text-gray-400 dark:text-gray-500">-</span>;
      }

      if (typeof value === 'number') {
        // Handle special numeric values
        if (isNaN(value)) {
          return <span className="text-yellow-600 dark:text-yellow-400">NaN</span>;
        }
        
        if (!isFinite(value)) {
          return value > 0 ? '∞' : '-∞';
        }

        // Format prices (like current_price, high_24h, low_24h)
        if (Math.abs(value) >= 0.01 && Math.abs(value) < 1000000) {
          return formatCurrency(value);
        }
        
        // Format percentages (like price_change_percentage_24h)
        if (Math.abs(value) <= 100) {
          return formatPercent(value);
        }
        
        // Large numbers (like market_cap, total_volume)
        if (Math.abs(value) >= 1000000) {
          // Format with appropriate suffix
          const formatter = new Intl.NumberFormat('en-US', {
            notation: 'compact',
            maximumFractionDigits: 2
          });
          return `$${formatter.format(value)}`;
        }
        
        // Regular number formatting
        return new Intl.NumberFormat().format(value);
      }

      if (typeof value === 'boolean') {
        return (
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
            value 
              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
              : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
          }`}>
            {value ? 'Yes' : 'No'}
          </span>
        );
      }

      if (typeof value === 'object') {
        // Handle objects (like roi object)
        return (
          <span 
            className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs inline-block"
            title={JSON.stringify(value, null, 2)}
          >
            {Array.isArray(value) ? `[${value.length} items]` : '{...}'}
          </span>
        );
      }

      // String values
      const strValue = String(value);
      return strValue;
    } catch (error) {
      console.error('Error rendering value:', error);
      return <span className="text-red-500">Error</span>;
    }
  }, []);

  // Get and process data with memoization
  const dataArray = useMemo(() => getDataArray(), [getDataArray]);
  
  // Process headers
  const tableHeaders = useMemo(() => {
    if (validatedSelectedFields.length === 0) return [];
    
    const headers = validatedSelectedFields.map((fieldPath, index) => {
      try {
        // Format the field name for display
        let displayLabel = fieldPath
          .replace(/_/g, ' ') // Replace underscores with spaces
          .replace(/\b\w/g, char => char.toUpperCase()) // Capitalize each word
          .replace(/24h/g, '24H') // Make 24H uppercase
          .replace(/Id/g, 'ID') // Make ID uppercase
          .replace(/Btc/g, 'BTC') // Make BTC uppercase
          .replace(/Eth/g, 'ETH') // Make ETH uppercase
          .replace(/Usd/g, 'USD') // Make USD uppercase
        
        return {
          path: fieldPath,
          label: displayLabel,
          key: `${fieldPath}-${index}`
        };
      } catch (error) {
        console.error('Error processing header:', error);
        return {
          path: fieldPath,
          label: fieldPath,
          key: `${fieldPath}-${index}`
        };
      }
    });
    
    return headers;
  }, [validatedSelectedFields]);

  // Filter, sort, and paginate data
  const { filteredData, paginatedData, totalPages, totalCount } = useMemo(() => {
    try {
      // Filter
      let filtered = dataArray;
      
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase().trim();
        filtered = dataArray.filter(item => {
          return tableHeaders.some(header => {
            try {
              const value = item[header.path]; // Direct property access
              if (value === null || value === undefined) return false;
              return String(value).toLowerCase().includes(searchLower);
            } catch {
              return false;
            }
          });
        });
      }

      // Sort
      if (sortConfig.key) {
        filtered = [...filtered].sort((a, b) => {
          try {
            const aValue = a[sortConfig.key];
            const bValue = b[sortConfig.key];
            
            if (aValue === bValue) return 0;
            if (aValue === null || aValue === undefined) return sortConfig.direction === 'asc' ? -1 : 1;
            if (bValue === null || bValue === undefined) return sortConfig.direction === 'asc' ? 1 : -1;
            
            const comparison = aValue < bValue ? -1 : 1;
            return sortConfig.direction === 'asc' ? comparison : -comparison;
          } catch {
            return 0;
          }
        });
      }

      // Pagination
      const total = filtered.length;
      const pages = Math.ceil(total / rowsPerPage);
      const startIndex = (currentPage - 1) * rowsPerPage;
      const paginated = filtered.slice(startIndex, startIndex + rowsPerPage);

      return {
        filteredData: filtered,
        paginatedData: paginated,
        totalPages: pages,
        totalCount: total
      };
    } catch (error) {
      console.error('Error processing data:', error);
      return {
        filteredData: [],
        paginatedData: [],
        totalPages: 0,
        totalCount: 0
      };
    }
  }, [dataArray, searchTerm, sortConfig, currentPage, tableHeaders]);

  // Reset to first page when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortConfig]);

  // Combined error state
  const hasError = localError || widget?.error;
  const errorMessage = localError || widget?.error;

  if (!widget) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-4">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <AlertCircle className="h-5 w-5 text-red-500 mr-3 inline" />
          <span className="text-sm text-red-600 dark:text-red-400">
            Widget configuration is missing
          </span>
        </div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-4">
        <div className="flex justify-between items-start mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
            {widget.name || 'Unnamed Table'}
          </h3>
          <button
            onClick={handleDelete}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            aria-label="Delete widget"
          >
            <Trash2 className="h-4 w-4 text-gray-400" />
          </button>
        </div>
        
        <div className="flex items-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <AlertCircle className="h-5 w-5 text-red-500 mr-3 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-red-600 dark:text-red-400">
              {errorMessage}
            </p>
            {widget.apiUrl && (
              <button
                onClick={handleRefresh}
                className="mt-2 text-sm bg-red-100 dark:bg-red-900 hover:bg-red-200 dark:hover:bg-red-800 text-red-700 dark:text-red-300 px-3 py-1 rounded transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (widget.loading && dataArray.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4">
        <div className="flex justify-between items-center mb-4">
          <div className="flex-1">
            <div className="h-6 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-2" />
            <div className="h-4 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          </div>
          <div className="flex space-x-2">
            <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          </div>
        </div>
        
        <div className="mb-4">
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </div>
        
        <div className="space-y-2">
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow p-4">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
            {widget.name || 'Cryptocurrency Table'}
          </h3>
          <div className="flex items-center mt-1 space-x-2 flex-wrap">
            <Clock className="h-3 w-3 text-gray-400 flex-shrink-0" />
            <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
              Updated {timeSinceUpdate}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              • {dataArray.length} coins
            </span>
            {widget.refreshInterval && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                • Auto-refresh every {Math.max(widget.refreshInterval, 10)}s
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-1 flex-shrink-0">
          <button
            onClick={handleRefresh}
            disabled={widget.loading}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Refresh data"
            aria-label="Refresh data"
          >
            <RefreshCw className={`h-4 w-4 text-gray-500 ${widget.loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            title="Delete widget"
            aria-label="Delete widget"
          >
            <Trash2 className="h-4 w-4 text-gray-400 hover:text-red-500 transition-colors" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={`Search ${dataArray.length} cryptocurrencies...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            aria-label="Search table"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
        {searchTerm && totalCount !== dataArray.length && (
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Found {totalCount} matching records
          </div>
        )}
      </div>

      {/* Debug info - remove in production */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs">
          <div className="font-medium text-blue-800 dark:text-blue-300 mb-2">Debug Info:</div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="font-semibold mb-1">Stats:</div>
              <div>Fields Selected: {widget.selectedFields?.length || 0}</div>
              <div>Fields After Cleaning: {validatedSelectedFields.length}</div>
              <div>Table Columns: {tableHeaders.length}</div>
              <div>Data Rows: {dataArray.length}</div>
            </div>
            <div>
              <div className="font-semibold mb-1">Columns:</div>
              {tableHeaders.map((header, idx) => (
                <div key={header.key} className="mb-1 truncate">
                  <span className="text-gray-600">{idx + 1}.</span>
                  <span className="ml-2 font-medium">{header.label}</span>
                  <span className="ml-2 text-gray-500 text-xs">({header.path})</span>
                </div>
              ))}
            </div>
          </div>
          {dataArray.length > 0 && (
            <div className="mt-3">
              <div className="font-semibold mb-1">Sample Data (First Row):</div>
              <div className="bg-white dark:bg-gray-800 p-2 rounded border max-h-40 overflow-auto">
                {Object.entries(dataArray[0]).slice(0, 10).map(([key, value]) => (
                  <div key={key} className="flex text-xs mb-1">
                    <span className="font-medium w-1/3 truncate">{key}:</span>
                    <span className="ml-2 w-2/3 truncate">{String(value).substring(0, 50)}</span>
                  </div>
                ))}
                {Object.keys(dataArray[0]).length > 10 && (
                  <div className="text-xs text-gray-500 text-center mt-1">
                    ... and {Object.keys(dataArray[0]).length - 10} more fields
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
        <table className="w-full min-w-full">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              {tableHeaders.map((header) => (
                <th
                  key={header.key}
                  className="py-3 px-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleSort(header.path)}
                  title={`Click to sort by ${header.label}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate">
                      {header.label}
                    </span>
                    {sortConfig.key === header.path && (
                      sortConfig.direction === 'asc' ? 
                        <ChevronUp className="h-4 w-4 ml-1 flex-shrink-0" /> : 
                        <ChevronDown className="h-4 w-4 ml-1 flex-shrink-0" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {paginatedData.length === 0 ? (
              <tr>
                <td 
                  colSpan={tableHeaders.length}
                  className="py-12 text-center text-gray-500 dark:text-gray-400"
                >
                  {dataArray.length === 0 ? (
                    <div className="flex flex-col items-center">
                      <AlertCircle className="h-8 w-8 text-gray-400 mb-2" />
                      <p>No cryptocurrency data available</p>
                      <p className="text-sm mt-1">Check your data source or configuration</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <Search className="h-8 w-8 text-gray-400 mb-2" />
                      <p>No matching cryptocurrencies found</p>
                      <p className="text-sm mt-1">Try adjusting your search term</p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              paginatedData.map((item, rowIndex) => (
                <tr 
                  key={`row-${rowIndex}-${item.id || rowIndex}`}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                >
                  {tableHeaders.map((header, colIndex) => {
                    const value = item[header.path]; // Direct property access
                    return (
                      <td 
                        key={`cell-${rowIndex}-${colIndex}`}
                        className="py-3 px-4 text-sm text-gray-900 dark:text-white"
                        title={value !== undefined ? String(value) : 'No value'}
                      >
                        <div className="truncate max-w-xs">
                          {renderValue(value)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between border-t border-gray-200 dark:border-gray-700 pt-4 gap-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, totalCount)} of {totalCount} results
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Previous
            </button>
            
            <span className="px-3 py-1 text-sm text-gray-700 dark:text-gray-300">
              Page {currentPage} of {totalPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}