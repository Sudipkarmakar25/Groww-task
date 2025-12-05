// Utility function to get nested values from object using path string
export const getValueByPath = (obj, path) => {
  if (!obj || !path) return undefined;
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined) return undefined;
    
    // Handle array indices
    const match = key.match(/^(\w+)\[(\d+)\]$/);
    if (match) {
      const [, arrayKey, index] = match;
      if (!current[arrayKey] || !Array.isArray(current[arrayKey])) {
        return undefined;
      }
      current = current[arrayKey][parseInt(index)];
    } else {
      current = current[key];
    }
  }
  
  return current;
};

// Format number as currency
export const formatCurrency = (value) => {
  if (typeof value !== 'number') return value;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

// Format percentage
export const formatPercent = (value) => {
  if (typeof value !== 'number') return value;
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
};

// Parse JSON safely
export const safeJsonParse = (str) => {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
};

// Flatten JSON object for field selection
export const flattenObject = (obj, prefix = '') => {
  let result = [];
  
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const path = prefix ? `${prefix}.${key}` : key;
      const value = obj[key];
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Recursively flatten nested objects
        result = result.concat(flattenObject(value, path));
      } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object') {
        // Handle arrays of objects - take first element as sample
        if (value[0]) {
          result = result.concat(flattenObject(value[0], `${path}[0]`));
        }
      } else {
        // Primitive value or empty array
        result.push({
          path,
          type: Array.isArray(value) ? 'array' : typeof value,
          sample: Array.isArray(value) ? `Array(${value.length})` : value,
        });
      }
    }
  }
  
  return result;
};

// Debounce function for API calls
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};