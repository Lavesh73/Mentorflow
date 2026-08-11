/**
 * Safe date formatting utility to prevent React rendering crashes 
 * due to 'RangeError: Invalid time value' on invalid or undefined dates.
 */

export const formatDate = (dateValue, options = { year: 'numeric', month: 'short', day: 'numeric' }) => {
  if (!dateValue) return 'N/A';
  
  const date = new Date(dateValue);
  
  // Check if the date is valid
  if (isNaN(date.getTime())) {
    return 'N/A';
  }
  
  return date.toLocaleDateString('en-US', options);
};

export const formatTime = (dateValue, options = { hour: '2-digit', minute: '2-digit' }) => {
  if (!dateValue) return '';
  
  const date = new Date(dateValue);
  
  if (isNaN(date.getTime())) {
    return '';
  }
  
  return date.toLocaleTimeString('en-US', options);
};

export const formatDateTime = (dateValue, dateOptions = { year: 'numeric', month: 'short', day: 'numeric' }, timeOptions = { hour: '2-digit', minute: '2-digit' }) => {
  if (!dateValue) return 'N/A';
  
  const date = new Date(dateValue);
  
  if (isNaN(date.getTime())) {
    return 'N/A';
  }
  
  return `${date.toLocaleDateString('en-US', dateOptions)} ${date.toLocaleTimeString('en-US', timeOptions)}`;
};

/**
 * Ensures a valid Date object is returned, or null if invalid.
 * Useful for mathematical operations or comparisons on dates.
 */
export const safeDate = (dateValue) => {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  return isNaN(date.getTime()) ? null : date;
};
