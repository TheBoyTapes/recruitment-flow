const Notifications = (() => {
  const show = (title, message = '', type = 'success') => {
    if (window.UI && typeof UI.toast === 'function') UI.toast(title, message, type);
  };

  const interviewSent = () => show('Interview invitation sent successfully', 'Email logged for delivery tracking', 'success');
  const reminderSent = (label) => show(`${label} reminder sent`, 'Candidate reminder email logged', 'info');

  return { show, interviewSent, reminderSent };
})();

window.Notifications = Notifications;
