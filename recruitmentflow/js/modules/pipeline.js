const Pipeline = (() => {
  let dragId = null;
  let placeholder = null;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const nextStage = (stages, stage) => {
    const index = stages.indexOf(stage || 'Applied');
    return index >= 0 && index < stages.length - 1 ? stages[index + 1] : null;
  };

  const getAfterElement = (container, y) => {
    const cards = [...container.querySelectorAll('.pipe-card:not(.dragging)')];
    return cards.reduce((closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) return { offset, element: child };
      return closest;
    }, { offset: Number.NEGATIVE_INFINITY, element: null }).element;
  };

  const stageClass = (stage) => `stage-${String(stage || 'Applied').toLowerCase()}`;

  const renderCard = (candidate, ctx) => {
    const stage = candidate.status || 'Applied';
    const canMoveNext = !!nextStage(ctx.stages, stage);
    return `
      <article class="pipe-card ${stageClass(stage)}" draggable="true" data-id="${esc(candidate.id)}">
        <div class="pipe-card-top">
          <div class="pipe-avatar">${ctx.initials(candidate.name)}</div>
          <span class="pipe-stage-badge">${esc(stage)}</span>
        </div>
        <div class="pc-name">${esc(candidate.name || 'Unnamed Candidate')}</div>
        <div class="pc-role">${esc(candidate.role || 'No role assigned')}</div>
        <div class="pipe-meta">
          <span>${esc(ctx.recruiterName(candidate.recruiterId))}</span>
          <span>${candidate.experience ? `${esc(candidate.experience)} yrs` : 'Experience n/a'}</span>
        </div>
        ${candidate.skills ? `<div class="cv-tags">${String(candidate.skills).split(',').filter(Boolean).slice(0,3).map(skill=>`<span>${esc(skill.trim())}</span>`).join('')}</div>` : ''}
        <div class="pipe-card-actions">
          <button class="pipe-action" data-action="view" data-id="${esc(candidate.id)}" title="Open profile">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button class="pipe-action" data-action="edit" data-id="${esc(candidate.id)}" title="Edit candidate">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="pipe-action" data-action="next" data-id="${esc(candidate.id)}" title="Move to next stage" ${canMoveNext ? '' : 'disabled'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
          <button class="pipe-action danger" data-action="delete" data-id="${esc(candidate.id)}" title="Delete candidate">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </article>
    `;
  };

  const render = (ctx) => {
    const filteredIds = new Set(ctx.candidates.map((candidate) => candidate.id));
    return `<div class="pipe-board" id="pipelineBoard">${ctx.stages.map((stage) => {
      const cards = ctx.allCandidates.filter((candidate) => (candidate.status || 'Applied') === stage && filteredIds.has(candidate.id));
      return `
        <section class="pipe-col ${stageClass(stage)}" data-stage="${esc(stage)}">
          <div class="pipe-col-head">
            <div class="pipe-col-title"><div class="pipe-dot" style="background:${ctx.stageColors[stage]}"></div>${esc(stage)}</div>
            <span class="pipe-cnt">${cards.length}</span>
          </div>
          <div class="pipe-cards" data-stage="${esc(stage)}">
            ${cards.map((candidate) => renderCard(candidate, ctx)).join('')}
          </div>
        </section>
      `;
    }).join('')}</div>`;
  };

  const updateCount = (column) => {
    const count = column.querySelectorAll('.pipe-card:not(.dragging)').length;
    column.closest('.pipe-col')?.querySelector('.pipe-cnt')?.replaceChildren(document.createTextNode(count));
  };

  const openProfile = (candidate, ctx) => {
    const interviews = ctx.interviews.filter((item) => item.candidateId === candidate.id || item.candidateName === candidate.name);
    const job = ctx.jobs.find((item) => item.id === candidate.jobId);
    UI.openModal('Candidate Profile', `
      <div class="pipe-profile">
        <div class="pipe-profile-head">
          <div class="pipe-avatar large">${ctx.initials(candidate.name)}</div>
          <div>
            <div class="pipe-profile-name">${esc(candidate.name)}</div>
            <div class="pipe-profile-sub">${esc(candidate.role || 'No role')} ${job ? `at ${esc(job.company || job.title)}` : ''}</div>
            ${UI.badge(candidate.status || 'Applied')}
          </div>
        </div>
        <div class="pipe-profile-grid">
          <div><span>Email</span>${esc(candidate.email || 'Not provided')}</div>
          <div><span>Phone</span>${esc(candidate.phone || 'Not provided')}</div>
          <div><span>Recruiter</span>${esc(ctx.recruiterName(candidate.recruiterId))}</div>
          <div><span>Experience</span>${candidate.experience ? `${esc(candidate.experience)} years` : 'Not provided'}</div>
          <div><span>Location</span>${esc(candidate.location || 'Not provided')}</div>
          <div><span>Education</span>${esc(candidate.education || 'Not provided')}</div>
        </div>
        ${candidate.skills ? `<div class="pipe-profile-section"><span>Skills</span><div class="cv-tags">${String(candidate.skills).split(',').filter(Boolean).map(skill=>`<span>${esc(skill.trim())}</span>`).join('')}</div></div>` : ''}
        ${candidate.cvFile ? `<div class="pipe-profile-section"><span>CV</span><p>${esc(candidate.cvFile.name)}</p><div class="cv-actions"><button class="btn-s" id="pipeCvView">View CV</button><button class="btn-s" id="pipeCvDownload">Download CV</button></div></div>` : ''}
        <div class="pipe-profile-section"><span>Notes</span><p>${esc(candidate.notes || 'No notes yet.')}</p></div>
        <div class="pipe-profile-section"><span>Interview History</span>
          ${interviews.length ? interviews.map((item) => `<p>${esc(item.type || 'Interview')} - ${UI.fmtDate(item.date)} ${esc(item.status || '')}</p>`).join('') : '<p>No interviews recorded.</p>'}
        </div>
        <div class="form-acts"><button class="btn-s" id="pipeProfileClose">Close</button><button class="btn-p" id="pipeProfileEdit">Edit Details</button></div>
      </div>
    `, () => {
      document.getElementById('pipeProfileClose').onclick = () => UI.closeModal();
      document.getElementById('pipeProfileEdit').onclick = () => { UI.closeModal(); ctx.onEdit(candidate.id); };
      const cvView = document.getElementById('pipeCvView');
      const cvDownload = document.getElementById('pipeCvDownload');
      if (cvView) cvView.onclick = () => Upload.view(candidate.cvFile);
      if (cvDownload) cvDownload.onclick = () => Upload.download(candidate.cvFile);
    });
  };

  const bind = (ctx) => {
    placeholder = document.createElement('div');
    placeholder.className = 'pipe-placeholder';

    document.querySelectorAll('.pipe-card').forEach((card) => {
      card.addEventListener('click', () => {
        const candidate = ctx.findCandidate(card.dataset.id);
        if (candidate) openProfile(candidate, ctx);
      });
      card.addEventListener('dragstart', (event) => {
        dragId = card.dataset.id;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', dragId);
        setTimeout(() => {
          card.classList.add('dragging');
          card.after(placeholder);
        }, 0);
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        placeholder.remove();
        document.querySelectorAll('.pipe-cards').forEach((column) => column.classList.remove('over'));
      });
    });

    document.querySelectorAll('.pipe-cards').forEach((column) => {
      column.addEventListener('dragover', (event) => {
        event.preventDefault();
        column.classList.add('over');
        const after = getAfterElement(column, event.clientY);
        if (after) column.insertBefore(placeholder, after);
        else column.appendChild(placeholder);
      });
      column.addEventListener('dragleave', (event) => {
        if (!column.contains(event.relatedTarget)) column.classList.remove('over');
      });
      column.addEventListener('drop', (event) => {
        event.preventDefault();
        const id = event.dataTransfer.getData('text/plain') || dragId;
        const card = [...document.querySelectorAll('.pipe-card')].find((item) => item.dataset.id === id);
        const nextStatus = column.dataset.stage;
        if (!card || !nextStatus) return;
        column.insertBefore(card, placeholder);
        [...card.classList].filter((name) => name.startsWith('stage-')).forEach((name) => card.classList.remove(name));
        card.classList.add(stageClass(nextStatus));
        const badge = card.querySelector('.pipe-stage-badge');
        if (badge) badge.textContent = nextStatus;
        placeholder.remove();
        document.querySelectorAll('.pipe-cards').forEach(updateCount);
        document.querySelectorAll('.pipe-cards').forEach((item) => item.classList.remove('over'));
        ctx.onStageChange(id, nextStatus);
      });
    });

    document.querySelectorAll('.pipe-action').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        const id = button.dataset.id;
        const candidate = ctx.findCandidate(id);
        if (!candidate) return;
        if (button.dataset.action === 'view') openProfile(candidate, ctx);
        if (button.dataset.action === 'edit') ctx.onEdit(id);
        if (button.dataset.action === 'delete') ctx.onDelete(id);
        if (button.dataset.action === 'next') {
          const target = nextStage(ctx.stages, candidate.status || 'Applied');
          if (target) ctx.onMoveNext(id, target);
        }
      });
    });
  };

  return { render, bind };
})();
