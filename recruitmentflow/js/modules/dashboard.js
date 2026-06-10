/**
 * Dashboard Module
 * KPI cards, charts, recent activity
 */

const Dashboard = (() => {

  let charts = {};

  /**
   * Render the full dashboard
   */
  const render = () => {
    UI.setPageTitle('Dashboard');
    const candidates = Storage.get(Storage.KEYS.CANDIDATES);
    const jobs = Storage.get(Storage.KEYS.JOBS);
    const interviews = Storage.get(Storage.KEYS.INTERVIEWS);
    const offers = Storage.get(Storage.KEYS.OFFERS);
    const placements = Storage.get(Storage.KEYS.PLACEMENTS);
    const activities = Storage.get(Storage.KEYS.ACTIVITY);

    const content = document.getElementById('contentArea');
    content.innerHTML = `
      <div class="dashboard-grid page-enter">

        <!-- KPI CARDS -->
        <div class="kpi-grid">
          ${renderKPICard('Total Candidates', candidates.length, 'blue',
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
            'candidates')}
          ${renderKPICard('Active Jobs', jobs.filter(j => j.status === 'Active').length, 'green',
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`,
            'jobs')}
          ${renderKPICard('Interviews', interviews.length, 'orange',
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
            'interviews')}
          ${renderKPICard('Offers', offers.length, 'purple',
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
            'offers')}
          ${renderKPICard('Placements', placements.length, 'teal',
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><polyline points="20 6 9 17 4 12"/><circle cx="12" cy="12" r="10"/></svg>`,
            'placements')}
        </div>

        <!-- CHARTS -->
        <div class="charts-grid">
          <div class="chart-card chart-card--wide">
            <div class="chart-title">Placements by Month</div>
            <div class="chart-subtitle">Monthly hire trends over the past 6 months</div>
            <div class="chart-container">
              <canvas id="chartPlacements"></canvas>
            </div>
          </div>
          <div class="chart-card">
            <div class="chart-title">Candidate Sources</div>
            <div class="chart-subtitle">Where candidates are coming from</div>
            <div class="chart-container">
              <canvas id="chartSources"></canvas>
            </div>
          </div>
          <div class="chart-card chart-card--wide">
            <div class="chart-title">Pipeline Funnel</div>
            <div class="chart-subtitle">Candidate distribution across stages</div>
            <div class="chart-container">
              <canvas id="chartFunnel"></canvas>
            </div>
          </div>
          <div class="chart-card">
            <div class="chart-title">Job Status</div>
            <div class="chart-subtitle">Active vs closed positions</div>
            <div class="chart-container">
              <canvas id="chartJobs"></canvas>
            </div>
          </div>
        </div>

        <!-- ACTIVITY + UPCOMING -->
        <div class="activity-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div class="panel-title">Recent Activity</div>
              <button class="panel-action" onclick="App.navigate('candidates')">View all</button>
            </div>
            <div id="activityList">
              ${renderActivityList(activities)}
            </div>
          </div>
          <div class="panel-card">
            <div class="panel-header">
              <div class="panel-title">Upcoming Interviews</div>
              <button class="panel-action" onclick="App.navigate('interviews')">View all</button>
            </div>
            <div id="upcomingList">
              ${renderUpcomingInterviews(interviews)}
            </div>
          </div>
        </div>

      </div>
    `;

    // Bind KPI card clicks
    document.querySelectorAll('.kpi-card[data-nav]').forEach(card => {
      card.addEventListener('click', () => {
        App.navigate(card.dataset.nav);
      });
    });

    // Init charts after DOM render
    setTimeout(() => initCharts(candidates, jobs, placements), 50);
  };

  /**
   * Render a single KPI card
   */
  const renderKPICard = (label, value, color, iconSVG, navTarget) => {
    return `
      <div class="kpi-card kpi-card--${color}" data-nav="${navTarget}" style="cursor:pointer">
        <div class="kpi-header">
          <div class="kpi-label">${label}</div>
          <div class="kpi-icon kpi-icon--${color}">${iconSVG}</div>
        </div>
        <div class="kpi-value">${value}</div>
        <div class="kpi-trend">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
            <polyline points="17 6 23 6 23 12"/>
          </svg>
          <span>All time</span>
        </div>
      </div>
    `;
  };

  /**
   * Render activity list
   */
  const renderActivityList = (activities) => {
    if (!activities.length) {
      return UI.emptyState('No activity yet', 'Actions will appear here');
    }
    return `<div class="activity-list">
      ${activities.slice(0, 6).map(a => `
        <div class="activity-item">
          <div class="activity-dot activity-dot--${a.type || 'blue'}"></div>
          <div class="activity-content">
            <div class="activity-text">${a.text}</div>
            <div class="activity-time">${UI.timeAgo(a.timestamp)}</div>
          </div>
        </div>
      `).join('')}
    </div>`;
  };

  /**
   * Render upcoming interviews
   */
  const renderUpcomingInterviews = (interviews) => {
    const upcoming = interviews
      .filter(i => i.status === 'Pending' && new Date(i.date) >= new Date())
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 5);

    if (!upcoming.length) {
      return UI.emptyState('No upcoming interviews', 'Schedule interviews in the Interviews tab');
    }

    return `<div class="activity-list">
      ${upcoming.map(i => {
        const d = new Date(i.date);
        return `
          <div class="activity-item">
            <div class="activity-dot activity-dot--orange"></div>
            <div class="activity-content">
              <div class="activity-text" style="font-weight:600">${i.candidateName}</div>
              <div class="activity-time">${d.toLocaleDateString('en-US', {weekday:'short',month:'short',day:'numeric'})} at ${UI.formatTime(i.date)}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>`;
  };

  /**
   * Initialize all charts
   */
  const initCharts = (candidates, jobs, placements) => {
    // Destroy old charts
    Object.values(charts).forEach(c => { if (c) c.destroy(); });
    charts = {};

    const chartDefaults = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
    };

    const gridColor = 'rgba(255,255,255,0.05)';
    const textColor = '#6B7280';

    // 1. PLACEMENTS BY MONTH (Bar)
    const monthlyData = getMonthlyPlacements(placements);
    const placementsCtx = document.getElementById('chartPlacements');
    if (placementsCtx) {
      charts.placements = new Chart(placementsCtx, {
        type: 'bar',
        data: {
          labels: monthlyData.labels,
          datasets: [{
            label: 'Placements',
            data: monthlyData.values,
            backgroundColor: 'rgba(37, 99, 235, 0.7)',
            borderColor: '#2563EB',
            borderWidth: 2,
            borderRadius: 6,
            borderSkipped: false,
          }]
        },
        options: {
          ...chartDefaults,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1E293B',
              borderColor: '#243047',
              borderWidth: 1,
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              padding: 12,
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { color: textColor, precision: 0 },
              grid: { color: gridColor }
            },
            x: {
              ticks: { color: textColor },
              grid: { color: 'transparent' }
            }
          }
        }
      });
    }

    // 2. CANDIDATE SOURCES (Doughnut)
    const sourceData = getCandidateSources(candidates);
    const sourcesCtx = document.getElementById('chartSources');
    if (sourcesCtx) {
      charts.sources = new Chart(sourcesCtx, {
        type: 'doughnut',
        data: {
          labels: sourceData.labels,
          datasets: [{
            data: sourceData.values,
            backgroundColor: ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#14B8A6'],
            borderColor: '#111827',
            borderWidth: 3,
            hoverBorderWidth: 3
          }]
        },
        options: {
          ...chartDefaults,
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: {
                color: textColor,
                padding: 12,
                font: { size: 11 },
                usePointStyle: true
              }
            },
            tooltip: {
              backgroundColor: '#1E293B',
              borderColor: '#243047',
              borderWidth: 1,
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              padding: 12,
            }
          },
          cutout: '70%'
        }
      });
    }

    // 3. PIPELINE FUNNEL (Horizontal Bar)
    const stages = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired'];
    const stageCounts = stages.map(s =>
      candidates.filter(c => c.status === s).length
    );
    const funnelCtx = document.getElementById('chartFunnel');
    if (funnelCtx) {
      charts.funnel = new Chart(funnelCtx, {
        type: 'bar',
        data: {
          labels: stages,
          datasets: [{
            label: 'Candidates',
            data: stageCounts,
            backgroundColor: [
              'rgba(107,114,128,0.7)',
              'rgba(37,99,235,0.7)',
              'rgba(245,158,11,0.7)',
              'rgba(139,92,246,0.7)',
              'rgba(16,185,129,0.7)'
            ],
            borderColor: ['#6B7280', '#2563EB', '#F59E0B', '#8B5CF6', '#10B981'],
            borderWidth: 2,
            borderRadius: 6
          }]
        },
        options: {
          ...chartDefaults,
          indexAxis: 'y',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1E293B',
              borderColor: '#243047',
              borderWidth: 1,
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              padding: 12,
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: { color: textColor, precision: 0 },
              grid: { color: gridColor }
            },
            y: {
              ticks: { color: textColor },
              grid: { color: 'transparent' }
            }
          }
        }
      });
    }

    // 4. JOB STATUS (Pie)
    const jobStatuses = ['Active', 'Paused', 'Closed'];
    const jobCounts = jobStatuses.map(s => jobs.filter(j => j.status === s).length);
    const jobsCtx = document.getElementById('chartJobs');
    if (jobsCtx) {
      charts.jobs = new Chart(jobsCtx, {
        type: 'pie',
        data: {
          labels: jobStatuses,
          datasets: [{
            data: jobCounts,
            backgroundColor: ['rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)', 'rgba(107,114,128,0.8)'],
            borderColor: '#111827',
            borderWidth: 3
          }]
        },
        options: {
          ...chartDefaults,
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: {
                color: textColor,
                padding: 12,
                font: { size: 11 },
                usePointStyle: true
              }
            },
            tooltip: {
              backgroundColor: '#1E293B',
              borderColor: '#243047',
              borderWidth: 1,
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              padding: 12,
            }
          }
        }
      });
    }
  };

  /**
   * Get monthly placements data for chart
   */
  const getMonthlyPlacements = (placements) => {
    const months = [];
    const values = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push(label);
      const count = placements.filter(p => {
        const pd = new Date(p.createdAt);
        return pd.getMonth() === d.getMonth() && pd.getFullYear() === d.getFullYear();
      }).length;
      values.push(count);
    }
    return { labels: months, values };
  };

  /**
   * Get candidate sources for chart
   */
  const getCandidateSources = (candidates) => {
    const sourceMap = {};
    candidates.forEach(c => {
      const src = c.source || 'Unknown';
      sourceMap[src] = (sourceMap[src] || 0) + 1;
    });
    const sources = Object.entries(sourceMap);
    if (!sources.length) {
      return {
        labels: ['LinkedIn', 'Referral', 'Indeed', 'Website'],
        values: [0, 0, 0, 0]
      };
    }
    return {
      labels: sources.map(s => s[0]),
      values: sources.map(s => s[1])
    };
  };

  return { render };
})();