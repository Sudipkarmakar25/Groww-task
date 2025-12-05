'use client';

import { useState } from 'react';
import { ChevronRight, ChevronDown, CheckSquare, Square, Database } from 'lucide-react';

const JsonNode = ({ nodeKey, value, path = '', selectedFields, onFieldToggle, depth = 0 }) => {
  const [isExpanded, setIsExpanded] = useState(depth < 2);
  
  const currentPath = path ? `${path}.${nodeKey}` : nodeKey;
  const isSelected = selectedFields.includes(currentPath);
  const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);
  const isArray = Array.isArray(value);
  const isEmpty = isObject && Object.keys(value).length === 0;
  const isEmptyArray = isArray && value.length === 0;

  const handleToggle = () => {
    if (!isObject && !isArray) {
      onFieldToggle(currentPath);
    } else {
      setIsExpanded(!isExpanded);
    }
  };

  const getValuePreview = (val) => {
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (typeof val === 'string') return `"${val.length > 20 ? val.substring(0, 20) + '...' : val}"`;
    if (typeof val === 'number') return val.toString();
    if (typeof val === 'boolean') return val.toString();
    if (Array.isArray(val)) return `Array(${val.length})`;
    if (typeof val === 'object') return `Object(${Object.keys(val).length})`;
    return typeof val;
  };

  return (
    <div className="ml-4">
      <div 
        className={`flex items-center py-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded ${depth === 0 ? 'font-medium' : ''}`}
      >
        <button
          onClick={handleToggle}
          className="flex items-center flex-1 text-left"
        >
          {(isObject || isArray) && !isEmpty && !isEmptyArray ? (
            <span className="mr-1">
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-400" />
              )}
            </span>
          ) : (
            <span className="w-5" />
          )}
          
          <span className="mr-2">
            {!isObject && !isArray ? (
              isSelected ? (
                <CheckSquare className="h-4 w-4 text-blue-500" />
              ) : (
                <Square className="h-4 w-4 text-gray-400" />
              )
            ) : (
              <Database className="h-4 w-4 text-gray-400" />
            )}
          </span>
          
          <span className={`font-mono ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
            {nodeKey}
          </span>
          
          {!isObject && !isArray && (
            <span className="ml-2 text-gray-500 dark:text-gray-400 text-sm">
              : {getValuePreview(value)}
            </span>
          )}
          
          {(isEmpty || isEmptyArray) && (
            <span className="ml-2 text-gray-400 dark:text-gray-500 text-sm">
              ({isEmpty ? 'empty object' : 'empty array'})
            </span>
          )}
        </button>
      </div>
      
      {isExpanded && (isObject || isArray) && !isEmpty && !isEmptyArray && (
        <div className="border-l border-gray-200 dark:border-gray-700 ml-2">
          {isArray ? (
            value.slice(0, 3).map((item, index) => (
              <JsonNode
                key={index}
                nodeKey={`[${index}]`}
                value={item}
                path={`${currentPath}[${index}]`}
                selectedFields={selectedFields}
                onFieldToggle={onFieldToggle}
                depth={depth + 1}
              />
            ))
          ) : (
            Object.entries(value).map(([key, val]) => (
              <JsonNode
                key={key}
                nodeKey={key}
                value={val}
                path={currentPath}
                selectedFields={selectedFields}
                onFieldToggle={onFieldToggle}
                depth={depth + 1}
              />
            ))
          )}
          
          {isArray && value.length > 3 && (
            <div className="ml-4 py-1 text-gray-400 dark:text-gray-500 text-sm">
              ... and {value.length - 3} more items
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function JsonExplorer({ data, selectedFields, onFieldToggle, mode }) {
  if (!data) return null;

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 max-h-96 overflow-y-auto">
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Available Fields
        </h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          {mode === 'card' && 'Select fields to display as cards'}
          {mode === 'table' && 'Select fields for table columns'}
          {mode === 'chart' && 'Select fields for X and Y axes'}
        </p>
      </div>
      
      <div className="space-y-1">
        {Object.entries(data).map(([key, value]) => (
          <JsonNode
            key={key}
            nodeKey={key}
            value={value}
            selectedFields={selectedFields}
            onFieldToggle={onFieldToggle}
          />
        ))}
      </div>
    </div>
  );
}