'use client';

import { useState, useEffect } from 'react';
import { X, RefreshCw, Database, Check, AlertCircle } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { addWidget } from '@/app/store/widgetsSlice';
import { flattenObject, safeJsonParse } from '@/lib/utils';
import JsonExplorer from './JsonExplorer';

export default function AddWidgetModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [testData, setTestData] = useState(null);
  const [error, setError] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    apiUrl: '',
    refreshInterval: 30,
    mode: 'card',
    selectedFields: [],
    tableConfig: {
      dataPath: '',
      columns: [],
    },
    chartConfig: {
      xField: '',
      yField: '',
      dataPath: '',
    },
  });

  const [availableFields, setAvailableFields] = useState([]);

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTestApi = async () => {
    if (!formData.apiUrl) {
      setError('Please enter an API URL');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(formData.apiUrl);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setTestData(data);
      
      // Flatten the JSON for field selection
      const flattened = flattenObject(data);
      setAvailableFields(flattened);
      
      setStep(2);
    } catch (err) {
      setError(`Failed to fetch: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFieldToggle = (path) => {
    setFormData(prev => {
      const isSelected = prev.selectedFields.includes(path);
      return {
        ...prev,
        selectedFields: isSelected
          ? prev.selectedFields.filter(f => f !== path)
          : [...prev.selectedFields, path],
      };
    });
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      setError('Widget name is required');
      return;
    }

    if (formData.selectedFields.length === 0) {
      setError('Please select at least one field');
      return;
    }

    dispatch(addWidget(formData));
    onClose();
    
    // Reset form
    setFormData({
      name: '',
      apiUrl: '',
      refreshInterval: 30,
      mode: 'card',
      selectedFields: [],
      tableConfig: { dataPath: '', columns: [] },
      chartConfig: { xField: '', yField: '', dataPath: '' },
    });
    setTestData(null);
    setStep(1);
    setError(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal container */}
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Add New Widget
            </h3>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>

          {/* Progress steps */}
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex">
              <div className={`flex-1 flex items-center ${step === 1 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${step === 1 ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                  1
                </div>
                <span className="font-medium">Configure API</span>
              </div>
              <div className="flex-1 border-t border-gray-300 dark:border-gray-600 mx-4 mt-4"></div>
              <div className={`flex-1 flex items-center ${step === 2 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 ${step === 2 ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                  2
                </div>
                <span className="font-medium">Select Fields</span>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh]">
            {step === 1 ? (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Widget Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Stock Prices, Market Trends"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    API URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      name="apiUrl"
                      value={formData.apiUrl}
                      onChange={handleInputChange}
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="https://api.example.com/data"
                    />
                    <button
                      onClick={handleTestApi}
                      disabled={loading || !formData.apiUrl}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center"
                    >
                      {loading ? (
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Database className="h-4 w-4 mr-2" />
                      )}
                      Test API
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Example: https://api.stockdata.org/v1/data/quote?symbols=AAPL,MSFT,GOOGL
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Widget Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['card', 'table', 'chart'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, mode: type }))}
                        className={`p-4 rounded-lg border transition-colors ${
                          formData.mode === type 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' 
                            : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <div className="text-sm font-medium capitalize">
                          {type}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Refresh Interval (seconds)
                  </label>
                  <input
                    type="number"
                    name="refreshInterval"
                    value={formData.refreshInterval}
                    onChange={handleInputChange}
                    min="5"
                    step="5"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    How often to refresh data (minimum: 5 seconds)
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Select fields to display
                    </h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {formData.selectedFields.length} field{formData.selectedFields.length !== 1 ? 's' : ''} selected
                    </p>
                  </div>
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, selectedFields: [] }))}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Clear All
                  </button>
                </div>

                <JsonExplorer
                  data={testData}
                  selectedFields={formData.selectedFields}
                  onFieldToggle={handleFieldToggle}
                  mode={formData.mode}
                />

                {formData.selectedFields.length > 0 && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Selected Fields Preview
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {formData.selectedFields.map((field, index) => (
                        <div key={index} className="flex items-center bg-white dark:bg-gray-600 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-500">
                          <Check className="h-3 w-3 text-green-500 mr-2" />
                          <code className="text-xs text-gray-700 dark:text-gray-300">
                            {field}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-start">
                  <AlertCircle className="h-5 w-5 text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-800 dark:text-red-200">
                      Error
                    </p>
                    <p className="text-sm text-red-600 dark:text-red-300 mt-1">
                      {error}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
            <div className="flex justify-between">
              {step === 2 ? (
                <>
                  <button
                    onClick={() => setStep(1)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={formData.selectedFields.length === 0}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    Create Widget
                  </button>
                </>
              ) : (
                <div className="flex-1 flex justify-end">
                  <button
                    onClick={handleTestApi}
                    disabled={loading || !formData.apiUrl}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                        Testing API...
                      </>
                    ) : (
                      <>
                        Next: Select Fields
                        <Database className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}