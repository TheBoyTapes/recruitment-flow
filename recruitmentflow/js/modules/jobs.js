/**
 * Jobs Module
 * Job listings with CRUD
 */

const Jobs = (() => {

  let searchQuery = '';
  let filterStatus = '';

  const STATUSES = ['Active', 'Paused', 'Closed'];
  const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship'];

  /**
   * Render jobs page
   */
  const render = () => {
    UI.setPageTitle('Jobs');
    const content = document.getElementById('contentArea');
    content.innerHTML = `
      <div class="page-section page-enter">
        <div class="section-header">
          <div>
            <div class="section-title">Jobs</div>
            <div class="section-subtitle">Track open positions and requirements</div>
          </div>
          <div class="section-actions">
            <button class="btn-primary" id="addJobBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Post Job
            </button>
          </div>
        </div>

        <div class="filters-bar">
          <div class="filter-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="jobSearch" placeholder="Search jobs..." value="${searchQuery}"/>
          </div>
          <select class="filter-select" id="filterJobStatus">
            <option value="">All Status</option>
            ${STATUSES.map(s => `<option value="${s}" ${filterStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <div id="jobsContent"></div>
      </div>
    `;

    document.getElementById('addJobBtn').addEventListener('click', () => openAddForm());
    document.getElementById('jobSearch').addEventListener('input', e => { searchQuery = e.target.value; renderJobs(); });
    document.getElementById('filterJobStatus').addEventListener('change', e => { filterStatus = e.target.value; renderJobs(); });

    renderJobs();
  };

  /**
   * Render jobs grid
   */
  const renderJobs = () => {
    const container = document.getElementById('jobsContent');
    if (!container) return;
    const jobs = getFiltered();
    const clients = Storage.get(Storage.KEYS.CLIENTS);
    const candidates = Storage.get(Storage.KEYS.CANDIDATES);

    if (!jobs.length) {
      container.innerHTML = UI.emptyState('No jobs found', 'Post your first job opening to start tracking');
      return;
    }

    container.innerHTML = `<div class="jobs-grid">
      ${jobs.map(job => {
        const client = clients.find(c => c.id === job.clientId);
        const linkedCandidates = candidates.filter(c => c.jobId === job.id).length;
        return `
          <div class="job-card">
            <div class="job-card-header">
              <div>
                <div class="job-card-title">${job.title}</div>
                <div class="job-card-company">${client ? client.name : (job.company || 'No client')}</div>
              </div>
              ${UI.badge(job.status || 'Active')}
            </div>
            <div class="job-card-meta">
              <div class="job-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                ${job.location || 'Remote'}
              </div>
              <div class="job-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
                ${job.type || 'Full-time'}
              </div>
              ${job.salary ? `<div class="job-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                ${UI.formatCurrency(job.salary)}
              </div>` : ''}
            </div>
            <div class="job-card-footer">
              <div style="font-size:12px;color:var(--text-muted)">
                <span style="color:var(--primary);font-weight:600">${linkedCandidates}</span> candidates
                &nbsp;·&nbsp; Posted ${UI.formatDate(job.createdAt)}
              </div>
              <div class="job-card-actions">
                <button class="btn-icon btn-edit" data-id="${job.id}" title="Edit">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-icon btn-delete" data-id="${job.id}" title="Delete">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>`;

    document.querySelectorAll('.btn-edit[data-id]').forEach(btn => {
      btn.addEventListener('click', () => openEditForm(btn.dataset.id));
    });
    document.querySelectorAll('.btn-delete[data-id]').forEach(btn => {
      btn.addEventListener('click', () => deleteJob(btn.dataset.id));
    });
  };

  const getFiltered = () => {
    let data = Storage.get(Storage.KEYS.JOBS);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      data = data.filter(j =>
        (j.title || '').toLowerCase().includes(q) ||
        (j.company || '').toLowerCase().includes(q) ||
        (j.location || '').toLowerCase().includes(q)
      );
    }
    if (filterStatus) data = data.filter(j => j.status === filterStatus);
    return data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const openAddForm = () => {
    UI.modal.open('Post New Job', getFormHTML(), { onOpen: () => bindFormSubmit(null) });
  };

  const openEditForm = (id) => {
    const job = Storage.findById(Storage.KEYS.JOBS, id);
    if (!job) return;
    UI.modal.open('Edit Job', getFormHTML(job), { onOpen: () => bindFormSubmit(id) });
  };

  const getFormHTML = (data = {}) => {
    const clients = Storage.get(Storage.KEYS.CLIENTS);
    return `
      <form class="form" id="jobForm" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Job Title *</label>
            <input class="form-input" name="title" type="text" placeholder="Senior Developer" value="${data.title || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Client</label>
            <select class="form-select" name="clientId">
              <option value="">— No Client —</option>
              ${clients.map(c => `<option value="${c.id}" ${data.clientId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Company (manual)</label>
            <input class="form-input" name="company" type="text" placeholder="Acme Corp" value="${data.company || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Location</label>
            <input class="form-input" name="location" type="text" placeholder="New York / Remote" value="${data.location || ''}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Job Type</label>
            <select class="form-select" name="type">
              ${JOB_TYPES.map(t => `<option value="${t}" ${(data.type || 'Full-time') === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" name="status">
              ${STATUSES.map(s => `<option value="${s}" ${(data.status || 'Active') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Salary (USD/year)</label>
            <input class="form-input" name="salary" type="number" placeholder="100000" value="${data.salary || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Recruiter Fee (%)</label>
            <input class="form-input" name="feePercent" type="number" min="0" max="100" placeholder="20" value="${data.feePercent || ''}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Job Description</label>
          <textarea class="form-textarea" name="description" placeholder="Describe the role, requirements...">${data.description || ''}</textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" id="cancelJobForm">Cancel</button>
          <button type="submit" class="btn-primary">Save Job</button>
        </div>
      </form>
    `;
  };

  const bindFormSubmit = (editId) => {
    const form = document.getElementById('jobForm');
    if (!form) return;
    document.getElementById('cancelJobForm').addEventListener('click', UI.modal.close);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!UI.validateForm('jobForm', [{ field: 'title', required: true, label: 'Job Title' }])) return;
      const data = Object.fromEntries(new FormData(form).entries());
      if (editId) {
        Storage.update(Storage.KEYS.JOBS, editId, data);
        Storage.logActivity(`Updated job: ${data.title}`, 'blue');
        UI.toast('Updated!', `${data.title} has been updated`, 'success');
      } else {
        Storage.add(Storage.KEYS.JOBS, data);
        Storage.logActivity(`Posted job: ${data.title}`, 'green');
        UI.toast('Job Posted!', `${data.title} is now live`, 'success');
      }
      UI.modal.close();
      App.updateBadges();
      render();
    });
  };

  const deleteJob = (id) => {
    const job = Storage.findById(Storage.KEYS.JOBS, id);
    if (!job) return;
    UI.confirm(`Delete "${job.title}"? This cannot be undone.`, () => {
      Storage.remove(Storage.KEYS.JOBS, id);
      Storage.logActivity(`Deleted job: ${job.title}`, 'red');
      UI.toast('Deleted', `${job.title} removed`, 'error');
      App.updateBadges();
      render();
    });
  };

  return { render, openAddForm };
})();