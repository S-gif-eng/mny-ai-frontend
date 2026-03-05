/**
 * utils.js — Pure Utility Functions
 * IntelPlatform v1.0
 *
 * No DOM side-effects. No globals mutated.
 * All functions are exported on window.Utils namespace.
 */

window.Utils = (() => {

  /* ------------------------------------------------------------------
     STRING HELPERS
  ------------------------------------------------------------------ */

  /** Capitalise first letter of a string */
  const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

  /** Get initials from a name string (up to 2 chars) */
  const getInitials = (name = '') =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');

  /** Truncate a string to maxLen, appending ellipsis if needed */
  const truncate = (str, maxLen = 120) =>
    str && str.length > maxLen ? str.slice(0, maxLen).trimEnd() + '…' : str;

  /** Safely escape HTML to prevent XSS when injecting user/API content */
  const escapeHtml = (str) => {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  /** Convert a snake_case or kebab-case key to Title Case label */
  const labelFromKey = (key) =>
    key
      .replace(/[_-]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  /* ------------------------------------------------------------------
     VALIDATION
  ------------------------------------------------------------------ */

  /** Basic URL validation */
  const isValidUrl = (str) => {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  };

  /** Check if a string looks like a LinkedIn URL */
  const isLinkedInUrl = (str) =>
    /linkedin\.com\/(in|company)\//i.test(str);

  /** Validate a form field; returns error message or '' */
  const validateField = (input) => {
    if (input.required && !input.value.trim()) {
      return `${labelFromKey(input.name || input.id)} is required`;
    }
    if (input.type === 'url' && input.value && !isValidUrl(input.value)) {
      return 'Please enter a valid URL (including https://)';
    }
    if (input.type === 'number') {
      const v = Number(input.value);
      if (input.min && v < Number(input.min)) return `Minimum value is ${input.min}`;
      if (input.max && v > Number(input.max)) return `Maximum value is ${input.max}`;
    }
    return '';
  };

  /** Validate all fields in a form; returns { valid: bool, errors: {name: msg} } */
  const validateForm = (formEl) => {
    const errors = {};
    const inputs = formEl.querySelectorAll('input[required], input[type="url"], input[type="number"]');
    inputs.forEach((input) => {
      const err = validateField(input);
      if (err) errors[input.name || input.id] = err;
    });
    return { valid: Object.keys(errors).length === 0, errors };
  };

  /* ------------------------------------------------------------------
     NUMBER / DATA HELPERS
  ------------------------------------------------------------------ */

  /** Format confidence score to percentage string */
  const formatConfidence = (val) => `${Math.round((val ?? 0) * 100)}%`;

  /** Return CSS class modifier for a confidence value */
  const confidenceClass = (val) => {
    const cfg = window.APP_CONFIG.UI;
    if (val >= cfg.CONFIDENCE_HIGH) return 'high';
    if (val >= cfg.CONFIDENCE_MED)  return 'medium';
    return 'low';
  };

  /** Safely get nested object value with a dot-path */
  const getPath = (obj, path, fallback = null) => {
    try {
      return path.split('.').reduce((acc, key) => acc[key], obj) ?? fallback;
    } catch {
      return fallback;
    }
  };

  /* ------------------------------------------------------------------
     FILE HELPERS
  ------------------------------------------------------------------ */

  /** Format file size in human-readable form */
  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  };

  /**
   * Trigger a browser file download from a base64 string.
   * @param {string} base64  — base64-encoded file content
   * @param {string} fileName — desired file name e.g. "Report.xlsx"
   * @param {string} mimeType — MIME type
   */
  const downloadBase64File = (base64, fileName, mimeType = 'application/octet-stream') => {
    const link = document.createElement('a');
    link.href = `data:${mimeType};base64,${base64}`;
    link.download = fileName;
    link.click();
  };

  /**
   * Generate and download a minimal CSV as Excel template.
   * Uses comma-separated values saved as .csv (opens in Excel).
   */
  const downloadCsvTemplate = (columns, fileName) => {
    const csv = columns.join(',') + '\n';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  /* ------------------------------------------------------------------
     ASYNC HELPERS
  ------------------------------------------------------------------ */

  /** Simple sleep/delay */
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  /**
   * Debounce a function call.
   * Returns a debounced version that waits `delay` ms after last call.
   */
  const debounce = (fn, delay = 300) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  };

  /* ------------------------------------------------------------------
     MISC
  ------------------------------------------------------------------ */

  /** Generate a simple unique ID (not cryptographic) */
  const uid = () => `ip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  /** Read FormData as a plain object (handles arrays) */
  const formDataToObject = (formData) => {
    const obj = {};
    formData.forEach((val, key) => {
      if (obj[key] !== undefined) {
        obj[key] = [].concat(obj[key], val);
      } else {
        obj[key] = val;
      }
    });
    return obj;
  };

  // Public API
  return {
    capitalize,
    getInitials,
    truncate,
    escapeHtml,
    labelFromKey,
    isValidUrl,
    isLinkedInUrl,
    validateField,
    validateForm,
    formatConfidence,
    confidenceClass,
    getPath,
    formatFileSize,
    downloadBase64File,
    downloadCsvTemplate,
    sleep,
    debounce,
    uid,
    formDataToObject,
  };

})();