/**
 * app.js — Application Bootstrap & Event Wiring
 * IntelPlatform v1.3
 *
 * CHANGES from v1.2:
 *  - Executive CSV export now includes ALL 14 fields:
 *    Name, Designation, Company, Territory, LinkedIn URL, About,
 *    Work Experience, Education, Licences/Certifications,
 *    Other Organisations, Achievements, LinkedIn Posts Summary,
 *    LinkedIn Posts Insights, LinkedIn Comments Insights,
 *    LinkedIn Reactions Insights
 *  - Loading overlay subtitle updated to match real backend timeout (4 min)
 */

(async () => {

  /* ------------------------------------------------------------------
     STATE
  ------------------------------------------------------------------ */
  let currentResultsData = null;
  let currentResultsType = null;
  let currentResultsMode = null;
  let companyBulkFile    = null;
  let execBulkFile       = null;

  /* ------------------------------------------------------------------
     1. BOOT
  ------------------------------------------------------------------ */
  UI.init();
  UI.initTheme();
  lucide.createIcons();

  /* ------------------------------------------------------------------
     2. HEALTH CHECK
  ------------------------------------------------------------------ */
  if (APP_CONFIG.FEATURES.HEALTH_CHECK) {
    try {
      UI.setApiStatus('loading', 'Connecting...');
      const h = await API.healthCheck();
      UI.setApiStatus('', (h.mock || APP_CONFIG.FEATURES.MOCK_API) ? 'Mock Mode' : 'Connected');
    } catch {
      UI.setApiStatus('error', 'Offline');
    }
  }

  /* ------------------------------------------------------------------
     3. NAVIGATION
  ------------------------------------------------------------------ */
  document.querySelectorAll('.nav-btn[data-module]').forEach((btn) => {
    btn.addEventListener('click', () => UI.switchModule(btn.dataset.module));
  });

  /* ------------------------------------------------------------------
     4. MODE TABS
  ------------------------------------------------------------------ */
  document.querySelectorAll('.mode-tab[data-target]').forEach((tab) => {
    tab.addEventListener('click', () => {
      UI.switchTab(tab, tab.closest('.module'));
    });
  });

  /* ------------------------------------------------------------------
     5. METHOD CHIPS
  ------------------------------------------------------------------ */
  document.querySelectorAll('.method-chip[data-form]').forEach((chip) => {
    chip.addEventListener('click', () => {
      UI.switchMethod(chip, chip.closest('.panel'));
    });
  });

  /* ------------------------------------------------------------------
     6. CLOSE RESULTS
  ------------------------------------------------------------------ */
  document.getElementById('close-results')?.addEventListener('click', () => {
    UI.hideResults();
    currentResultsData = currentResultsType = currentResultsMode = null;
  });

  /* ------------------------------------------------------------------
     7. EXPORT BUTTON
  ------------------------------------------------------------------ */
  const exportBtn = document.getElementById('export-results');
  exportBtn?.addEventListener('click', handleExport);

  function handleExport() {
    if (!currentResultsData) {
      UI.showToast('Nothing to export', 'Run a search first', 'warning');
      return;
    }

    try {
      let csvRows = [];
      let fileName = 'IntelPlatform_Export.csv';

      /* ---- COMPANY EXPORT ---- */
      if (currentResultsType === 'company') {
        const records = currentResultsMode === 'bulk'
          ? (currentResultsData.results || [])
          : [currentResultsData];

        const fieldKeySet = new Set();
        records.forEach((r) =>
          Object.keys(r.fields || {}).forEach((k) => fieldKeySet.add(k))
        );
        const fieldKeys = [...fieldKeySet];

        csvRows.push([
          'Company', 'Territory', 'Confidence (%)',
          'Confidence Reason', 'Fields Populated', 'Total Fields',
          ...fieldKeys,
        ].map(q));

        records.forEach((r) => {
          csvRows.push([
            r.company            || '',
            r.territory          || '',
            r.overall_confidence != null ? Math.round(r.overall_confidence * 100) : '',
            r.confidence_reason  || '',
            r.fields_populated   ?? '',
            r.total_fields       ?? '',
            ...fieldKeys.map((k) => r.fields?.[k]?.value ?? r.fields?.[k] ?? 'Not available'),
          ].map(q));
        });

        fileName = currentResultsMode === 'bulk'
          ? 'IntelPlatform_Bulk_Company_Export.csv'
          : `IntelPlatform_${(currentResultsData.company || 'Company').replace(/\s+/g, '_')}_Export.csv`;

      /* ---- EXECUTIVE EXPORT — all 14 fields ---- */
      } else if (currentResultsType === 'executive') {
        const allExecs = currentResultsMode === 'bulk'
          ? (currentResultsData.results || []).flatMap((r) => r.executives || [])
          : (currentResultsData.executives || []);

        // Header — all 14 output columns
        csvRows.push([
          'Name',
          'Designation',
          'Company',
          'Territory',
          'LinkedIn URL',
          'About',
          'Work Experience',
          'Education',
          'Licences / Certifications',
          'Other Organisations',
          'Achievements',
          'LinkedIn Posts Summary',
          'LinkedIn Posts Insights',
          'LinkedIn Comments Insights',
          'LinkedIn Reactions Insights',
        ].map(q));

        allExecs.forEach((e) => {
          csvRows.push([
            e.executive_name              || '',
            e.designation                 || e.job_title || '',
            e.company                     || '',
            e.territory                   || '',
            e.linkedin_link               || e.linkedin_url || '',
            e.about                       || '',
            e.work_experience             || '',
            e.education                   || '',
            e.licenses_certifications     || '',
            e.other_organisations         || '',
            e.achievements                || '',
            e.linkedin_posts_summary      || '',
            e.linkedin_posts_insights     || '',
            e.linkedin_comments_insights  || '',
            e.linkedin_reactions_insights || '',
          ].map(q));
        });

        fileName = currentResultsMode === 'bulk'
          ? 'IntelPlatform_Bulk_Executive_Export.csv'
          : 'IntelPlatform_Executive_Export.csv';
      }

      if (csvRows.length <= 1) {
        UI.showToast('No data to export', 'The result set is empty', 'warning');
        return;
      }

      const csv  = '\uFEFF' + csvRows.map((row) => row.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url  = URL.createObjectURL(blob);
      const a    = Object.assign(document.createElement('a'), { href: url, download: fileName });
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      UI.showToast('Exported', fileName, 'success');

    } catch (err) {
      console.error('[Export]', err);
      UI.showToast('Export failed', err.message, 'error');
    }
  }

  const q = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  /* ------------------------------------------------------------------
     8. TEMPLATE DOWNLOADS
  ------------------------------------------------------------------ */
  document.getElementById('download-company-template')?.addEventListener('click', () => {
    Utils.downloadCsvTemplate(APP_CONFIG.TEMPLATES.COMPANY, 'IntelPlatform_Company_Template.csv');
    UI.showToast('Template downloaded', 'Fill in and upload for bulk search', 'success');
  });

  document.getElementById('download-exec-template')?.addEventListener('click', () => {
    Utils.downloadCsvTemplate(APP_CONFIG.TEMPLATES.EXECUTIVE, 'IntelPlatform_Executive_Template.csv');
    UI.showToast('Template downloaded', 'Fill in and upload for bulk search', 'success');
  });

  /* ------------------------------------------------------------------
     9. UPLOAD ZONES
  ------------------------------------------------------------------ */
  UI.initUploadZone({
    zoneId:      'company-upload-zone',
    fileInputId: 'company-bulk-file',
    browseId:    'company-browse-btn',
    previewId:   'company-file-preview',
    submitId:    'company-bulk-submit',
    onFile:      (file) => { companyBulkFile = file; },
  });

  UI.initUploadZone({
    zoneId:      'exec-upload-zone',
    fileInputId: 'exec-bulk-file',
    browseId:    'exec-browse-btn',
    previewId:   'exec-file-preview',
    submitId:    'exec-bulk-submit',
    onFile:      (file) => { execBulkFile = file; },
  });

  /* ------------------------------------------------------------------
     10. KEYBOARD — accordion cards
  ------------------------------------------------------------------ */
  document.addEventListener('keydown', (e) => {
    const header = e.target.closest('.result-card__header');
    if (header && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      UI.toggleResultCard(header.closest('.result-card')?.id);
    }
  });

  /* ------------------------------------------------------------------
     HELPERS — response normalisation
  ------------------------------------------------------------------ */

  const normaliseCompanyResult = (data) => {
    if (!data) return data;
    if (data.fields && typeof data.fields === 'object') {
      const sampleVal = Object.values(data.fields)[0];
      if (sampleVal && typeof sampleVal === 'object' && 'value' in sampleVal) return data;
      const wrapped = {};
      Object.entries(data.fields).forEach(([k, v]) => {
        wrapped[k] = { value: String(v ?? ''), confidence: 1 };
      });
      return { ...data, fields: wrapped };
    }
    const META_KEYS = new Set([
      'company','territory','overall_confidence','confidence_reason',
      'fields_populated','total_fields','file_name','download_url',
      'status','message','error',
    ]);
    const fields = {};
    Object.entries(data).forEach(([k, v]) => {
      if (!META_KEYS.has(k) && typeof v !== 'object') {
        fields[k] = { value: String(v ?? ''), confidence: 1 };
      }
    });
    return { ...data, fields };
  };

  const normaliseExecutiveResult = (data) => {
    if (!data) return data;
    if (Array.isArray(data.executives)) return data;
    if (data.executive_name || data.name) {
      return { executives: [data], file_name: data.file_name, download_url: data.download_url };
    }
    if (Array.isArray(data.data)) return { ...data, executives: data.data };
    if (Array.isArray(data.results) && data.results[0]?.executive_name) {
      return { ...data, executives: data.results };
    }
    return { ...data, executives: [] };
  };

  /* ------------------------------------------------------------------
     HELPER — open all cards, re-init icons, scroll to results
  ------------------------------------------------------------------ */
  const finalise = () => {
    requestAnimationFrame(() => {
      document.querySelectorAll('.result-card').forEach((card) => {
        card.classList.add('result-card--open');
        card.querySelector('.result-card__header')?.setAttribute('aria-expanded', 'true');
      });
      lucide.createIcons();
      document.getElementById('results-section')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  /* ------------------------------------------------------------------
     11. FORM HANDLERS
  ------------------------------------------------------------------ */

  const handleCompanySingle = async (formEl) => {
    if (!UI.validateAndShowErrors(formEl)) return;
    const endpoint  = formEl.dataset.endpoint;
    const submitBtn = formEl.querySelector('[type="submit"]');
    const params    = Utils.formDataToObject(new FormData(formEl));

    UI.showResultsSkeleton('company', 1);
    UI.setButtonLoading(submitBtn, true);

    try {
      const raw  = await API.callEndpoint(endpoint, params);
      const data = normaliseCompanyResult(raw);
      const cardId = `co-${Utils.uid()}`;

      currentResultsData = data;
      currentResultsType = 'company';
      currentResultsMode = 'single';

      UI.renderResults('Company Intelligence', Templates.companyCard(data, cardId), 1, true);
      finalise();
      UI.showToast('Research complete',
        `${data.fields_populated ?? Object.keys(data.fields || {}).length} fields populated`,
        'success');

    } catch (err) {
      console.error('[Company Single]', err);
      UI.renderResults('Company Intelligence', Templates.errorState(err.message), 0, false);
      UI.showToast('Search failed', err.message, 'error');
    } finally {
      UI.setButtonLoading(submitBtn, false);
    }
  };

  const handleCompanyBulk = async (formEl) => {
    if (!companyBulkFile) {
      UI.showToast('No file selected', 'Please upload an Excel file (.xlsx) first', 'warning');
      return;
    }
    const submitBtn = formEl.querySelector('[type="submit"]');
    UI.showResultsSkeleton('company', 3);
    UI.setButtonLoading(submitBtn, true);

    try {
      const data = await API.companyOverviewBulk(companyBulkFile);
      if (Array.isArray(data.results)) data.results = data.results.map(normaliseCompanyResult);
      const count = data.results?.length ?? data.total ?? 0;

      currentResultsData = data;
      currentResultsType = 'company';
      currentResultsMode = 'bulk';

      UI.renderResults('Bulk Company Intelligence', Templates.bulkCompanyResults(data), count, true);
      finalise();
      UI.showToast('Bulk search complete', `${data.processed ?? count} companies processed`, 'success');

    } catch (err) {
      console.error('[Company Bulk]', err);
      UI.renderResults('Bulk Company Intelligence', Templates.errorState(err.message), 0, false);
      UI.showToast('Bulk search failed', err.message, 'error');
    } finally {
      UI.setButtonLoading(submitBtn, false);
    }
  };

  const handleExecutiveSingle = async (formEl) => {
    if (!UI.validateAndShowErrors(formEl)) return;
    const endpoint  = formEl.dataset.endpoint;
    const submitBtn = formEl.querySelector('[type="submit"]');
    const params    = Utils.formDataToObject(new FormData(formEl));

    UI.showResultsSkeleton('executive', 2);
    UI.setButtonLoading(submitBtn, true);

    try {
      const raw  = await API.callEndpoint(endpoint, params);
      const data = normaliseExecutiveResult(raw);
      const count = data.executives?.length ?? 0;

      currentResultsData = data;
      currentResultsType = 'executive';
      currentResultsMode = 'single';

      UI.renderResults('Executive Search Results', Templates.executiveResults(data), count, true);
      finalise();
      UI.showToast('Search complete', `Found ${count} executive${count !== 1 ? 's' : ''}`, 'success');

    } catch (err) {
      console.error('[Exec Single]', err);
      UI.renderResults('Executive Search Results', Templates.errorState(err.message), 0, false);
      UI.showToast('Search failed', err.message, 'error');
    } finally {
      UI.setButtonLoading(submitBtn, false);
    }
  };

  const handleExecutiveBulk = async (formEl) => {
    if (!execBulkFile) {
      UI.showToast('No file selected', 'Please upload an Excel file (.xlsx) first', 'warning');
      return;
    }
    const submitBtn = formEl.querySelector('[type="submit"]');
    UI.showResultsSkeleton('executive', 3);
    UI.setButtonLoading(submitBtn, true);

    try {
      const data = await API.executiveBulk(execBulkFile);
      if (Array.isArray(data.results)) data.results = data.results.map(normaliseExecutiveResult);
      const total = data.total
        ?? data.results?.reduce((s, r) => s + (r.executives?.length ?? 0), 0)
        ?? 0;

      currentResultsData = data;
      currentResultsType = 'executive';
      currentResultsMode = 'bulk';

      UI.renderResults('Bulk Executive Search', Templates.bulkExecutiveResults(data), total, true);
      finalise();
      UI.showToast('Bulk search complete', `${data.processed ?? total} executives processed`, 'success');

    } catch (err) {
      console.error('[Exec Bulk]', err);
      UI.renderResults('Bulk Executive Search', Templates.errorState(err.message), 0, false);
      UI.showToast('Bulk search failed', err.message, 'error');
    } finally {
      UI.setButtonLoading(submitBtn, false);
    }
  };

  const handleExecLinkedInBulk = async (formEl) => {
    if (!UI.validateAndShowErrors(formEl)) return;

    const textarea = formEl.querySelector('#exec-linkedin-list');
    const rawText  = textarea?.value || '';
    const urls = rawText
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && l.toLowerCase().includes('linkedin.com/in/'));

    if (urls.length === 0) {
      UI.showFieldError(textarea, 'Please enter at least one valid LinkedIn profile URL');
      return;
    }
    if (urls.length > 50) {
      UI.showFieldError(textarea, `Too many URLs — maximum 50 allowed, you have ${urls.length}`);
      return;
    }

    const submitBtn = formEl.querySelector('[type="submit"]');
    UI.showResultsSkeleton('executive', Math.min(urls.length, 3));
    UI.setButtonLoading(submitBtn, true);

    try {
      const raw  = await API.callEndpoint('/api/executive/bulk-linkedin', { linkedin_urls: urls });
      const data = normaliseExecutiveResult(raw);
      const count = data.executives?.length ?? 0;

      currentResultsData = data;
      currentResultsType = 'executive';
      currentResultsMode = 'bulk';

      UI.renderResults(
        `LinkedIn Bulk Results — ${urls.length} URLs`,
        Templates.executiveResults(data),
        count,
        true
      );
      finalise();
      UI.showToast('Search complete', `Found ${count} executive${count !== 1 ? 's' : ''} from ${urls.length} URLs`, 'success');

    } catch (err) {
      console.error('[Exec LinkedIn Bulk]', err);
      UI.renderResults('LinkedIn Bulk Results', Templates.errorState(err.message), 0, false);
      UI.showToast('Search failed', err.message, 'error');
    } finally {
      UI.setButtonLoading(submitBtn, false);
    }
  };

  /* ------------------------------------------------------------------
     12. WIRE SUBMIT LISTENERS
  ------------------------------------------------------------------ */
  ['company-name-form', 'company-website-form', 'company-linkedin-form'].forEach((id) => {
    document.getElementById(id)?.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCompanySingle(e.target);
    });
  });

  document.getElementById('company-bulk-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleCompanyBulk(e.target);
  });

  ['exec-name-form', 'exec-linkedin-form'].forEach((id) => {
    document.getElementById(id)?.addEventListener('submit', (e) => {
      e.preventDefault();
      handleExecutiveSingle(e.target);
    });
  });

  document.getElementById('exec-bulk-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleExecutiveBulk(e.target);
  });

  document.getElementById('exec-linkedin-bulk-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleExecLinkedInBulk(e.target);
  });

  /* ------------------------------------------------------------------
     13. INLINE ERROR CLEARING
  ------------------------------------------------------------------ */
  document.querySelectorAll('.field__input').forEach((input) => {
    input.addEventListener('input', () => {
      input.classList.remove('field__input--error');
      const errEl = input.closest('.field')?.querySelector('.field__error');
      if (errEl) errEl.textContent = '';
    });
  });

  /* ------------------------------------------------------------------
     14. FORM RESET
  ------------------------------------------------------------------ */
  document.querySelectorAll('form').forEach((form) => {
    form.addEventListener('reset', () => {
      UI.clearFormErrors(form);
      if (form.id === 'company-bulk-form') companyBulkFile = null;
      if (form.id === 'exec-bulk-form')    execBulkFile    = null;
    });
  });

  /* ------------------------------------------------------------------
     15. DEV BANNER
  ------------------------------------------------------------------ */
  console.log('%cIntelPlatform v1.3', 'color:#00d4ff;font-size:16px;font-weight:800');
  console.log(
    `%cBackend: ${APP_CONFIG.FEATURES.MOCK_API ? 'MOCK (set MOCK_API:false in config.js)' : APP_CONFIG.BASE_URL || 'same-origin'}`,
    'color:#7a96b8;font-size:12px'
  );

})();