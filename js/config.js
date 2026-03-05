/**
 * config.js — Application Configuration
 * IntelPlatform v1.4
 *
 * FIXES:
 *  - Added EXEC_BULK_LINKEDIN endpoint
 *  - EXECUTIVE template now shows company_name as required column
 *    (backend /api/executive/bulk-search requires company_name)
 */

window.APP_CONFIG = Object.freeze({

  /* ------------------------------------------------------------------
     BASE URL — where Flask is running
     Set to empty string '' if frontend is served from the same Flask server.
     Set to 'http://127.0.0.1:5000' for local dev with separate frontend.
  ------------------------------------------------------------------ */
  BASE_URL: 'https://mny-ai-backend.onrender.com',

  /* ------------------------------------------------------------------
     API Endpoints — must exactly match app.py route decorators
  ------------------------------------------------------------------ */
  ENDPOINTS: {
    // Company Intelligence
    COMPANY_SINGLE:       '/api/company/overview-single',       // POST JSON: {company_name, territory?, website_url?}
    COMPANY_BY_WEBSITE:   '/api/company/overview-by-website',   // POST JSON: {website_url, territory?}
    COMPANY_BY_LINKEDIN:  '/api/company/overview-by-linkedin',  // POST JSON: {linkedin_url, territory?}
    COMPANY_BULK:         '/api/company/overview-bulk',         // POST multipart: file (company_name col required)

    // Executive Search
    EXEC_SINGLE:          '/api/executive/single-search',       // POST JSON: {company_name, territory?, max_executives?}
    EXEC_BY_LINKEDIN:     '/api/executive/search-by-linkedin',  // POST JSON: {linkedin_url}
    EXEC_BULK:            '/api/executive/bulk-search',         // POST multipart: file (company_name col required)
    EXEC_BULK_LINKEDIN:   '/api/executive/bulk-linkedin',       // POST JSON: {linkedin_urls: string[]}

    // Downloads
    COMPANY_DOWNLOAD:     '/api/company/download',              // POST JSON: company result object
    EXEC_DOWNLOAD:        '/api/executive/download',            // POST JSON: executive result object

    // Health
    HEALTH:               '/api/health',
  },

  /* ------------------------------------------------------------------
     Request Settings
  ------------------------------------------------------------------ */
  REQUEST: {
    TIMEOUT_MS:  0,        // 0 = no timeout — AI research can take many minutes
    RETRY_COUNT: 0,        // No auto-retry (expensive AI calls)
    RETRY_DELAY: 2000,
  },

  /* ------------------------------------------------------------------
     FEATURE FLAGS
     MOCK_API: false  →  calls your real Flask backend
     MOCK_API: true   →  returns fake data (for UI testing only)
  ------------------------------------------------------------------ */
  FEATURES: {
    MOCK_API:         false,   // ← MUST BE FALSE for real backend
    EXCEL_DOWNLOAD:   true,
    BULK_UPLOAD:      true,
    HEALTH_CHECK:     true,
    DARK_MODE_TOGGLE: true,
  },

  /* ------------------------------------------------------------------
     UI Settings
  ------------------------------------------------------------------ */
  UI: {
    TOAST_DURATION_MS: 6000,
    MAX_RESULTS_SHOW:  50,
    CONFIDENCE_HIGH:   0.80,
    CONFIDENCE_MED:    0.60,
  },

  /* ------------------------------------------------------------------
     Excel Template Column Definitions
     These define what columns are generated in the downloadable template.
     NOTE: company_name is REQUIRED for executive bulk search.
  ------------------------------------------------------------------ */
  TEMPLATES: {
    COMPANY:   ['company_name', 'territory', 'website_url'],
    // company_name is required; linkedin_url causes per-row LinkedIn lookup
    EXECUTIVE: ['company_name', 'territory', 'website_url', 'linkedin_url', 'max_executives'],
  },

});