const EmailAutomation = (() => {
  const LOG_KEY = 'rf_email_logs';
  const REMINDER_KEY = 'rf_email_reminders_sent';
  const brand = 'TalentIQ';
  const timers = new Map();

  const getLogs = () => {
    try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { return []; }
  };

  const setLogs = (logs) => localStorage.setItem(LOG_KEY, JSON.stringify(logs.slice(0, 250)));

  const esc = (value) => String(value || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);

  const dateText = (interview) => {
    const d = new Date(interview.date);
    if (Number.isNaN(d.getTime())) return 'To be confirmed';
    return d.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const timeText = (interview) => {
    const d = new Date(interview.date);
    if (Number.isNaN(d.getTime())) return 'To be confirmed';
    return d.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
  };

  const typeMeta = {
    invitation: { subject: 'Interview Invitation', heading: 'Your interview is scheduled', intro: 'We are pleased to invite you to the next step in the hiring process.' },
    rescheduled: { subject: 'Interview Rescheduled', heading: 'Your interview has been rescheduled', intro: 'Your interview details have changed. Please use the updated details below.' },
    cancelled: { subject: 'Interview Cancelled', heading: 'Your interview has been cancelled', intro: 'The interview below has been cancelled. Your recruiter will follow up with next steps if needed.' },
    reminder24: { subject: 'Interview Reminder', heading: 'Your interview is tomorrow', intro: 'This is a friendly reminder about your upcoming interview.' },
    reminder1: { subject: 'Interview Reminder', heading: 'Your interview starts soon', intro: 'This is a quick reminder that your interview is coming up soon.' },
    offer: { subject: 'Offer Sent', heading: 'Your offer is ready', intro: 'We are excited to share an update about your application.' },
    rejection: { subject: 'Application Update', heading: 'Update on your application', intro: 'Thank you for the time you invested in the process.' }
  };

  const subjectFor = (type, interview) => {
    const meta = typeMeta[type] || typeMeta.invitation;
    const role = interview.jobRole || interview.role || 'Role';
    const company = interview.company || interview.client || 'Company';
    return `${meta.subject} - ${role} at ${company}`;
  };

  const renderHTML = (type, interview) => {
    const meta = typeMeta[type] || typeMeta.invitation;
    const isVirtual = /virtual|video|zoom|meet|teams/i.test(`${interview.type || ''} ${interview.location || ''}`);
    return `
      <div style="margin:0;background:#f6f8fb;padding:28px 12px;font-family:Inter,Arial,sans-serif;color:#172033">
        <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e6ebf2;border-radius:22px;overflow:hidden">
          <div style="background:#0d1426;color:#ffffff;padding:26px 30px">
            <div style="font-weight:800;font-size:20px;letter-spacing:-.02em">${brand}</div>
            <div style="margin-top:18px;font-size:28px;line-height:1.1;font-weight:800">${esc(meta.heading)}</div>
          </div>
          <div style="padding:30px">
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6">Hi ${esc(interview.candidateName)},</p>
            <p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#475569">${esc(meta.intro)}</p>
            <div style="border:1px solid #e6ebf2;border-radius:18px;padding:18px;background:#fbfdff">
              <div style="font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.08em">Interview details</div>
              <table role="presentation" style="width:100%;margin-top:12px;border-collapse:collapse;font-size:14px">
                <tr><td style="padding:8px 0;color:#64748b">Position</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(interview.jobRole || interview.role)}</td></tr>
                <tr><td style="padding:8px 0;color:#64748b">Company</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(interview.company || interview.client)}</td></tr>
                <tr><td style="padding:8px 0;color:#64748b">Date</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(dateText(interview))}</td></tr>
                <tr><td style="padding:8px 0;color:#64748b">Time</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(timeText(interview))} ${esc(interview.timezone || '')}</td></tr>
                <tr><td style="padding:8px 0;color:#64748b">Type</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(interview.type)}</td></tr>
                <tr><td style="padding:8px 0;color:#64748b">${isVirtual ? 'Meeting link' : 'Location'}</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(interview.location)}</td></tr>
                <tr><td style="padding:8px 0;color:#64748b">Interviewer</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(interview.interviewer)}</td></tr>
              </table>
            </div>
            ${interview.notes ? `<p style="margin:22px 0 0;font-size:14px;line-height:1.7;color:#475569"><strong>Notes:</strong> ${esc(interview.notes)}</p>` : ''}
            <p style="margin:24px 0 0;font-size:15px;line-height:1.7;color:#475569">Please reply if you have any questions or need to make changes.</p>
            <p style="margin:18px 0 0;font-size:15px;line-height:1.7;color:#172033;font-weight:700">${esc(interview.interviewer || 'Recruitment Team')}<br><span style="font-weight:500;color:#64748b">${brand}</span></p>
          </div>
        </div>
      </div>
    `;
  };

  const createProvider = () => ({
    name: window.emailjs ? 'emailjs-ready' : 'demo-local',
    async send(payload) {
      if (window.emailjs && window.TALENTIQ_EMAILJS) {
        return window.emailjs.send(
          window.TALENTIQ_EMAILJS.serviceId,
          window.TALENTIQ_EMAILJS.templateId,
          payload
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 280));
      return { ok: true, demo: true };
    }
  });

  const log = (entry) => {
    const logs = getLogs();
    logs.unshift({
      id: `mail_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...entry
    });
    setLogs(logs);
    return logs[0];
  };

  const send = async (type, interview) => {
    const provider = createProvider();
    const subject = subjectFor(type, interview);
    const html = renderHTML(type, interview);
    const recipient = interview.candidateEmail || interview.email;
    const payload = { to_email: recipient, to_name: interview.candidateName, subject, html, interview };
    try {
      await provider.send(payload);
      return log({ type, subject, recipient, interviewId: interview.id, status: 'Sent', provider: provider.name, html });
    } catch (error) {
      return log({ type, subject, recipient, interviewId: interview.id, status: 'Failed', provider: provider.name, error: error.message || 'Delivery failed', html });
    }
  };

  const calendarURL = (interview) => {
    const start = new Date(interview.date);
    const end = new Date(start.getTime() + 45 * 60000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const text = encodeURIComponent(`Interview: ${interview.jobRole || interview.role} at ${interview.company || interview.client}`);
    const details = encodeURIComponent(`Candidate: ${interview.candidateName}\nInterviewer: ${interview.interviewer || ''}\n${interview.notes || ''}`);
    const location = encodeURIComponent(interview.location || '');
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${fmt(start)}/${fmt(end)}&details=${details}&location=${location}`;
  };

  const downloadICS = (interview) => {
    const start = new Date(interview.date);
    const end = new Date(start.getTime() + 45 * 60000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const clean = (value) => String(value || '').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TalentIQ//Interview Automation//EN',
      'BEGIN:VEVENT',
      `UID:${interview.id || Date.now()}@talentiq.local`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${clean(`Interview: ${interview.jobRole || interview.role || 'Candidate'}`)}`,
      `LOCATION:${clean(interview.location || '')}`,
      `DESCRIPTION:${clean(`Candidate: ${interview.candidateName}\\nCompany: ${interview.company || interview.client || ''}\\nInterviewer: ${interview.interviewer || ''}\\n${interview.notes || ''}`)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `talentiq-interview-${(interview.candidateName || 'candidate').replace(/\W+/g, '-').toLowerCase()}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  };

  const reminderSent = () => {
    try { return JSON.parse(localStorage.getItem(REMINDER_KEY) || '{}'); } catch (e) { return {}; }
  };

  const markReminder = (key) => {
    const sent = reminderSent();
    sent[key] = new Date().toISOString();
    localStorage.setItem(REMINDER_KEY, JSON.stringify(sent));
  };

  const scheduleReminders = (interviews = []) => {
    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
    const sent = reminderSent();
    const now = Date.now();
    interviews.forEach((interview) => {
      if (!interview || !interview.id || !['Scheduled', 'Confirmed', 'Pending'].includes(interview.status || 'Scheduled')) return;
      const at = new Date(interview.date).getTime();
      if (!Number.isFinite(at) || at <= now) return;
      [
        { type: 'reminder24', label: '24-hour', offset: 24 * 60 * 60 * 1000 },
        { type: 'reminder1', label: '1-hour', offset: 60 * 60 * 1000 }
      ].forEach((reminder) => {
        const due = at - reminder.offset;
        const key = `${interview.id}:${reminder.type}`;
        if (sent[key] || due <= now) return;
        const delay = due - now;
        const timer = setTimeout(async () => {
          await send(reminder.type, interview);
          markReminder(key);
          if (window.Notifications) Notifications.reminderSent(reminder.label);
        }, delay);
        timers.set(key, timer);
      });
    });
  };

  return { send, getLogs, renderHTML, calendarURL, downloadICS, scheduleReminders };
})();

window.EmailAutomation = EmailAutomation;
