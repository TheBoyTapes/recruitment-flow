const Upload = (() => {
  const MAX_SIZE = 5 * 1024 * 1024;
  const TYPES = ['pdf', 'docx'];

  const fmtSize = (bytes) => bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  const ext = (file) => file.name.split('.').pop().toLowerCase();

  const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const validate = (file) => {
    if (!file) return 'Choose a PDF or DOCX file.';
    if (!TYPES.includes(ext(file))) return 'Only PDF and DOCX files are supported.';
    if (file.size > MAX_SIZE) return 'File is too large. Maximum size is 5MB.';
    return '';
  };

  const field = (name, label, value = '', type = 'text') => `
    <div class="fg"><label class="fl">${label}</label><input class="fi" name="${name}" type="${type}" value="${String(value || '').replace(/"/g, '&quot;')}"/></div>`;

  const renderResult = ({ parsed, cvFile, duplicate, jobs, recruiters, isAdmin, currentUser }) => `
    <div class="cv-result">
      <form class="form cv-result-form" id="cvCandidateForm" novalidate>
        ${duplicate ? `<div class="cv-warn">A candidate with this email already exists. Review before saving.</div>` : ''}
        <div class="cv-score"><span>Resume score</span><strong>${parsed.score}%</strong><em>${parsed.confidence} confidence</em></div>
        <div class="form-row">${field('name','Full Name *',parsed.name)}${field('email','Email *',parsed.email,'email')}</div>
        <div class="form-row">${field('phone','Phone',parsed.phone)}${field('role','Current / Last Job Title *',parsed.role)}</div>
        <div class="form-row">${field('experience','Years of Experience',parsed.experience,'number')}${field('location','Location',parsed.location)}</div>
        <div class="fg"><label class="fl">Skills</label><input class="fi" name="skills" value="${String(parsed.skills || '').replace(/"/g, '&quot;')}"/></div>
        <div class="fg"><label class="fl">Education</label><input class="fi" name="education" value="${String(parsed.education || '').replace(/"/g, '&quot;')}"/></div>
        <div class="form-row">
          <div class="fg"><label class="fl">Linked Job</label><select class="fs" name="jobId"><option value="">None</option>${jobs.map(j=>`<option value="${j.id}">${j.title}</option>`).join('')}</select></div>
          <div class="fg"><label class="fl">Assigned Recruiter</label><select class="fs" name="recruiterId" ${isAdmin?'':'disabled'}>${recruiters.map(r=>`<option value="${r.id}"${(r.id===currentUser.id)?' selected':''}>${r.name}</option>`).join('')}</select></div>
        </div>
        <div class="fg"><label class="fl">Notes</label><textarea class="ft" name="notes" placeholder="Notes from CV review...">${parsed.notes || ''}</textarea></div>
        <div class="form-acts"><button type="button" class="btn-s" id="cvBackBtn">Replace CV</button><button type="submit" class="btn-p">Confirm & Create Candidate</button></div>
      </form>
      <aside class="cv-preview">
        <div class="cv-file-mini"><strong>${cvFile.name}</strong><span>${fmtSize(cvFile.size)}</span></div>
        <div class="cv-tags">${String(parsed.skills || '').split(',').filter(Boolean).slice(0,10).map(s=>`<span>${s.trim()}</span>`).join('') || '<span>No skills detected</span>'}</div>
        <pre>${(parsed.rawText || 'Could not fully extract data. You can still complete the form manually.').slice(0,3500)}</pre>
      </aside>
    </div>`;

  const openCandidateUpload = ({ jobs, recruiters, isAdmin, currentUser, existingCandidates, onCreate }) => {
    let progressTimer = null;
    UI.openModal('Upload CV', `
      <div class="cv-upload">
        <input type="file" id="cvFileInput" accept=".pdf,.docx" hidden/>
        <div class="cv-drop" id="cvDrop">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="42" height="42"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>
          <strong>Drag & drop CV or click to upload</strong>
          <span>PDF or DOCX, up to 5MB</span>
        </div>
        <div class="cv-file" id="cvFileBox" style="display:none"><div><strong id="cvFileName"></strong><span id="cvFileSize"></span></div><div class="cv-progress"><i id="cvProgress"></i></div></div>
        <div class="cv-error" id="cvError"></div>
        <div id="cvParsedArea"></div>
      </div>
    `, () => {
      document.querySelector('.modal').style.maxWidth = '980px';
      const input = document.getElementById('cvFileInput');
      const drop = document.getElementById('cvDrop');
      const error = document.getElementById('cvError');
      const fileBox = document.getElementById('cvFileBox');
      const progress = document.getElementById('cvProgress');
      const area = document.getElementById('cvParsedArea');

      const reset = () => {
        clearInterval(progressTimer);
        area.innerHTML = '';
        fileBox.style.display = 'none';
        progress.style.width = '0%';
        error.textContent = '';
      };

      const handle = async (file) => {
        reset();
        const problem = validate(file);
        if (problem) { error.textContent = problem; return; }
        document.getElementById('cvFileName').textContent = file.name;
        document.getElementById('cvFileSize').textContent = fmtSize(file.size);
        fileBox.style.display = 'block';
        let pct = 8;
        progressTimer = setInterval(() => {
          pct = Math.min(92, pct + Math.random() * 18);
          progress.style.width = `${pct}%`;
        }, 160);
        area.innerHTML = `<div class="cv-parsing"><span></span>Parsing CV...</div>`;
        let parsed;
        try {
          parsed = await Parser.parse(file);
        } catch (e) {
          parsed = Parser.extract('');
          error.textContent = 'Could not fully extract data. You can complete the form manually.';
        }
        const data = await toBase64(file);
        clearInterval(progressTimer);
        progress.style.width = '100%';
        const cvFile = { name: file.name, type: file.type || ext(file), size: file.size, data, uploadedAt: new Date().toISOString() };
        const duplicate = parsed.email && existingCandidates().some(c => String(c.email || '').toLowerCase() === parsed.email.toLowerCase());
        setTimeout(() => {
          area.innerHTML = renderResult({ parsed, cvFile, duplicate, jobs, recruiters, isAdmin, currentUser });
          document.getElementById('cvBackBtn').onclick = () => { reset(); input.click(); };
          document.getElementById('cvCandidateForm').onsubmit = (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            if (!UI.validate(form,[{name:'name',label:'Name'},{name:'email',label:'Email'},{name:'role',label:'Role'}])) return;
            const candidate = Object.fromEntries(new FormData(form).entries());
            if (!isAdmin) candidate.recruiterId = currentUser.id;
            candidate.status = 'Applied';
            candidate.source = candidate.source || 'Other';
            candidate.cvFile = cvFile;
            onCreate(candidate);
          };
        }, 250);
      };

      drop.onclick = () => input.click();
      input.onchange = (event) => handle(event.target.files[0]);
      ['dragenter','dragover'].forEach(type => drop.addEventListener(type, (event) => { event.preventDefault(); drop.classList.add('over'); }));
      ['dragleave','drop'].forEach(type => drop.addEventListener(type, (event) => { event.preventDefault(); drop.classList.remove('over'); }));
      drop.addEventListener('drop', (event) => handle(event.dataTransfer.files[0]));
    });
  };

  const download = (cvFile) => {
    if (!cvFile?.data) return;
    const link = document.createElement('a');
    link.href = cvFile.data;
    link.download = cvFile.name || 'candidate-cv';
    link.click();
  };

  const view = (cvFile) => {
    if (!cvFile?.data) return;
    const win = window.open();
    if (win) win.document.write(`<iframe src="${cvFile.data}" style="border:0;width:100%;height:100vh"></iframe>`);
  };

  return { openCandidateUpload, download, view };
})();
