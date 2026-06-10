/**
 * Offers Module
 */

const Offers = (() => {

  const STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected'];

  const render = () => {
    UI.setPageTitle('Offers');
    const content = document.getElementById('contentArea');
    content.innerHTML = `
      <div class="page-section page-enter">
        <div class="section-header">
          <div>
            <div class="section-title">Offers</div>
            <div class="section-subtitle">Track and manage all offers extended</div>
          </div>
          <div class="section-actions">
            <button class="btn-primary" id="addOfferBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Create Offer
            </button>
          </div>
        </div>

        <!-- Offer stats -->
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px" id="offerStats"></div>

        <div id="offersContent"></div>
      </div>
    `;

    document.getElementById('addOfferBtn').addEventListener('click', () => openAddForm());
    renderStats();
    renderOffers();
  };

  const renderStats = () => {
    const container = document.getElementById('offerStats');
    if (!container) return;
    const offers = Storage.get(Storage.KEYS.OFFERS);
    const stats = [
      { label: 'Total Offers', value: offers.length, color: 'primary' },
      { label: 'Sent', value: offers.filter(o => o.status === 'Sent').length, color: 'primary' },
      { label: 'Accepted', value: offers.filter(o => o.status === 'Accepted').length, color: 'success' },
      { label: 'Rejected', value: offers.filter(o => o.status === 'Rejected').length, color: 'danger' }
    ];
    container.innerHTML = stats.map(s => `
      <div style="background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:16px 20px">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.8px;color:var(--text-muted);margin-bottom:6px">${s.label}</div>
        <div style="font-size:26px;font-weight:800;color:var(--${s.color})">${s.value}</div>
      </div>
    `).join('');
  };

  const renderOffers = () => {
    const container = document.getElementById('offersContent');
    if (!container) return;
    const offers = Storage.get(Storage.KEYS.OFFERS)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (!offers.length) {
      container.innerHTML = UI.emptyState('No offers yet', 'Create your first offer for a candidate');
      return;
    }

    container.innerHTML = `<div class="offers-list">
      ${offers.map(o => `
        <div class="offer-card" data-id="${o.id}">
          <div style="width:44px;height:44px;border-radius:var(--radius-sm);background:var(--bg-tertiary);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:var(--text)">${UI.getInitials(o.candidateName)}</div>
          <div class="offer-info">
            <div class="offer-candidate">${o.candidateName || 'Unknown'}</div>
            <div class="offer-role">${o.role || '—'} ${o.company ? '@ ' + o.company : ''}</div>
          </div>
          <div style="text-align:center">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px">Start Date</div>
            <div style="font-size:13px;font-weight:500">${UI.formatDate(o.startDate) || '—'}</div>
          </div>
          <div class="offer-salary">${UI.formatCurrency(o.salary)}</div>
          ${UI.badge(o.status || 'Draft')}
          <div class="offer-actions">
            <button class="btn-icon btn-edit" data-id="${o.id}" title="Edit">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon btn-delete" data-id="${o.id}" title="Delete">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </div>
      `).join('')}
    </div>`;

    document.querySelectorAll('.btn-edit[data-id]').forEach(btn => btn.addEventListener('click', () => openEditForm(btn.dataset.id)));
    document.querySelectorAll('.btn-delete[data-id]').forEach(btn => btn.addEventListener('click', () => deleteOffer(btn.dataset.id)));
  };

  const openAddForm = () => UI.modal.open('Create Offer', getFormHTML(), { onOpen: () => bindFormSubmit(null) });
  const openEditForm = (id) => {
    const offer = Storage.findById(Storage.KEYS.OFFERS, id);
    if (!offer) return;
    UI.modal.open('Edit Offer', getFormHTML(offer), { onOpen: () => bindFormSubmit(id) });
  };

  const getFormHTML = (data = {}) => {
    const candidates = Storage.get(Storage.KEYS.CANDIDATES);
    const clients = Storage.get(Storage.KEYS.CLIENTS);
    const startDate = data.startDate ? data.startDate.split('T')[0] : '';
    return `
      <form class="form" id="offerForm" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Candidate *</label>
            <select class="form-select" name="candidateId">
              <option value="">Select candidate...</option>
              ${candidates.map(c => `<option value="${c.id}" data-name="${c.name}" ${data.candidateId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Client / Company</label>
            <select class="form-select" name="clientId">
              <option value="">Select client...</option>
              ${clients.map(c => `<option value="${c.id}" data-company="${c.name}" ${data.clientId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Role</label>
            <input class="form-input" name="role" type="text" placeholder="Senior Developer" value="${data.role || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Salary (USD)</label>
            <input class="form-input" name="salary" type="number" placeholder="90000" value="${data.salary || ''}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Start Date</label>
            <input class="form-input" name="startDate" type="date" value="${startDate}" />
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" name="status">
              ${STATUSES.map(s => `<option value="${s}" ${(data.status || 'Draft') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea class="form-textarea" name="notes" placeholder="Offer terms, benefits...">${data.notes || ''}</textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" id="cancelOfferForm">Cancel</button>
          <button type="submit" class="btn-primary">Save Offer</button>
        </div>
      </form>
    `;
  };

  const bindFormSubmit = (editId) => {
    const form = document.getElementById('offerForm');
    if (!form) return;
    document.getElementById('cancelOfferForm').addEventListener('click', UI.modal.close);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!UI.validateForm('offerForm', [{ field: 'candidateId', required: true, label: 'Candidate' }])) return;
      const data = Object.fromEntries(new FormData(form).entries());

      const candidateSelect = form.querySelector('[name="candidateId"]');
      const clientSelect = form.querySelector('[name="clientId"]');
      data.candidateName = candidateSelect.options[candidateSelect.selectedIndex].dataset.name;
      if (clientSelect.value) {
        data.company = clientSelect.options[clientSelect.selectedIndex].dataset.company;
      }

      if (editId) {
        Storage.update(Storage.KEYS.OFFERS, editId, data);
        UI.toast('Updated!', 'Offer updated', 'success');
      } else {
        Storage.add(Storage.KEYS.OFFERS, data);
        Storage.logActivity(`Created offer for ${data.candidateName}`, 'purple');
        UI.toast('Offer Created!', `Offer sent to ${data.candidateName}`, 'success');
      }
      UI.modal.close();
      render();
    });
  };

  const deleteOffer = (id) => {
    const offer = Storage.findById(Storage.KEYS.OFFERS, id);
    if (!offer) return;
    UI.confirm(`Delete offer for ${offer.candidateName}?`, () => {
      Storage.remove(Storage.KEYS.OFFERS, id);
      UI.toast('Deleted', 'Offer removed', 'error');
      render();
    });
  };

  return { render, openAddForm };
})();