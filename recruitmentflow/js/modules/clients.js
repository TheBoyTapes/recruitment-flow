/**
 * Clients Module
 */

const Clients = (() => {

  let searchQuery = '';

  const INDUSTRIES = ['Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing', 'Media', 'Education', 'Other'];

  const render = () => {
    UI.setPageTitle('Clients');
    const content = document.getElementById('contentArea');
    content.innerHTML = `
      <div class="page-section page-enter">
        <div class="section-header">
          <div>
            <div class="section-title">Clients</div>
            <div class="section-subtitle">Manage your client companies</div>
          </div>
          <div class="section-actions">
            <button class="btn-primary" id="addClientBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Client
            </button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="clientSearch" placeholder="Search clients..." value="${searchQuery}"/>
          </div>
        </div>
        <div id="clientsContent"></div>
      </div>
    `;

    document.getElementById('addClientBtn').addEventListener('click', () => openAddForm());
    document.getElementById('clientSearch').addEventListener('input', e => { searchQuery = e.target.value; renderClients(); });
    renderClients();
  };

  const renderClients = () => {
    const container = document.getElementById('clientsContent');
    if (!container) return;
    let clients = Storage.get(Storage.KEYS.CLIENTS);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      clients = clients.filter(c =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.industry || '').toLowerCase().includes(q)
      );
    }
    const jobs = Storage.get(Storage.KEYS.JOBS);
    const placements = Storage.get(Storage.KEYS.PLACEMENTS);

    if (!clients.length) {
      container.innerHTML = UI.emptyState('No clients yet', 'Add your first client company');
      return;
    }

    container.innerHTML = `<div class="clients-grid">
      ${clients.map(client => {
        const clientJobs = jobs.filter(j => j.clientId === client.id).length;
        const clientPlacements = placements.filter(p => p.clientId === client.id).length;
        const revenue = placements.filter(p => p.clientId === client.id).reduce((sum, p) => sum + (parseFloat(p.revenue) || 0), 0);
        return `
          <div class="client-card">
            <div class="client-card-header">
              <div class="client-avatar">${UI.getInitials(client.name)}</div>
              <div>
                <div class="client-name">${client.name}</div>
                <div class="client-industry">${client.industry || 'Unknown Industry'}</div>
              </div>
            </div>
            <div class="client-stats">
              <div class="client-stat">
                <div class="client-stat-label">Jobs</div>
                <div class="client-stat-value">${clientJobs}</div>
              </div>
              <div class="client-stat">
                <div class="client-stat-label">Placements</div>
                <div class="client-stat-value">${clientPlacements}</div>
              </div>
              <div class="client-stat" style="grid-column:span 2">
                <div class="client-stat-label">Revenue</div>
                <div class="client-stat-value" style="color:var(--success)">${UI.formatCurrency(revenue)}</div>
              </div>
            </div>
            <div class="client-card-footer">
              <span style="font-size:11px;color:var(--text-muted)">Since ${UI.formatDate(client.createdAt)}</span>
              <div style="display:flex;gap:6px">
                <button class="btn-icon btn-edit" data-id="${client.id}" title="Edit">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-icon btn-delete" data-id="${client.id}" title="Delete">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>`;

    document.querySelectorAll('.btn-edit[data-id]').forEach(btn => btn.addEventListener('click', () => openEditForm(btn.dataset.id)));
    document.querySelectorAll('.btn-delete[data-id]').forEach(btn => btn.addEventListener('click', () => deleteClient(btn.dataset.id)));
  };

  const openAddForm = () => UI.modal.open('Add Client', getFormHTML(), { onOpen: () => bindFormSubmit(null) });
  const openEditForm = (id) => {
    const client = Storage.findById(Storage.KEYS.CLIENTS, id);
    if (!client) return;
    UI.modal.open('Edit Client', getFormHTML(client), { onOpen: () => bindFormSubmit(id) });
  };

  const getFormHTML = (data = {}) => `
    <form class="form" id="clientForm" novalidate>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Company Name *</label>
          <input class="form-input" name="name" type="text" placeholder="Acme Corporation" value="${data.name || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Industry</label>
          <select class="form-select" name="industry">
            ${INDUSTRIES.map(i => `<option value="${i}" ${data.industry === i ? 'selected' : ''}>${i}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Contact Name</label>
          <input class="form-input" name="contactName" type="text" placeholder="Jane Smith" value="${data.contactName || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Contact Email</label>
          <input class="form-input" name="contactEmail" type="email" placeholder="jane@acme.com" value="${data.contactEmail || ''}" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Phone</label>
          <input class="form-input" name="phone" type="text" placeholder="+1 555 000 0000" value="${data.phone || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Website</label>
          <input class="form-input" name="website" type="text" placeholder="https://acme.com" value="${data.website || ''}" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Notes</label>
        <textarea class="form-textarea" name="notes" placeholder="Client details...">${data.notes || ''}</textarea>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-secondary" id="cancelClientForm">Cancel</button>
        <button type="submit" class="btn-primary">Save Client</button>
      </div>
    </form>
  `;

  const bindFormSubmit = (editId) => {
    const form = document.getElementById('clientForm');
    if (!form) return;
    document.getElementById('cancelClientForm').addEventListener('click', UI.modal.close);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!UI.validateForm('clientForm', [{ field: 'name', required: true, label: 'Company Name' }])) return;
      const data = Object.fromEntries(new FormData(form).entries());
      if (editId) {
        Storage.update(Storage.KEYS.CLIENTS, editId, data);
        UI.toast('Updated!', `${data.name} updated`, 'success');
      } else {
        Storage.add(Storage.KEYS.CLIENTS, data);
        Storage.logActivity(`Added client: ${data.name}`, 'blue');
        UI.toast('Client Added!', `${data.name} added`, 'success');
      }
      UI.modal.close();
      render();
    });
  };

  const deleteClient = (id) => {
    const client = Storage.findById(Storage.KEYS.CLIENTS, id);
    if (!client) return;
    UI.confirm(`Delete client "${client.name}"?`, () => {
      Storage.remove(Storage.KEYS.CLIENTS, id);
      UI.toast('Deleted', `${client.name} removed`, 'error');
      render();
    });
  };

  return { render, openAddForm };
})();