/**
 * Candidates Module
 * Full CRUD, Kanban pipeline, search, filters
 */

const Candidates = (() => {

  let currentView = 'table'; // 'table' | 'pipeline'
  let searchQuery = '';
  let filterStatus = '';
  let filterRole = '';
  let dragSrcId = null;

  const STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];
  const STAGE_COLORS = {
    'Applied': '#6B7280',
    'Screening': '#2563EB',
    'Interview': '#F59E0B',
    'Offer': '#8B5CF6',
    'Hired': '#10B981',
    'Rejected': '#EF4444'
  };

  const SOURCES = ['LinkedIn', 'Referral', 'Indeed', 'Company Website', 'Headhunt', 'Job Fair', 'Other'];

  /**
   * Render the candidates page
   */
  const render = () => {
    UI.setPageTitle('Candidates');
    const content = document.getElementById('contentArea');
    content.innerHTML = `
      <div class="page-section page-enter">
        <div class="section-header">
          <div>
            <div class="section-title">Candidates</div>
            <div class="section-subtitle">Manage your talent pipeline</div>
          </div>
          <div class="section-actions">
            <div class="tabs">
              <button class="tab-btn ${currentView === 'table' ? 'active' : ''}" id="viewTable">
                <svg style="display:inline;vertical-align:middle;margin-right:4px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                Table
              </button>
              <button class="tab-btn ${currentView === 'pipeline' ? 'active' : ''}" id="viewPipeline">
                <svg style="display:inline;vertical-align:middle;margin-right:4px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                Pipeline
              </button>
            </div>
            <button class="btn-primary" id="addCandidateBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Candidate
            </button>
          </div>
        </div>

        <div class="filters-bar">
          <div class="filter-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="candidateSearch" placeholder="Search candidates..." value="${searchQuery}"/>
          </div>
          <select class="filter-select" id="filterStatus">
            <option value="">All Stages</option>
            ${STAGES.map(s => `<option value="${s}" ${filterStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="filter-select" id="filterSource">
            <option value="">All Sources</option>
            ${SOURCES.map(s => `<option value="${s}" ${filterRole === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <div id="candidatesContent"></div>
      </div>
    `;

    // Events
    document.getElementById('addCandidateBtn').addEventListener('click', () => openAddForm());
    document.getElementById('viewTable').addEventListener('click', () => { currentView = 'table'; render(); });
    document.getElementById('viewPipeline').addEventListener('click', () => { currentView = 'pipeline'; render(); });
    document.getElementById('candidateSearch').addEventListener('input', e => { searchQuery = e.target.value; renderContent(); });
    document.getElementById('filterStatus').addEventListener('change', e => { filterStatus = e.target.value; renderContent(); });
    document.getElementById('filterSource').addEventListener('change', e => { filterRole = e.target.value; renderContent(); });

    renderContent();
  };

  /**
   * Render either table or pipeline view
   */
  const renderContent = () => {
    const candidates = getFiltered();
    const container = document.getElementById('candidatesContent');
    if (!container) return;

    if (currentView === 'table') {
      container.innerHTML = renderTable(candidates);
      bindTableActions();
    } else {
      container.innerHTML = renderPipeline();
      bindPipelineEvents();
    }
  };

  /**
   * Get filtered candidates
   */
  const getFiltered = () => {
    let data = Storage.get(Storage.KEYS.CANDIDATES);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      data = data.filter(c =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.role || '').toLowerCase().includes(q) ||
        (c.recruiter || '').toLowerCase().includes(q)
      );
    }
    if (filterStatus) data = data.filter(c => c.status === filterStatus);
    if (filterRole) data = data.filter(c => c.source === filterRole);
    return data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  /**
   * Render table view
   */
  const renderTable = (candidates) => {
    if (!candidates.length) return UI.emptyState('No candidates found', 'Add your first candidate to get started');
    return `
      <div class="table-wrapper">
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Role</th>
                <th>Experience</th>
                <th>Source</th>
                <th>Recruiter</th>
                <th>Status</th>
                <th>Date Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${candidates.map(c => `
                <tr data-id="${c.id}">
                  <td>
                    <div class="td-name">
                      <div class="td-avatar">${UI.getInitials(c.name)}</div>
                      <div>
                        <div class="td-name-text">${c.name}</div>
                        <div class="td-sub">${c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>${c.role || '—'}</div>
                    <div class="td-sub">${c.phone || ''}</div>
                  </td>
                  <td>${c.experience ? c.experience + ' yrs' : '—'}</td>
                  <td>${c.source || '—'}</td>
                  <td>${c.recruiter || '—'}</td>
                  <td>${UI.badge(c.status || 'Applied')}</td>
                  <td>${UI.formatDate(c.createdAt)}</td>
                  <td>
                    <div class="td-actions">
                      <button class="btn-icon btn-edit" data-id="${c.id}" title="Edit">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button class="btn-icon btn-delete" data-id="${c.id}" title="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  /**
   * Bind table action buttons
   */
  const bindTableActions = () => {
    document.querySelectorAll('.btn-edit[data-id]').forEach(btn => {
      btn.addEventListener('click', () => openEditForm(btn.dataset.id));
    });
    document.querySelectorAll('.btn-delete[data-id]').forEach(btn => {
      btn.addEventListener('click', () => deleteCandidate(btn.dataset.id));
    });
  };

  /**
   * Render pipeline / Kanban view
   */
  const renderPipeline = () => {
    const allCandidates = Storage.get(Storage.KEYS.CANDIDATES);
    const filtered = getFiltered();
    const filteredIds = new Set(filtered.map(c => c.id));

    const columns = STAGES.map(stage => {
      const stageCandidates = allCandidates.filter(c =>
        (c.status || 'Applied') === stage && filteredIds.has(c.id)
      );
      return `
        <div class="pipeline-column">
          <div class="pipeline-col-header">
            <div class="pipeline-col-title">
              <div class="pipeline-col-dot" style="background:${STAGE_COLORS[stage]}"></div>
              ${stage}
            </div>
            <span class="pipeline-col-count">${stageCandidates.length}</span>
          </div>
          <div class="pipeline-cards" data-stage="${stage}" id="col-${stage.toLowerCase()}">
            ${stageCandidates.map(c => renderPipelineCard(c)).join('')}
          </div>
        </div>
      `;
    }).join('');

    return `<div class="pipeline-board">${columns}</div>`;
  };

  /**
   * Render a single pipeline card
   */
  const renderPipelineCard = (c) => {
    return `
      <div class="pipeline-card" draggable="true" data-id="${c.id}">
        <div class="pipeline-card-name">${c.name}</div>
        <div class="pipeline-card-role">${c.role || 'No role'}</div>
        <div class="pipeline-card-footer">
          <span class="pipeline-card-date">${UI.formatDate(c.createdAt)}</span>
          <div style="display:flex;gap:5px">
            <button class="btn-icon btn-edit" data-id="${c.id}" style="width:26px;height:26px" title="Edit">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  };

  /**
   * Bind pipeline drag & drop events
   */
  const bindPipelineEvents = () => {
    // Drag events on cards
    document.querySelectorAll('.pipeline-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        dragSrcId = card.dataset.id;
        setTimeout(() => card.classList.add('dragging'), 0);
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        document.querySelectorAll('.pipeline-cards').forEach(col => col.classList.remove('drag-over'));
      });
    });

    // Drop zones
    document.querySelectorAll('.pipeline-cards').forEach(col => {
      col.addEventListener('dragover', e => {
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', e => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const newStage = col.dataset.stage;
        if (dragSrcId && newStage) {
          Storage.update(Storage.KEYS.CANDIDATES, dragSrcId, { status: newStage });
          Storage.logActivity(`Candidate moved to ${newStage}`, 'blue');
          App.updateBadges();
          renderContent();
          UI.toast('Stage Updated', `Candidate moved to ${newStage}`, 'success');
        }
      });
    });

    // Edit buttons in pipeline cards
    document.querySelectorAll('.pipeline-card .btn-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditForm(btn.dataset.id);
      });
    });
  };

  /**
   * Open Add Candidate form
   */
  const openAddForm = (prefillData = {}) => {
    UI.modal.open('Add New Candidate', getFormHTML(prefillData), {
      onOpen: () => bindFormSubmit(null)
    });
  };

  /**
   * Open Edit Candidate form
   */
  const openEditForm = (id) => {
    const candidate = Storage.findById(Storage.KEYS.CANDIDATES, id);
    if (!candidate) return;
    UI.modal.open('Edit Candidate', getFormHTML(candidate), {
      onOpen: () => bindFormSubmit(id)
    });
  };

  /**
   * Get form HTML
   */
  const getFormHTML = (data = {}) => {
    const jobs = Storage.get(Storage.KEYS.JOBS);
    return `
      <form class="form" id="candidateForm" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input class="form-input" name="name" type="text" placeholder="John Smith" value="${data.name || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Email *</label>
            <input class="form-input" name="email" type="email" placeholder="john@email.com" value="${data.email || ''}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input class="form-input" name="phone" type="text" placeholder="+1 (555) 000-0000" value="${data.phone || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Role / Position *</label>
            <input class="form-input" name="role" type="text" placeholder="Senior Developer" value="${data.role || ''}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Experience (years)</label>
            <input class="form-input" name="experience" type="number" min="0" max="50" placeholder="5" value="${data.experience || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Source</label>
            <select class="form-select" name="source">
              ${SOURCES.map(s => `<option value="${s}" ${data.source === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Stage / Status</label>
            <select class="form-select" name="status">
              ${STAGES.map(s => `<option value="${s}" ${(data.status || 'Applied') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Linked Job</label>
            <select class="form-select" name="jobId">
              <option value="">— None —</option>
              ${jobs.map(j => `<option value="${j.id}" ${data.jobId === j.id ? 'selected' : ''}>${j.title}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Recruiter</label>
            <input class="form-input" name="recruiter" type="text" placeholder="Jane Doe" value="${data.recruiter || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Expected Salary</label>
            <input class="form-input" name="salary" type="number" placeholder="80000" value="${data.salary || ''}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea class="form-textarea" name="notes" placeholder="Any additional notes...">${data.notes || ''}</textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" id="cancelFormBtn">Cancel</button>
          <button type="submit" class="btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>
            Save Candidate
          </button>
        </div>
      </form>
    `;
  };

  /**
   * Bind form submission
   */
  const bindFormSubmit = (editId) => {
    const form = document.getElementById('candidateForm');
    if (!form) return;

    document.getElementById('cancelFormBtn').addEventListener('click', UI.modal.close);

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!UI.validateForm('candidateForm', [
        { field: 'name', required: true, label: 'Name' },
        { field: 'email', required: true, label: 'Email' },
        { field: 'role', required: true, label: 'Role' }
      ])) return;

      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      if (editId) {
        Storage.update(Storage.KEYS.CANDIDATES, editId, data);
        Storage.logActivity(`Updated candidate: ${data.name}`, 'blue');
        UI.toast('Updated!', `${data.name} has been updated`, 'success');
      } else {
        Storage.add(Storage.KEYS.CANDIDATES, data);
        Storage.logActivity(`Added candidate: ${data.name}`, 'green');
        UI.toast('Candidate Added!', `${data.name} added to pipeline`, 'success');
      }

      UI.modal.close();
      App.updateBadges();
      render();
    });
  };

  /**
   * Delete a candidate
   */
  const deleteCandidate = (id) => {
    const candidate = Storage.findById(Storage.KEYS.CANDIDATES, id);
    if (!candidate) return;
    UI.confirm(`This will permanently delete ${candidate.name} from the system.`, () => {
      Storage.remove(Storage.KEYS.CANDIDATES, id);
      Storage.logActivity(`Removed candidate: ${candidate.name}`, 'red');
      UI.toast('Deleted', `${candidate.name} has been removed`, 'error');
      App.updateBadges();
      render();
    });
  };

  return { render, openAddForm };
})();