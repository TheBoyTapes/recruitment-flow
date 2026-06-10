/**
 * RecruitFlow — Main App Controller
 * Handles routing, navigation, global events
 */

const App = (() => {

  // Current active page
  let currentPage = 'dashboard';

  // Page map
  const pages = {
    dashboard: Dashboard,
    candidates: Candidates,
    jobs: Jobs,
    clients: Clients,
    interviews: Interviews,
    offers: Offers,
    placements: Placements
  };

  // Page labels
  const pageLabels = {
    dashboard: 'Dashboard',
    candidates: 'Candidates',
    jobs: 'Jobs',
    clients: 'Clients',
    interviews: 'Interviews',
    offers: 'Offers',
    placements: 'Placements'
  };

  /**
   * Navigate to a page
   */
  const navigate = (page) => {
    if (!pages[page]) return;
    currentPage = page;

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Render the page
    pages[page].render();

    // Update page title in header
    document.getElementById('pageTitle').textContent = pageLabels[page] || page;

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
  };

  /**
   * Update nav badges
   */
  const updateBadges = () => {
    const candidates = Storage.get(Storage.KEYS.CANDIDATES);
    const jobs = Storage.get(Storage.KEYS.JOBS);
    const interviews = Storage.get(Storage.KEYS.INTERVIEWS);

    const elCandidates = document.getElementById('badge-candidates');
    const elJobs = document.getElementById('badge-jobs');
    const elInterviews = document.getElementById('badge-interviews');

    if (elCandidates) elCandidates.textContent = candidates.length;
    if (elJobs) elJobs.textContent = jobs.filter(j => j.status === 'Active').length;
    if (elInterviews) {
      const upcoming = interviews.filter(i => i.status === 'Pending' && new Date(i.date) >= new Date()).length;
      elInterviews.textContent = upcoming;
    }
  };

  /**
   * Initialize global event listeners
   */
  const initEvents = () => {

    // Sidebar nav links
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(item.dataset.page);
      });
    });

    // Modal close
    document.getElementById('modalClose').addEventListener('click', UI.modal.close);
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modalOverlay')) UI.modal.close();
    });

    // Sidebar toggle (mobile)
    document.getElementById('sidebarToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Quick Add button
    const quickAddBtn = document.getElementById('quickAddBtn');
    const quickAddMenu = createQuickAddMenu();
    document.querySelector('.header-right').appendChild(quickAddMenu);

    quickAddBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      quickAddMenu.classList.toggle('open');
    });

    document.addEventListener('click', () => {
      quickAddMenu.classList.remove('open');
    });

    // Global search
    document.getElementById('globalSearch').addEventListener('input', (e) => {
      const q = e.target.value.trim();
      if (q.length > 1) {
        runGlobalSearch(q);
      }
    });

    // Export
    document.getElementById('exportBtn').addEventListener('click', () => {
      const json = Storage.exportAll();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recruitflow-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      UI.toast('Export Complete', 'Data exported as JSON', 'success');
    });

    // Import
    document.getElementById('importBtn').addEventListener('click', () => {
      document.getElementById('importFile').click();
    });

    document.getElementById('importFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const success = Storage.importAll(ev.target.result);
        if (success) {
          UI.toast('Import Complete', 'Data imported successfully', 'success');
          updateBadges();
          navigate(currentPage);
        } else {
          UI.toast('Import Failed', 'Invalid file format', 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        UI.modal.close();
        document.querySelector('.quick-add-menu')?.classList.remove('open');
      }
    });
  };

  /**
   * Create quick add dropdown menu
   */
  const createQuickAddMenu = () => {
    const menu = document.createElement('div');
    menu.className = 'quick-add-menu';
    menu.innerHTML = `
      <button class="quick-add-item" data-action="candidate">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        Add Candidate
      </button>
      <button class="quick-add-item" data-action="job">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
        Post Job
      </button>
      <button class="quick-add-item" data-action="interview">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        Schedule Interview
      </button>
      <button class="quick-add-item" data-action="offer">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        Create Offer
      </button>
      <button class="quick-add-item" data-action="client">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
        Add Client
      </button>
    `;

    menu.querySelectorAll('.quick-add-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.remove('open');
        const action = btn.dataset.action;
        switch (action) {
          case 'candidate':
            navigate('candidates');
            setTimeout(() => Candidates.openAddForm(), 100);
            break;
          case 'job':
            navigate('jobs');
            setTimeout(() => Jobs.openAddForm(), 100);
            break;
          case 'interview':
            navigate('interviews');
            setTimeout(() => Interviews.openAddForm(), 100);
            break;
          case 'offer':
            navigate('offers');
            setTimeout(() => Offers.openAddForm(), 100);
            break;
          case 'client':
            navigate('clients');
            setTimeout(() => Clients.openAddForm(), 100);
            break;
        }
      });
    });

    return menu;
  };

  /**
   * Global search
   */
  const runGlobalSearch = (query) => {
    const q = query.toLowerCase();
    const candidates = Storage.get(Storage.KEYS.CANDIDATES).filter(c =>
      (c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.role || '').toLowerCase().includes(q)
    );
    const jobs = Storage.get(Storage.KEYS.JOBS).filter(j =>
      (j.title || '').toLowerCase().includes(q) ||
      (j.company || '').toLowerCase().includes(q)
    );

    if (candidates.length > 0) {
      navigate('candidates');
    } else if (jobs.length > 0) {
      navigate('jobs');
    }
  };

  /**
   * Initialize app
   */
  const init = () => {
    initEvents();
    updateBadges();
    navigate('dashboard');
    UI.toast('Welcome back!', 'RecruitFlow is ready', 'info');
  };

  return { init, navigate, updateBadges };
})();

// Boot the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());