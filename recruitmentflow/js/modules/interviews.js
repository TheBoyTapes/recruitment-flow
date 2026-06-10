/**
 * Interviews Module
 */

const Interviews = (() => {

  const STATUSES = ['Pending', 'Passed', 'Failed', 'Cancelled'];
  const TYPES = ['Phone Screen', 'Video Call', 'On-site', 'Technical', 'HR Round', 'Final Round'];

  const render = () => {
    UI.setPageTitle('Interviews');
    const content = document.getElementById('contentArea');
    content.innerHTML = `
      <div class="page-section page-enter">
        <div class="section-header">
          <div>
            <div class="section-title">Interviews</div>
            <div class="section-subtitle">Schedule and track all interviews</div>
          </div>
          <div class="section-actions">
            <button class="btn-primary" id="addInterviewBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Schedule Interview
            </button>
          </div>
        </div>
        <div id="interviewsContent"></div>
      </div>
    `;

    document.getElementById('addInterviewBtn').addEventListener('click', () => openAddForm());
    renderInterviews();
  };

  const renderInterviews = () => {
    const container = document.getElementById('interviewsContent');
    if (!container) return;
    const interviews = Storage.get(Storage.KEYS.INTERVIEWS)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (!interviews.length) {
      container.innerHTML = UI.emptyState('No interviews scheduled', 'Schedule your first interview');
      return;
    }

    const now = new Date();
    const upcoming = interviews.filter(i => new Date(i.date) >= now && i.status === 'Pending');
    const past = interviews.filter(i => new Date(i.date) < now || i.status !== 'Pending');

    let html = '';

    if (upcoming.length) {
      html += `<div style="margin-bottom:24px">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--warning);margin-bottom:12px;display:flex;align-items:center;gap:6px">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Upcoming (${upcoming.length})
        </div>
        <div class="interview-list">
          ${upcoming.map(i => renderCard(i, true)).join('')}
        </div>
      </div>`;
    }

    html += `<div>
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--text-muted);margin-bottom:12px">
        All Interviews (${interviews.length})
      </div>
      <div class="interview-list">
        ${interviews.map(i => renderCard(i, false)).join('')}
      </div>
    </div>`;

    container.innerHTML = html;
    bindActions();
  };

  const renderCard = (i, highlight) => {
    const d = new Date(i.date);
    const day = d.getDate();
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    return `
      <div class="interview-card ${highlight ? 'interview-card--upcoming' : ''}" data-id="${i.id}">
        <div class="interview-date-box">
          <div class="interview-date-day">${isNaN(day) ? '?' : day}</div>
          <div class="interview-date-month">${month || '?'}</div>
        </div>
        <div class="interview-info">
          <div class="interview-candidate">${i.candidateName || 'Unknown'}</div>
          <div class="interview-meta">
            <span>${i.type || 'Interview'}</span>
            <span>·</span>
            <span>${isNaN(d.getTime()) ? 'No date' : UI.formatTime(i.date)}</span>
            ${i.interviewer ? `<span>·</span><span>${i.interviewer}</span>` : ''}
          </div>
        </div>
        ${UI.badge(i.status || 'Pending')}
        <div class="interview-actions">
          <button class="btn-icon btn-edit" data-id="${i.id}" title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-icon btn-delete" data-id="${i.id}" title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
    `;
  };

  const bindActions = () => {
    document.querySelectorAll('.btn-edit[data-id]').forEach(btn => btn.addEventListener('click', () => openEditForm(btn.dataset.id)));
    document.querySelectorAll('.btn-delete[data-id]').forEach(btn => btn.addEventListener('click', () => deleteInterview(btn.dataset.id)));
  };

  const openAddForm = () => UI.modal.open('Schedule Interview', getFormHTML(), { onOpen: () => bindFormSubmit(null) });
  const openEditForm = (id) => {
    const interview = Storage.findById(Storage.KEYS.INTERVIEWS, id);
    if (!interview) return;
    UI.modal.open('Edit Interview', getFormHTML(interview), { onOpen: () => bindFormSubmit(id) });
  };

  const getFormHTML = (data = {}) => {
    const candidates = Storage.get(Storage.KEYS.CANDIDATES);
    const dateVal = data.date ? new Date(data.date).toISOString().slice(0, 16) : '';
    return `
      <form class="form" id="interviewForm" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Candidate *</label>
            <select class="form-select" name="candidateId">
              <option value="">Select candidate...</option>
              ${candidates.map(c => `<option value="${c.id}" ${data.candidateId === c.id ? 'selected' : ''} data-name="${c.name}">${c.name} — ${c.role || 'No role'}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Interview Type</label>
            <select class="form-select" name="type">
              ${TYPES.map(t => `<option value="${t}" ${data.type === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Date & Time *</label>
            <input class="form-input" name="date" type="datetime-local" value="${dateVal}" />
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" name="status">
              ${STATUSES.map(s => `<option value="${s}" ${(data.status || 'Pending') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Interviewer</label>
            <input class="form-input" name="interviewer" type="text" placeholder="John Manager" value="${data.interviewer || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Location / Link</label>
            <input class="form-input" name="location" type="text" placeholder="Zoom / Office / Google Meet" value="${data.location || ''}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea class="form-textarea" name="notes" placeholder="Interview agenda, notes...">${data.notes || ''}</textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" id="cancelInterviewForm">Cancel</button>
          <button type="submit" class="btn-primary">Save Interview</button>
        </div>
      </form>
    `;
  };

  const bindFormSubmit = (editId) => {
    const form = document.getElementById('interviewForm');
    if (!form) return;
    document.getElementById('cancelInterviewForm').addEventListener('click', UI.modal.close);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!UI.validateForm('interviewForm', [
        { field: 'candidateId', required: true, label: 'Candidate' },
        { field: 'date', required: true, label: 'Date' }
      ])) return;

      const data = Object.fromEntries(new FormData(form).entries());
      // Get candidate name
      const candidateSelect = form.querySelector('[name="candidateId"]');
      const selectedOption = candidateSelect.options[candidateSelect.selectedIndex];
      data.candidateName = selectedOption.dataset.name || selectedOption.text.split(' — ')[0];

      if (editId) {
        Storage.update(Storage.KEYS.INTERVIEWS, editId, data);
        UI.toast('Updated!', 'Interview updated', 'success');
      } else {
        Storage.add(Storage.KEYS.INTERVIEWS, data);
        Storage.logActivity(`Scheduled interview for ${data.candidateName}`, 'orange');
        UI.toast('Scheduled!', `Interview scheduled for ${data.candidateName}`, 'success');
      }
      UI.modal.close();
      App.updateBadges();
      renderInterviews();
    });
  };

  const deleteInterview = (id) => {
    const interview = Storage.findById(Storage.KEYS.INTERVIEWS, id);
    if (!interview) return;
    UI.confirm(`Delete this interview for ${interview.candidateName}?`, () => {
      Storage.remove(Storage.KEYS.INTERVIEWS, id);
      UI.toast('Deleted', 'Interview removed', 'error');
      App.updateBadges();
      renderInterviews();
    });
  };

  return { render, openAddForm };
})();