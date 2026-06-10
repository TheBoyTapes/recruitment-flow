/**
 * UI — Reusable UI components: Modals, Toasts, Badges, Avatars
 */
const UI = (() => {

  // ---- TOAST SYSTEM ----
  const toast = (() => {
    const container = () => document.getElementById('toast-container');
    const icons = {
      success: '✓', error: '✕', warning: '!', info: 'i'
    };
    const show = (type, title, message = '', duration = 4000) => {
      const el = document.createElement('div');
      el.className = `toast toast-${type}`;
      el.innerHTML = `
        <div class="toast-left"></div>
        <div class="toast-icon">${icons[type] || 'i'}</div>
        <div class="toast-content">
          <div class="toast-title">${title}</div>
          ${message ? `<div class="toast-msg">${message}</div>` : ''}
        </div>
      `;
      container().appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => {
        el.classList.replace('show', 'hide');
        setTimeout(() => el.remove(), 300);
      }, duration);
    };
    return {
      success: (t, m) => show('success', t, m),
      error:   (t, m) => show('error',   t, m),
      warning: (t, m) => show('warning', t, m),
      info:    (t, m) => show('info',    t, m)
    };
  })();

  // ---- MODAL SYSTEM ----
  const modal = (() => {
    const overlay = () => document.getElementById('modal-overlay');
    const titleEl = () => document.getElementById('modal-title');
    const bodyEl  = () => document.getElementById('modal-body');
    let _onClose = null;

    const open = (title, bodyHTML, onClose = null) => {
      titleEl().textContent = title;
      bodyEl().innerHTML    = bodyHTML;
      overlay().classList.add('active');
      _onClose = onClose;
      // Focus first input
      setTimeout(() => {
        const first = bodyEl().querySelector('input, select, textarea');
        if (first) first.focus();
      }, 250);
    };

    const close = () => {
      overlay().classList.remove('active');
      if (_onClose) { _onClose(); _onClose = null; }
    };

    const getBody = () => bodyEl();

    return { open, close, getBody };
  })();

  // ---- BADGE GENERATOR ----
  const badge = (status) => {
    const clean = (status || 'unknown').toLowerCase().replace(/\s+/g, '-');
    return `<span class="badge badge-${clean}">${status || 'Unknown'}</span>`;
  };

  // ---- AVATAR GENERATOR ----
  const avatarColors = [
    '#2563EB','#7C3AED','#DB2777','#059669',
    '#D97706','#DC2626','#0891B2','#65A30D'
  ];
  const avatar = (name, size = 32) => {
    const initials = (name || 'U')
      .split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const color = avatarColors[name.charCodeAt(0) % avatarColors.length];
    return `<div class="candidate-avatar" style="width:${size}px;height:${size}px;background:${color}">${initials}</div>`;
  };

  // ---- CONFIRM DIALOG ----
  const confirm = (message, onConfirm) => {
    const html = `
      <div style="text-align:center;padding:8px 0">
        <div class="empty-state-icon" style="margin:0 auto 16px;background:var(--danger-dim)">
          <svg viewBox="0 0 24 24" fill="none" width="28" height="28">
            <path d="M12 9V13M12 17H12.01M10.29 3.86L1.82 18C1.64 18.32 1.55 18.69 1.56 19.06C1.57 19.43 1.68 19.79 1.88 20.1C2.08 20.41 2.35 20.66 2.68 20.83C3.01 21 3.37 21.08 3.74 21H20.26C20.63 21.08 21 21 21.32 20.83C21.65 20.66 21.92 20.41 22.12 20.1C22.32 19.79 22.43 19.43 22.44 19.06C22.45 18.69 22.36 18.32 22.18 18L13.71 3.86C13.52 3.55 13.26 3.3 12.94 3.12C12.63 2.94 12.27 2.85 11.9 2.85C11.53 2.85 11.18 2.94 10.86 3.12C10.54 3.3 10.27 3.55 10.08 3.86H10.29Z" stroke="var(--danger)" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </div>
        <h3 style="color:var(--text);margin-bottom:8px;font-size:1rem">Are you sure?</h3>
        <p style="color:var(--text-muted);font-size:0.875rem;margin-bottom:24px">${message}</p>
        <div style="display:flex;gap:10px;justify-content:center">
          <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
          <button class="btn btn-danger" id="confirm-ok">Delete</button>
        </div>
      </div>`;
    modal.open('Confirm Action', html);
    setTimeout(() => {
      document.getElementById('confirm-cancel').addEventListener('click', modal.close);
      document.getElementById('confirm-ok').addEventListener('click', () => {
        onConfirm();
        modal.close();
      });
    }, 50);
  };

  // ---- FORMAT DATE ----
  const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
  };

  const formatCurrency = (val) => {
    const n = parseFloat(val) || 0;
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0 });
  };

  // ---- EMPTY STATE ----
  const emptyState = (icon, title, message, btnLabel, btnId) => `
    <div class="empty-state">
      <div class="empty-state-icon">${icon}</div>
      <h3>${title}</h3>
      <p>${message}</p>
      ${btnLabel ? `<button class="btn btn-primary" id="${btnId}">${btnLabel}</button>` : ''}
    </div>`;

  // ---- UPDATE NAV BADGES ----
  const updateNavBadges = () => {
    const candidateCount  = StorageManager.candidates.count();
    const jobCount        = StorageManager.jobs.count();
    const interviewCount  = StorageManager.interviews.getAll()
      .filter(i => i.status === 'Pending').length;

    const setBadge = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setBadge('nav-badge-candidates', candidateCount);
    setBadge('nav-badge-jobs',       jobCount);
    setBadge('nav-badge-interviews', interviewCount);
  };

  return { toast, modal, badge, avatar, confirm, formatDate, formatCurrency, emptyState, updateNavBadges };
})();