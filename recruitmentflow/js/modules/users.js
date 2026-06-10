const Users = (() => {
  const KEY = 'rf_recruiters';

  const normalizeRole = (role) => role === 'User' ? 'Recruiter' : (role || 'Recruiter');
  const normalizeStatus = (status) => status === 'Revoked' ? 'Revoked' : 'Active';

  const getAll = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch (e) {
      return [];
    }
  };

  const saveAll = (users) => localStorage.setItem(KEY, JSON.stringify(users));

  const nextUserId = () => {
    const max = getAll().reduce((n, user) => {
      const match = String(user.id || '').match(/^USR(\d+)$/);
      return match ? Math.max(n, Number(match[1])) : n;
    }, 0);
    return `USR${String(max + 1).padStart(3, '0')}`;
  };

  const findByEmail = (email) => getAll().find((user) => String(user.email || '').toLowerCase() === String(email || '').toLowerCase()) || null;
  const findById = (id) => getAll().find((user) => user.id === id) || null;

  const upsert = (user) => {
    const users = getAll();
    const now = new Date().toISOString();
    const record = {
      ...user,
      role: normalizeRole(user.role),
      status: normalizeStatus(user.status),
      updatedAt: now
    };
    const index = users.findIndex((existing) => existing.id === record.id);
    if (index >= 0) users[index] = { ...users[index], ...record };
    else users.push({ ...record, id: record.id || nextUserId(), createdAt: now });
    saveAll(users);
    return index >= 0 ? users[index] : users[users.length - 1];
  };

  const remove = (id) => saveAll(getAll().filter((user) => user.id !== id));

  return { KEY, getAll, saveAll, findByEmail, findById, upsert, remove, normalizeRole, normalizeStatus, nextUserId };
})();
