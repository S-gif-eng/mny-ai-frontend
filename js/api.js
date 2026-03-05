/**
 * api.js — API Layer
 * IntelPlatform v1.5
 *
 * KEY CHANGE: No request timeout — AI research can take many minutes.
 * TIMEOUT_MS: 0 in config.js means wait indefinitely.
 * A live elapsed-time counter is shown in the loading overlay so the
 * user always knows the request is still in progress.
 */

window.API = (() => {

  const cfg = window.APP_CONFIG;

  /* ------------------------------------------------------------------
     ELAPSED TIMER
     Shows live "Xm Ys elapsed" in the loading overlay subtitle.
  ------------------------------------------------------------------ */
  let _elapsedTimer = null;
  let _elapsedStart = 0;

  const startElapsed = () => {
    stopElapsed();
    _elapsedStart = Date.now();
    const subEl = document.getElementById('loading-overlay-sub');
    if (!subEl) return;
    _elapsedTimer = setInterval(() => {
      const secs  = Math.floor((Date.now() - _elapsedStart) / 1000);
      const mins  = Math.floor(secs / 60);
      const rem   = secs % 60;
      const label = mins > 0
        ? `${mins}m ${rem}s elapsed — AI research in progress, please wait\u2026`
        : `${rem}s elapsed — AI research in progress, please wait\u2026`;
      subEl.textContent = label;
    }, 1000);
  };

  const stopElapsed = () => {
    if (_elapsedTimer) { clearInterval(_elapsedTimer); _elapsedTimer = null; }
    const subEl = document.getElementById('loading-overlay-sub');
    if (subEl) subEl.textContent = 'This may take several minutes \u2014 do not close this tab';
  };

  /* ------------------------------------------------------------------
     CORE HTTP HELPERS
  ------------------------------------------------------------------ */

  /**
   * Generic fetch with NO timeout by default (TIMEOUT_MS: 0).
   * Only arms an AbortController if TIMEOUT_MS > 0.
   */
  const doFetch = async (url, options) => {
    options = options || {};
    const timeoutMs = cfg.REQUEST.TIMEOUT_MS || 0;
    const fetchOptions = Object.assign({}, options, {
      headers: Object.assign({ Accept: 'application/json' }, options.headers || {}),
    });

    let controller = null;
    let timer      = null;
    if (timeoutMs > 0) {
      controller = new AbortController();
      fetchOptions.signal = controller.signal;
      timer = setTimeout(function() { controller.abort(); }, timeoutMs);
    }

    let res;
    try {
      res = await fetch(cfg.BASE_URL + url, fetchOptions);
    } catch (err) {
      if (timer) clearTimeout(timer);
      stopElapsed();
      if (err.name === 'AbortError') {
        throw new APIError('Request timed out — please try again.', 504);
      }
      throw new APIError('Network error: ' + err.message, 0);
    }

    if (timer) clearTimeout(timer);
    stopElapsed();

    if (!res.ok) {
      var body = {};
      try { body = await res.json(); } catch (e) { /* ignore */ }
      throw new APIError(
        body.message || body.error || ('Server error (' + res.status + ')'),
        res.status,
        body
      );
    }

    return res.json();
  };

  const postJSON = function(url, body) {
    startElapsed();
    return doFetch(url, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
  };

  const postFormData = function(url, file) {
    startElapsed();
    var fd = new FormData();
    fd.append('file', file);
    return doFetch(url, { method: 'POST', body: fd });
  };

  /* ------------------------------------------------------------------
     CUSTOM ERROR CLASS
  ------------------------------------------------------------------ */
  class APIError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name   = 'APIError';
      this.status = status || 0;
      this.data   = data   || {};
    }
  }

  /* ------------------------------------------------------------------
     MOCK DATA
  ------------------------------------------------------------------ */
  const mock = {
    delay: function() { return new Promise(function(r) { setTimeout(r, 1500 + Math.random() * 1000); }); },

    company: function(params) {
      params = params || {};
      return {
        company:            params.company_name || params.website_url || 'Mock Corporation',
        territory:          params.territory    || 'India',
        fields_populated:   18,
        total_fields:       71,
        overall_confidence: 0.82,
        confidence_reason:  'MOCK DATA \u2014 set MOCK_API: false in config.js to use real backend',
        file_name:          'Mock_Company_Overview.xlsx',
        download_url:       null,
        fields: {
          'About Company':   { value: 'MOCK DATA. Set MOCK_API: false in config.js.', confidence: 1 },
          'Website Link':    { value: 'https://example.com', confidence: 1 },
          'Email ID':        { value: 'info@example.com',    confidence: 1 },
          'Business Model':  { value: 'B2B SaaS',            confidence: 0.9 },
          'Contact Details': { value: '123 Main St',         confidence: 1 },
        },
      };
    },

    executive: function(params) {
      params = params || {};
      return {
        executives: [{
          executive_name:          'Mock Executive (set MOCK_API:false)',
          designation:             'Chief Executive Officer',
          company:                 params.company_name || 'Mock Corp',
          territory:               params.territory    || 'India',
          linkedin_link:           '',
          about:                   'Mock data. Set MOCK_API: false in config.js.',
          work_experience:         '2020\u2013Present: Mock Corp',
          education:               '',
          licenses_certifications: '',
          other_organisations:     '',
          achievements:            '',
          linkedin_posts_summary:  '',
        }],
        file_name:    'Mock_Executive.xlsx',
        download_url: null,
      };
    },
  };

  /* ------------------------------------------------------------------
     API METHODS
  ------------------------------------------------------------------ */

  const companyOverviewSingle = function(params) {
    if (cfg.FEATURES.MOCK_API) return mock.delay().then(function() { return mock.company(params); });
    return postJSON(cfg.ENDPOINTS.COMPANY_SINGLE, {
      company_name: params.company_name || '',
      territory:    params.territory    || '',
      website_url:  params.website_url  || '',
    });
  };

  const companyOverviewByWebsite = function(params) {
    if (cfg.FEATURES.MOCK_API) return mock.delay().then(function() { return mock.company(params); });
    return postJSON(cfg.ENDPOINTS.COMPANY_BY_WEBSITE, {
      website_url: params.website_url || '',
      territory:   params.territory   || '',
    });
  };

  const companyOverviewByLinkedIn = function(params) {
    if (cfg.FEATURES.MOCK_API) return mock.delay().then(function() { return mock.company(params); });
    return postJSON(cfg.ENDPOINTS.COMPANY_BY_LINKEDIN, {
      linkedin_url: params.linkedin_url || '',
      territory:    params.territory    || '',
    });
  };

  const companyOverviewBulk = function(file) {
    if (cfg.FEATURES.MOCK_API) {
      return mock.delay().then(function() { return {
        results: [mock.company({ company_name: 'Mock Co A' }), mock.company({ company_name: 'Mock Co B' })],
        total: 2, processed: 2, failed: 0, file_name: 'Bulk_Mock.xlsx', download_url: null,
      }; });
    }
    return postFormData(cfg.ENDPOINTS.COMPANY_BULK, file);
  };

  const executiveSingle = function(params) {
    if (cfg.FEATURES.MOCK_API) return mock.delay().then(function() { return mock.executive(params); });
    return postJSON(cfg.ENDPOINTS.EXEC_SINGLE, {
      company_name:   params.company_name   || '',
      territory:      params.territory      || '',
      website_url:    params.website_url    || '',
      max_executives: parseInt(params.max_executives || '5', 10),
    });
  };

  const executiveByLinkedIn = function(params) {
    if (cfg.FEATURES.MOCK_API) return mock.delay().then(function() { return mock.executive(params); });
    return postJSON(cfg.ENDPOINTS.EXEC_BY_LINKEDIN, {
      linkedin_url: params.linkedin_url || '',
    });
  };

  const executiveBulk = function(file) {
    if (cfg.FEATURES.MOCK_API) {
      return mock.delay().then(function() { return {
        results: [mock.executive({ company_name: 'Mock Co A' }), mock.executive({ company_name: 'Mock Co B' })],
        total: 2, processed: 2, failed: 0, file_name: 'Bulk_Exec_Mock.xlsx', download_url: null,
      }; });
    }
    return postFormData(cfg.ENDPOINTS.EXEC_BULK, file);
  };

  const executiveBulkLinkedIn = function(linkedinUrls) {
    if (cfg.FEATURES.MOCK_API) {
      return mock.delay().then(function() {
        var r = Object.assign({}, mock.executive({}));
        r.total = linkedinUrls.length; r.processed = linkedinUrls.length; r.failed = 0;
        return r;
      });
    }
    return postJSON('/api/executive/bulk-linkedin', { linkedin_urls: linkedinUrls });
  };

  const healthCheck = function() {
    if (cfg.FEATURES.MOCK_API) {
      return new Promise(function(r) { setTimeout(function() { r({ status: 'ok', mock: true }); }, 300); });
    }
    return doFetch(cfg.ENDPOINTS.HEALTH);
  };

  /* ------------------------------------------------------------------
     ENDPOINT ROUTER
  ------------------------------------------------------------------ */
  const callEndpoint = function(endpoint, params, file) {
    file = file || null;
    var E = cfg.ENDPOINTS;
    switch (endpoint) {
      case E.COMPANY_SINGLE:         return companyOverviewSingle(params);
      case E.COMPANY_BY_WEBSITE:     return companyOverviewByWebsite(params);
      case E.COMPANY_BY_LINKEDIN:    return companyOverviewByLinkedIn(params);
      case E.COMPANY_BULK:           return companyOverviewBulk(file);
      case E.EXEC_SINGLE:            return executiveSingle(params);
      case E.EXEC_BY_LINKEDIN:       return executiveByLinkedIn(params);
      case E.EXEC_BULK:              return executiveBulk(file);
      case '/api/executive/bulk-linkedin':
        return executiveBulkLinkedIn((params && params.linkedin_urls) || []);
      default:
        return Promise.reject(new APIError('No handler for endpoint: ' + endpoint));
    }
  };

  return {
    companyOverviewSingle,
    companyOverviewByWebsite,
    companyOverviewByLinkedIn,
    companyOverviewBulk,
    executiveSingle,
    executiveByLinkedIn,
    executiveBulk,
    executiveBulkLinkedIn,
    healthCheck,
    callEndpoint,
    APIError,
    startElapsed,
    stopElapsed,
  };

})();