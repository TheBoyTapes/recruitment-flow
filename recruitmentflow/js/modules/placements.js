/**
 * Placements Module
 * Track hires, auto-calculate revenue
 */

const Placements = (() => {

  const render = () => {
    UI.setPageTitle('Placements');
    const content = document.getElementById('contentArea');
    const placements = Storage.get(Storage.KEYS.PLACEMENTS);
    const totalRevenue = placements.reduce((s, p) => s + (parseFloat(p.revenue) || 0), 0);

    content.innerHTML = `
      <div class="page-section page-enter">
        <div class="section-header">
          <div>
            <div class="section-title">Placements</div>
            <div class="section-subtitle">Confirmed hires and generated revenue</div>
          </div>
          <div class="section-actions">
            <button class="btn-primary" id="addPlacementBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Placement
            </button>
          </div>
        </div>

        <!-- Stats -->
        <div class="placement-stats">
          <div class="placement-stat-card">
            <div class="placement-stat-value">${placements.length}</div>
            <div class="placement-stat-label">Total Placements</div>
          </div>
          <div class="placement-stat-card revenue">
            <div class="placement-stat-value">${UI.formatCurrency(totalRevenue)}</div>
            <div class="placement-stat-label">Total Revenue</div>
          </div>
          <div class="placement-stat-card">
            <div class="placement-stat-value">${placements.length ? UI.formatCurrency(totalRevenue / placements.length) : '$0'}</div>
            <div class="placement-stat-label">Avg. Revenue / Hire</div>
          </div>
        </div>

        <div id="placementsContent"></div>
      </div>
    `;

    document.getElementById('addPlacementBtn').addEventListener('click', () => openAddForm());
    renderPlacements();
  };

  const renderPlacements = () => {
    const container = document.getElementById('placementsContent');
    if (!container) return;
    const placements = Storage.get(Storage.KEYS.PLACEMENTS)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (!placements.length) {
      container.innerHTML = UI.emptyState('No placements yet', 'Record your first successful hire!');
      return;
    }

    container.innerHTML = `
      <div class="table-wrapper">
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Role</th>
                <th>Client / Company</th>
                <th>Salary</th>
                <th>Fee %</th>
                <th>Revenue</th>
                <th>Start Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${placements.map(p => `
                <tr data-id="${p.id}">
                  <td>
                    <div class="td-name">
                      <div class="td-avatar">${UI.getInitials(p.candidateName)}</div>
                      <div class="td-name-text">${p.candidateName || '—'}</div>
                    </div>
                  </td>
                  <td>${p.role || '—'}</td>
                  <td>${p.company || '—'}</td>
                  <td>${UI.formatCurrency(p.salary)}</td>
                  <td>${p.feePercent || 0}%</td>
                  <td style="color:var(--success);font-weight:700">${UI.formatCurrency(p.revenue)}</td>
                  <td>${UI.formatDate(p.startDate)}</td>
                  <td>
                    <div class="td-actions">
                      <button class="btn-icon btn-edit" data-id="${p.id}" title="Edit">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button class="btn-icon btn-delete" data-id="${p.id}" title="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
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

    document.querySelectorAll('.btn-edit[data-id]').forEach(btn => btn.addEventListener('click', () => openEditForm(btn.dataset.id)));
    document.querySelectorAll('.btn-delete[data-id]').forEach(btn => btn.addEventListener('click', () => deletePlacement(btn.dataset.id)));
  };

  const openAddForm = () => UI.modal.open('Record Placement', getFormHTML(), { onOpen: () => bindFormSubmit(null) });
  const openEditForm = (id) => {
    const placement = Storage.findById(Storage.KEYS.PLACEMENTS, id);
    if (!placement) return;
    UI.modal.open('Edit Placement', getFormHTML(placement), { onOpen: () => bindFormSubmit(id) });
  };

  const getFormHTML = (data = {}) => {
    const candidates = Storage.get(Storage.KEYS.CANDIDATES);
    const clients = Storage.get(Storage.KEYS.CLIENTS);
    const startDate = data.startDate ? data.startDate.split('T')[0] : '';
    return `
      <form class="form" id="placementForm" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Candidate *</label>
            <select class="form-select" name="candidateId">
              <option value="">Select...</option>
              ${candidates.map(c => `<option value="${c.id}" data-name="${c.name}" ${data.candidateId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Client</label>
            <select class="form-select" name="clientId">
              <option value="">Select client...</option>
              ${clients.map(c => `<option value="${c.id}" data-company="${c.name}" ${data.clientId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Role</label>
            <input class="form-input" name="role" type="text" placeholder="Software Engineer" value="${data.role || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Company (manual)</label>
            <input class="form-input" name="company" type="text" placeholder="Acme Corp" value="${data.company || ''}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Annual Salary (USD)</label>
            <input class="form-input" name="salary" type="number" placeholder="95000" value="${data.salary || ''}" id="placementSalary" />
          </div>
          <div class="form-group">
            <label class="form-label">Recruiter Fee (%)</label>
            <input class="form-input" name="feePercent" type="number" min="0" max="100" placeholder="20" value="${data.feePercent || ''}" id="placementFee" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Revenue (auto-calculated)</label>
            <input class="form-input" name="revenue" type="number" placeholder="0" value="${data.revenue || ''}" id="placementRevenue" style="color:var(--success);font-weight:600" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Start Date</label>
            <input class="form-input" name="startDate" type="date" value="${startDate}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea class="form-textarea" name="notes" placeholder="Placement details...">${data.notes || ''}</textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" id="cancelPlacementForm">Cancel</button>
          <button type="submit" class="btn-primary">Save Placement</button>
        </div>
      </form>
    `;
  };

  const bindFormSubmit = (editId) => {
    const form = document.getElementById('placementForm');
    if (!form) return;
    document.getElementById('cancelPlacementForm').addEventListener('click', UI.modal.close);

    // Auto-calculate revenue
    const calcRevenue = () => {
      const salary = parseFloat(document.getElementById('placementSalary').value) || 0;
      const fee = parseFloat(document.getElementById('placementFee').value) || 0;
      document.getElementById('placementRevenue').value = Math.round(salary * fee / 100);
    };
    document.getElementById('placementSalary').addEventListener('input', calcRevenue);
    document.getElementById('placementFee').addEventListener('input', calcRevenue);

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!UI.validateForm('placementForm', [{ field: 'candidateId', required: true, label: 'Candidate' }])) return;
      const data = Object.fromEntries(new FormData(form).entries());

      const candidateSelect = form.querySelector('[name="candidateId"]');
      const clientSelect = form.querySelector('[name="clientId"]');
      data.candidateName = candidateSelect.options[candidateSelect.selectedIndex].dataset.name;
      if (clientSelect.value) {
        data.clientId = clientSelect.value;
        data.company = data.company || clientSelect.options[clientSelect.selectedIndex].dataset.company;
      }

      if (editId) {
        Storage.update(Storage.KEYS.PLACEMENTS, editId, data);
        UI.toast('Updated!', 'Placement updated', 'success');
      } else {
        Storage.add(Storage.KEYS.PLACEMENTS, data);
        Storage.logActivity(`Placed ${data.candidateName} at ${data.company || 'company'}`, 'green');
        UI.toast('Placement Recorded!', `${data.candidateName} successfully placed!`, 'success');
      }
      UI.modal.close();
      render();
    });
  };

  const deletePlacement = (id) => {
    const p = Storage.findById(Storage.KEYS.PLACEMENTS, id);
    if (!p) return;
    UI.confirm(`Delete placement for ${p.candidateName}?`, () => {
      Storage.remove(Storage.KEYS.PLACEMENTS, id);
      UI.toast('Deleted', 'Placement removed', 'error');
      render();
    });
  };

  return { render, openAddForm };
})();