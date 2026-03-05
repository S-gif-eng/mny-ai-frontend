/**
 * ui.js — UI Controller
 * IntelPlatform v1.0
 *
 * Manages all DOM interactions:
 *   - Module switching (Company ↔ Executive)
 *   - Tab switching (Single ↔ Bulk)
 *   - Method chip switching (Name / Website / LinkedIn)
 *   - Toast notifications
 *   - Loading overlay
 *   - Results panel rendering
 *   - Upload zone drag-and-drop
 *   - Theme toggle
 *   - Form validation display
 *
 * Exposes window.UI for access from app.js and HTML inline handlers.
 */

window.UI = (() => {

  /* ------------------------------------------------------------------
     CACHED DOM REFERENCES
     Queried once at init to avoid repeated lookups.
  ------------------------------------------------------------------ */
  let dom = {};

  const init = () => {
    dom = {
      // Modules
      moduleCompany:   document.getElementById('module-company'),
      moduleExecutive: document.getElementById('module-executive'),
      navBtns:         document.querySelectorAll('.nav-btn'),

      // Results
      resultsSection: document.getElementById('results-section'),
      resultsTitle:   document.getElementById('results-title'),
      resultsCount:   document.getElementById('results-count'),
      resultsBody:    document.getElementById('results-body'),
      exportBtn:      document.getElementById('export-results'),
      closeResultsBtn:document.getElementById('close-results'),

      // Loading overlay
      loadingOverlay: document.getElementById('loading-overlay'),
      loadingMsg:     document.getElementById('loading-msg'),

      // Toast container
      toastContainer: document.getElementById('toast-container'),

      // Theme toggle
      themeToggle:    document.getElementById('themeToggle'),

      // API status
      apiStatus:      document.getElementById('apiStatus'),
    };
  };

  /* ------------------------------------------------------------------
     MODULE SWITCHING
  ------------------------------------------------------------------ */

  /** Switch between Company and Executive modules */
  const switchModule = (moduleName) => {
    const isCompany = moduleName === 'company';

    dom.moduleCompany.hidden   = !isCompany;
    dom.moduleExecutive.hidden = isCompany;

    dom.navBtns.forEach((btn) => {
      const active = btn.dataset.module === moduleName;
      btn.classList.toggle('nav-btn--active', active);
      btn.setAttribute('aria-pressed', active);
    });

    // Hide results when switching module
    hideResults();
  };

  /* ------------------------------------------------------------------
     TAB SWITCHING (Single / Bulk panels within a module)
  ------------------------------------------------------------------ */

  /**
   * Switch between panels (single/bulk) within a module.
   * @param {HTMLElement} clickedTab — the tab button that was clicked
   * @param {HTMLElement} moduleEl   — the parent module section
   */
  const switchTab = (clickedTab, moduleEl) => {
    const targetId = clickedTab.dataset.target;
    const targetPanel = document.getElementById(targetId);
    if (!targetPanel) return;

    // Update tab states
    moduleEl.querySelectorAll('.mode-tab').forEach((tab) => {
      const active = tab === clickedTab;
      tab.classList.toggle('mode-tab--active', active);
      tab.setAttribute('aria-selected', active);
    });

    // Update panel visibility
    moduleEl.querySelectorAll('.panel').forEach((panel) => {
      panel.classList.toggle('panel--active', panel === targetPanel);
    });

    // Hide results when switching tabs
    hideResults();
  };

  /* ------------------------------------------------------------------
     SEARCH METHOD CHIPS
  ------------------------------------------------------------------ */

  /**
   * Switch active search method (e.g. Name → Website → LinkedIn)
   * @param {HTMLElement} clickedChip
   * @param {HTMLElement} panelEl — parent panel element
   */
  const switchMethod = (clickedChip, panelEl) => {
    const targetFormId = clickedChip.dataset.form;
    const targetForm   = document.getElementById(targetFormId);
    if (!targetForm) return;

    // Update chip states
    panelEl.querySelectorAll('.method-chip').forEach((chip) => {
      chip.classList.toggle('method-chip--active', chip === clickedChip);
    });

    // Update form visibility
    panelEl.querySelectorAll('.search-form').forEach((form) => {
      form.classList.toggle('search-form--active', form === targetForm);
    });

    // Clear validation errors when switching method
    clearFormErrors(targetForm);
  };

  /* ------------------------------------------------------------------
     ACCORDION — Result Cards
  ------------------------------------------------------------------ */

  /** Toggle a result card open/closed */
  const toggleResultCard = (cardId) => {
    const card = document.getElementById(cardId);
    if (!card) return;
    const isOpen = card.classList.toggle('result-card--open');
    const header = card.querySelector('.result-card__header');
    if (header) header.setAttribute('aria-expanded', isOpen);

    // Re-render icons after DOM change
    requestAnimationFrame(() => lucide.createIcons());
  };

  /* ------------------------------------------------------------------
     RESULTS PANEL
  ------------------------------------------------------------------ */

  /**
   * Show skeleton loaders while waiting for API
   * @param {'company'|'executive'} type
   * @param {number} count — number of skeletons to show
   */
  const showResultsSkeleton = (type = 'company', count = 1) => {
    dom.resultsSection.hidden = false;
    dom.resultsTitle.textContent = type === 'company' ? 'Company Intelligence' : 'Executive Search';
    dom.resultsCount.textContent = '';
    dom.exportBtn.hidden = true;

    const skeletonFn = type === 'executive'
      ? Templates.skeletonExecCard
      : Templates.skeletonCard;

    dom.resultsBody.innerHTML = Array(count).fill(0).map(skeletonFn).join('');

    // Scroll results into view
    dom.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /**
   * Render final results into the results panel
   * @param {string} title
   * @param {string} html      — inner HTML to inject
   * @param {number} count     — result count for badge
   * @param {boolean} showExport
   */
  const renderResults = (title, html, count = 0, showExport = false) => {
    dom.resultsSection.hidden = false; // ensure section is visible

    dom.resultsTitle.textContent = title;
    dom.resultsCount.textContent = count > 0 ? `${count} result${count !== 1 ? 's' : ''}` : '';

    // Fix: must both remove the attribute AND set the property
    // because HTML `hidden` attribute takes precedence over property alone
    if (showExport) {
      dom.exportBtn.removeAttribute('hidden');
      dom.exportBtn.hidden = false;
    } else {
      dom.exportBtn.setAttribute('hidden', '');
      dom.exportBtn.hidden = true;
    }

    dom.resultsBody.innerHTML = html;

    // Re-initialise Lucide icons injected via innerHTML
    requestAnimationFrame(() => lucide.createIcons());
  };

  /** Hide and clear the results panel */
  const hideResults = () => {
    dom.resultsSection.hidden = true;
    dom.resultsBody.innerHTML = '';
  };

  /* ------------------------------------------------------------------
     LOADING OVERLAY
  ------------------------------------------------------------------ */

  const showLoading = (message = 'Processing your request...') => {
    dom.loadingMsg.textContent = message;
    dom.loadingOverlay.hidden  = false;
    dom.loadingOverlay.setAttribute('aria-hidden', 'false');
  };

  const hideLoading = () => {
    dom.loadingOverlay.hidden = true;
    dom.loadingOverlay.setAttribute('aria-hidden', 'true');
  };

  /* ------------------------------------------------------------------
     BUTTON LOADING STATE
  ------------------------------------------------------------------ */

  const setButtonLoading = (btn, isLoading) => {
    if (!btn) return;
    btn.classList.toggle('is-loading', isLoading);
    btn.disabled = isLoading;
  };

  /* ------------------------------------------------------------------
     FORM VALIDATION DISPLAY
  ------------------------------------------------------------------ */

  /** Mark a field as invalid and show error message */
  const showFieldError = (input, message) => {
    input.classList.add('field__input--error');
    const errEl = input.closest('.field')?.querySelector('.field__error');
    if (errEl) errEl.textContent = message;
  };

  /** Clear all field errors in a form */
  const clearFormErrors = (formEl) => {
    formEl.querySelectorAll('.field__input--error').forEach((el) => {
      el.classList.remove('field__input--error');
    });
    formEl.querySelectorAll('.field__error').forEach((el) => {
      el.textContent = '';
    });
  };

  /**
   * Run validation on a form and display errors.
   * @returns {boolean} true if form is valid
   */
  const validateAndShowErrors = (formEl) => {
    clearFormErrors(formEl);
    const { valid, errors } = Utils.validateForm(formEl);

    if (!valid) {
      Object.entries(errors).forEach(([name, msg]) => {
        const input = formEl.querySelector(`[name="${name}"], #${name}`);
        if (input) showFieldError(input, msg);
      });
    }

    return valid;
  };

  /* ------------------------------------------------------------------
     UPLOAD ZONE
  ------------------------------------------------------------------ */

  /**
   * Initialise drag-and-drop and click-to-browse for an upload zone.
   * @param {Object} options
   * @param {string} options.zoneId       — upload zone element id
   * @param {string} options.fileInputId  — hidden file input id
   * @param {string} options.browseId     — browse button id
   * @param {string} options.previewId    — preview container id
   * @param {string} options.submitId     — submit button id (to enable/disable)
   * @param {Function} options.onFile     — callback(file) when file selected
   */
  const initUploadZone = ({ zoneId, fileInputId, browseId, previewId, submitId, onFile }) => {
    const zone      = document.getElementById(zoneId);
    const fileInput = document.getElementById(fileInputId);
    const browseBtn = document.getElementById(browseId);
    const preview   = document.getElementById(previewId);
    const submitBtn = document.getElementById(submitId);

    if (!zone || !fileInput) return;

    const handleFile = (file) => {
      if (!file) return;

      // Validate file type
      if (!file.name.endsWith('.xlsx')) {
        showToast('Invalid file type', 'Only .xlsx files are supported', 'error');
        return;
      }

      // Show preview
      const filenameEl = preview.querySelector('.upload-zone__filename');
      if (filenameEl) {
        filenameEl.textContent = `${file.name} (${Utils.formatFileSize(file.size)})`;
      }
      zone.querySelector('.upload-zone__inner').hidden = true;
      preview.hidden = false;

      // Enable submit button
      if (submitBtn) submitBtn.disabled = false;

      // Callback
      if (typeof onFile === 'function') onFile(file);
    };

    // Click to browse
    browseBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });

    zone.addEventListener('click', () => fileInput.click());
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });

    fileInput.addEventListener('change', () => {
      if (fileInput.files[0]) handleFile(fileInput.files[0]);
    });

    // Remove file button
    preview.querySelector('.upload-zone__remove')?.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.value = '';
      preview.hidden = true;
      zone.querySelector('.upload-zone__inner').hidden = false;
      if (submitBtn) submitBtn.disabled = true;
    });

    // Drag and drop
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) {
        fileInput.files = e.dataTransfer.files;
        handleFile(file);
      }
    });
  };

  /* ------------------------------------------------------------------
     TOAST NOTIFICATIONS
  ------------------------------------------------------------------ */

  /**
   * Show a toast notification.
   * @param {string} title
   * @param {string} message
   * @param {'success'|'error'|'warning'|'info'} type
   */
  const showToast = (title, message = '', type = 'info') => {
    const iconMap = {
      success: 'check-circle-2',
      error:   'alert-circle',
      warning: 'alert-triangle',
      info:    'info',
    };

    const id   = Utils.uid();
    const html = /* html */ `
      <div class="toast toast--${type}" id="${id}" role="alert">
        <i data-lucide="${iconMap[type]}" class="toast__icon"></i>
        <div class="toast__body">
          <div class="toast__title">${Utils.escapeHtml(title)}</div>
          ${message ? `<div class="toast__msg">${Utils.escapeHtml(message)}</div>` : ''}
        </div>
        <button class="toast__close" aria-label="Dismiss notification">
          <i data-lucide="x"></i>
        </button>
      </div>
    `;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    const toast = wrapper.firstElementChild;

    dom.toastContainer.appendChild(toast);
    lucide.createIcons({ nodes: [toast] });

    // Close button
    toast.querySelector('.toast__close').addEventListener('click', () => dismissToast(id));

    // Auto-dismiss
    setTimeout(() => dismissToast(id), APP_CONFIG.UI.TOAST_DURATION_MS);
  };

  const dismissToast = (id) => {
    const toast = document.getElementById(id);
    if (!toast) return;
    toast.classList.add('toast--out');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  };

  /* ------------------------------------------------------------------
     API STATUS INDICATOR
  ------------------------------------------------------------------ */

  const setApiStatus = (status, text) => {
    if (!dom.apiStatus) return;
    dom.apiStatus.className = `status-pill status-pill--${status}`;
    dom.apiStatus.querySelector('.status-text').textContent = text;
  };

  /* ------------------------------------------------------------------
     THEME TOGGLE
  ------------------------------------------------------------------ */

  const initTheme = () => {
    const saved = localStorage.getItem('ip_theme') || 'dark';
    applyTheme(saved);

    dom.themeToggle?.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme;
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  };

  const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('ip_theme', theme);

    // Update icon
    const icon = dom.themeToggle?.querySelector('[data-lucide]');
    if (icon) {
      icon.setAttribute('data-lucide', theme === 'dark' ? 'sun' : 'moon');
      lucide.createIcons({ nodes: [dom.themeToggle] });
    }
  };

  /* ------------------------------------------------------------------
     PUBLIC API
  ------------------------------------------------------------------ */
  return {
    init,
    switchModule,
    switchTab,
    switchMethod,
    toggleResultCard,
    showResultsSkeleton,
    renderResults,
    hideResults,
    showLoading,
    hideLoading,
    setButtonLoading,
    showFieldError,
    clearFormErrors,
    validateAndShowErrors,
    initUploadZone,
    showToast,
    setApiStatus,
    initTheme,
  };

})();