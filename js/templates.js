/**
 * templates.js — HTML Result Rendering Templates
 * IntelPlatform v2.0
 *
 * UPDATED: executiveCard() now renders ALL 14 profile fields:
 *   executive_name, designation, company, territory, linkedin_link,
 *   about, work_experience, education, licenses_certifications,
 *   other_organisations, achievements,
 *   linkedin_posts_summary, linkedin_posts_insights,
 *   linkedin_comments_insights, linkedin_reactions_insights
 */

window.Templates = (() => {

  const { formatConfidence, confidenceClass, escapeHtml, getInitials, truncate, labelFromKey } = Utils;
  const { CONFIDENCE_HIGH, CONFIDENCE_MED } = APP_CONFIG.UI;

  /* ------------------------------------------------------------------
     SENTINEL — treat these responses as "no data"
  ------------------------------------------------------------------ */
  const SENTINEL_RX = /^(not publicly (available|disclosed)|not available|n\/a|none|not found|not specified)$/i;

  const hasVal = (v) => {
    const s = (v == null ? '' : String(v)).trim();
    return s.length > 0 && !SENTINEL_RX.test(s);
  };

  /* ------------------------------------------------------------------
     SKELETON LOADERS
  ------------------------------------------------------------------ */

  const skeletonCard = () => /* html */`
    <div class="result-card" aria-busy="true">
      <div class="result-card__header">
        <div style="flex:1">
          <div class="skeleton skeleton-line skeleton-line--lg" style="margin-bottom:8px"></div>
          <div class="skeleton skeleton-line skeleton-line--sm"></div>
        </div>
      </div>
      <div class="result-card__body" style="display:block;padding:24px">
        <div class="skeleton skeleton-line skeleton-line--full" style="margin-bottom:12px"></div>
        <div class="skeleton skeleton-line skeleton-line--md" style="margin-bottom:12px"></div>
        <div class="skeleton skeleton-line skeleton-line--sm"></div>
      </div>
    </div>`;

  const skeletonExecCard = () => /* html */`
    <div class="exec-profile-card" aria-busy="true" style="padding:28px">
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:24px">
        <div class="skeleton" style="width:52px;height:52px;border-radius:50%;flex-shrink:0"></div>
        <div style="flex:1">
          <div class="skeleton skeleton-line skeleton-line--lg" style="margin-bottom:8px"></div>
          <div class="skeleton skeleton-line skeleton-line--sm"></div>
        </div>
      </div>
      <div class="skeleton skeleton-line skeleton-line--full" style="margin-bottom:10px"></div>
      <div class="skeleton skeleton-line skeleton-line--md"   style="margin-bottom:10px"></div>
      <div class="skeleton skeleton-line skeleton-line--full" style="margin-bottom:10px"></div>
      <div class="skeleton skeleton-line skeleton-line--sm"></div>
    </div>`;

  /* ------------------------------------------------------------------
     COMPANY RESULT CARD  (unchanged)
  ------------------------------------------------------------------ */

  const companyCard = (data, cardId) => {
    const conf      = data.overall_confidence ?? 0;
    const confPct   = formatConfidence(conf);
    const confClass = confidenceClass(conf);
    const fields    = data.fields || {};

    const priorityKeys = [
      'About Company','Vision & Mission','History','Executive Team',
      'Contact Details','Email ID','Company LinkedIn Link','Website Link',
      'Client Business (Core Offering)','Company Latest News',
      'Technology & Digital Infrastructure','Brand Equity & Market Reputation',
      'Geographic Market Presence - Territory 1','Geographic Market Presence - Territory 2',
      'Partnerships','Business Model','Data Maturity',
    ];

    const renderField = (key, fieldData) => {
      if (!fieldData) return '';
      const val   = fieldData.value || '';
      const isNA  = !val || val.toLowerCase().includes('not available');
      const isUrl = val.startsWith('http');
      const displayVal = isUrl
        ? `<a href="${escapeHtml(val)}" target="_blank" rel="noopener noreferrer">${escapeHtml(val)}</a>`
        : escapeHtml(val);
      return /* html */`
        <div class="field-item">
          <div class="field-item__key">${escapeHtml(labelFromKey(key))}</div>
          <div class="field-item__val ${isNA ? 'not-available' : ''}">${displayVal || '<em>Not available</em>'}</div>
        </div>`;
    };

    const priorityFieldsHtml  = priorityKeys.map(k => renderField(k, fields[k])).join('');
    const remainingKeys        = Object.keys(fields).filter(k => !priorityKeys.includes(k));
    const remainingFieldsHtml  = remainingKeys.map(k => renderField(k, fields[k])).join('');

    const downloadHtml = data.download_url
      ? `<a href="${escapeHtml(data.download_url)}" target="_blank" rel="noopener noreferrer"
             class="result-download-btn">
           <i data-lucide="download"></i>
           Download Excel Report — ${escapeHtml(data.file_name || 'report.xlsx')}
         </a>` : '';

    return /* html */`
      <div class="result-card" id="${cardId}" data-type="company">
        <div class="result-card__header" role="button" tabindex="0"
             aria-expanded="true" aria-controls="${cardId}-body"
             onclick="UI.toggleResultCard('${cardId}')">
          <div>
            <div class="result-card__company">${escapeHtml(data.company || 'Unknown Company')}</div>
          </div>
          <div class="result-card__meta">
            <span class="meta-badge meta-badge--territory">
              <i data-lucide="map-pin" style="width:12px;height:12px"></i>
              ${escapeHtml(data.territory || 'N/A')}
            </span>
            <span class="meta-badge meta-badge--confidence ${confClass}">${confPct} confidence</span>
            <span class="meta-badge meta-badge--territory">
              ${data.fields_populated ?? '?'}/${data.total_fields ?? '?'} fields
            </span>
          </div>
          <div class="result-card__chevron"><i data-lucide="chevron-down"></i></div>
        </div>

        <div class="result-card__body" id="${cardId}-body">
          <div class="confidence-bar-wrap">
            <p>
              <span>Research Confidence</span>
              <span style="font-weight:600;color:var(--text-primary)">${confPct}</span>
            </p>
            <div class="confidence-bar">
              <div class="confidence-bar__fill" style="width:${confPct}"></div>
            </div>
            ${data.confidence_reason
              ? `<p style="margin-top:8px;font-size:0.8rem;color:var(--text-muted)">${escapeHtml(data.confidence_reason)}</p>`
              : ''}
          </div>
          <div class="section-divider">
            <span class="section-divider__label">Key Intelligence</span>
            <div class="section-divider__line"></div>
          </div>
          <div class="fields-grid stagger-children">${priorityFieldsHtml}</div>
          ${remainingKeys.length ? `
            <div class="section-divider" style="margin-top:32px">
              <span class="section-divider__label">Additional Fields</span>
              <div class="section-divider__line"></div>
            </div>
            <div class="fields-grid stagger-children">${remainingFieldsHtml}</div>` : ''}
          ${downloadHtml}
        </div>
      </div>`;
  };

  /* ------------------------------------------------------------------
     EXECUTIVE PROFILE CARD — FULL REWRITE (all 14 fields)
  ------------------------------------------------------------------ */

  /**
   * Renders a single labelled row in the profile table.
   * pass multiline=true to preserve line breaks (white-space: pre-wrap).
   */
  const _row = (label, value, multiline = false) => {
    if (!hasVal(value)) return '';
    const v = escapeHtml(String(value).trim());
    return /* html */`
      <div class="ep-row">
        <div class="ep-row__label">${escapeHtml(label)}</div>
        <div class="ep-row__value${multiline ? ' ep-row__value--pre' : ''}">${v}</div>
      </div>`;
  };

  /** LinkedIn URL row — rendered as a real clickable link */
  const _liRow = (url) => {
    if (!url) return '';
    const u = escapeHtml(url.trim());
    return /* html */`
      <div class="ep-row">
        <div class="ep-row__label">LinkedIn</div>
        <div class="ep-row__value">
          <a href="${u}" target="_blank" rel="noopener noreferrer" class="ep-li-link">
            <i data-lucide="linkedin"></i>${u}
          </a>
        </div>
      </div>`;
  };

  /** Thin labelled divider between sections */
  const _divider = (label) => /* html */`
    <div class="ep-section-divider">
      <span class="ep-section-divider__label">${escapeHtml(label)}</span>
      <div class="ep-section-divider__line"></div>
    </div>`;

  /**
   * Full executive profile card.
   * @param {Object} exec  – single executive object from API
   * @param {number} index – card position (used for stagger delay)
   */
  const executiveCard = (exec, index) => {
    const name      = (exec.executive_name || 'Unknown Executive').trim();
    const title     = (exec.designation || exec.job_title || '').trim();
    const company   = (exec.company   || '').trim();
    const territory = (exec.territory || '').trim();
    const liUrl     = (exec.linkedin_link || exec.linkedin_url || '').trim();

    // Avatar initials (up to 2 letters)
    const initials = name.split(' ').filter(Boolean).slice(0, 2)
                         .map(w => w[0].toUpperCase()).join('');

    // Activity — only render the section if at least one field has real data
    const hasSummary   = hasVal(exec.linkedin_posts_summary);
    const hasPosts     = hasVal(exec.linkedin_posts_insights);
    const hasComments  = hasVal(exec.linkedin_comments_insights);
    const hasReactions = hasVal(exec.linkedin_reactions_insights);
    const hasActivity  = hasSummary || hasPosts || hasComments || hasReactions;

    const activityHtml = hasActivity ? /* html */`
      ${_divider('LinkedIn Activity')}
      ${hasSummary ? /* html */`
        <div class="ep-row">
          <div class="ep-row__label">Summary</div>
          <div class="ep-row__value ep-row__value--pre">${escapeHtml(String(exec.linkedin_posts_summary).trim())}</div>
        </div>` : ''}
      ${(hasPosts || hasComments || hasReactions) ? /* html */`
        <details class="ep-activity-details">
          <summary>Show detailed activity breakdown</summary>
          <div class="ep-activity-details__body">
            ${hasPosts ? /* html */`
              <div class="ep-activity-item">
                <div class="ep-activity-item__label"><i data-lucide="file-text"></i> Posts</div>
                <div class="ep-activity-item__val">${escapeHtml(String(exec.linkedin_posts_insights).trim())}</div>
              </div>` : ''}
            ${hasComments ? /* html */`
              <div class="ep-activity-item">
                <div class="ep-activity-item__label"><i data-lucide="message-square"></i> Comments</div>
                <div class="ep-activity-item__val">${escapeHtml(String(exec.linkedin_comments_insights).trim())}</div>
              </div>` : ''}
            ${hasReactions ? /* html */`
              <div class="ep-activity-item">
                <div class="ep-activity-item__label"><i data-lucide="heart"></i> Reactions</div>
                <div class="ep-activity-item__val">${escapeHtml(String(exec.linkedin_reactions_insights).trim())}</div>
              </div>` : ''}
          </div>
        </details>` : ''}` : '';

    return /* html */`
      <div class="exec-profile-card" style="animation-delay:${index * 80}ms">

        <!-- ── Header ── -->
        <div class="ep-header">
          <div class="ep-avatar" aria-hidden="true">${escapeHtml(initials)}</div>
          <div class="ep-header__text">
            <h3 class="ep-name">${escapeHtml(name)}</h3>
            ${title ? `<p class="ep-title">${escapeHtml(title)}</p>` : ''}
            <div class="ep-tags">
              ${company   ? `<span class="ep-tag ep-tag--company"><i data-lucide="building-2"></i>${escapeHtml(company)}</span>`   : ''}
              ${territory ? `<span class="ep-tag ep-tag--territory"><i data-lucide="map-pin"></i>${escapeHtml(territory)}</span>` : ''}
            </div>
          </div>
          ${liUrl ? `
            <a href="${escapeHtml(liUrl)}" target="_blank" rel="noopener noreferrer"
               class="ep-li-btn" title="Open LinkedIn Profile">
              <i data-lucide="linkedin"></i><span>LinkedIn</span>
            </a>` : ''}
        </div>

        <!-- ── Body: all profile fields ── -->
        <div class="ep-body">

          ${_liRow(liUrl)}
          ${_row('About', exec.about, true)}

          ${hasVal(exec.work_experience) ? `
            ${_divider('Work Experience')}
            <div class="ep-row ep-row--full">
              <div class="ep-row__value ep-row__value--pre">${escapeHtml(String(exec.work_experience).trim())}</div>
            </div>` : ''}

          ${hasVal(exec.education) ? `
            ${_divider('Education')}
            <div class="ep-row ep-row--full">
              <div class="ep-row__value ep-row__value--pre">${escapeHtml(String(exec.education).trim())}</div>
            </div>` : ''}

          ${hasVal(exec.licenses_certifications) ? `
            ${_divider('Licences & Certifications')}
            <div class="ep-row ep-row--full">
              <div class="ep-row__value ep-row__value--pre">${escapeHtml(String(exec.licenses_certifications).trim())}</div>
            </div>` : ''}

          ${hasVal(exec.other_organisations) ? `
            ${_divider('Other Organisations')}
            <div class="ep-row ep-row--full">
              <div class="ep-row__value ep-row__value--pre">${escapeHtml(String(exec.other_organisations).trim())}</div>
            </div>` : ''}

          ${hasVal(exec.achievements) ? `
            ${_divider('Achievements')}
            <div class="ep-row ep-row--full">
              <div class="ep-row__value ep-row__value--pre">${escapeHtml(String(exec.achievements).trim())}</div>
            </div>` : ''}

          ${activityHtml}

        </div>
      </div>`;
  };

  /* ------------------------------------------------------------------
     EXECUTIVE SEARCH RESULTS WRAPPER
  ------------------------------------------------------------------ */

  const executiveResults = (data) => {
    const execs = data.executives || [];
    if (!execs.length) return emptyState('No executives found', 'users');

    const cards = execs.map((e, i) => executiveCard(e, i)).join('');

    const downloadHtml = data.download_url
      ? `<a href="${escapeHtml(data.download_url)}" target="_blank" rel="noopener noreferrer"
             class="result-download-btn" style="margin-top:24px">
           <i data-lucide="download"></i>
           Download Executive Report — ${escapeHtml(data.file_name || 'report.xlsx')}
         </a>` : '';

    return `<div class="stagger-children">${cards}${downloadHtml}</div>`;
  };

  /* ------------------------------------------------------------------
     BULK COMPANY RESULTS WRAPPER  (unchanged)
  ------------------------------------------------------------------ */

  const bulkCompanyResults = (data) => {
    const results = data.results || [];
    if (!results.length) return emptyState('No company results returned', 'building-2');

    const summaryHtml = `
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:24px;
                  padding:16px 20px;background:var(--bg-elevated);
                  border:1px solid var(--border-base);border-radius:var(--radius-md)">
        <span style="font-size:0.8125rem;color:var(--text-secondary)">
          Total: <strong style="color:var(--text-primary)">${data.total ?? results.length}</strong>
        </span>
        <span style="font-size:0.8125rem;color:var(--text-secondary)">
          Processed: <strong style="color:var(--color-success)">${data.processed ?? results.length}</strong>
        </span>
        ${data.failed ? `<span style="font-size:0.8125rem;color:var(--text-secondary)">Failed: <strong style="color:var(--color-error)">${data.failed}</strong></span>` : ''}
        ${data.file_name ? `<span style="font-size:0.8125rem;color:var(--text-muted);margin-left:auto">${escapeHtml(data.file_name)}</span>` : ''}
      </div>`;

    const cards = results.map((r, i) => companyCard(r, `company-bulk-card-${i}-${Date.now()}`)).join('');
    return summaryHtml + cards;
  };

  /* ------------------------------------------------------------------
     BULK EXECUTIVE RESULTS WRAPPER
  ------------------------------------------------------------------ */

  const bulkExecutiveResults = (data) => {
    const allResults = data.results || [];
    if (!allResults.length) return emptyState('No executive results returned', 'users');

    const allExecs = allResults.flatMap(r => r.executives || []);
    if (!allExecs.length) return emptyState('No executives found in results', 'users');

    const summaryHtml = `
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:24px;
                  padding:16px 20px;background:var(--bg-elevated);
                  border:1px solid var(--border-base);border-radius:var(--radius-md)">
        <span style="font-size:0.8125rem;color:var(--text-secondary)">
          Total executives: <strong style="color:var(--text-primary)">${allExecs.length}</strong>
        </span>
        <span style="font-size:0.8125rem;color:var(--text-secondary)">
          Companies searched: <strong style="color:var(--color-success)">${allResults.length}</strong>
        </span>
        ${data.file_name ? `<span style="font-size:0.8125rem;color:var(--text-muted);margin-left:auto">${escapeHtml(data.file_name)}</span>` : ''}
      </div>`;

    const cards = allExecs.map((e, i) => executiveCard(e, i)).join('');

    const downloadHtml = data.download_url
      ? `<a href="${escapeHtml(data.download_url)}" target="_blank" rel="noopener noreferrer"
             class="result-download-btn" style="margin-top:24px;display:inline-flex">
           <i data-lucide="download"></i>
           Download Full Report — ${escapeHtml(data.file_name || 'report.xlsx')}
         </a>` : '';

    return summaryHtml + `<div class="stagger-children">${cards}</div>` + downloadHtml;
  };

  /* ------------------------------------------------------------------
     EMPTY / ERROR STATES
  ------------------------------------------------------------------ */

  const emptyState = (message, icon = 'inbox') => /* html */`
    <div class="empty-state">
      <i data-lucide="${icon}"></i>
      <p>${escapeHtml(message)}</p>
    </div>`;

  const errorState = (message) => /* html */`
    <div class="empty-state">
      <i data-lucide="alert-circle" style="color:var(--color-error)"></i>
      <p style="color:var(--color-error)">${escapeHtml(message)}</p>
    </div>`;

  /* ------------------------------------------------------------------
     PUBLIC API
  ------------------------------------------------------------------ */
  return {
    skeletonCard,
    skeletonExecCard,
    companyCard,
    executiveCard,
    executiveResults,
    bulkCompanyResults,
    bulkExecutiveResults,
    emptyState,
    errorState,
  };

})();