const Auth = (() => {
  const DEFAULT_ADMIN = {
    id: 'USR001',
    name: 'System Admin',
    email: 'admin@system.com',
    role: 'Admin',
    status: 'Active',
    commissionRate: 10
  };

  const hashPassword = (password, email = '') => {
    const raw = `${String(email).trim().toLowerCase()}::${password}::recruitflow`;
    return `rfh_${btoa(unescape(encodeURIComponent(raw))).split('').reverse().join('')}`;
  };

  const ensureDefaultAdmin = () => {
    const users = Users.getAll();
    const migrated = users.map((user, index) => ({
      ...user,
      id: user.id || `USR${String(index + 1).padStart(3, '0')}`,
      role: Users.normalizeRole(user.role),
      status: Users.normalizeStatus(user.status || 'Active'),
      password: String(user.password || '').startsWith('rfh_')
        ? user.password
        : hashPassword(user.password || (index === 0 && user.email === DEFAULT_ADMIN.email ? 'admin123' : 'password123'), user.email)
    }));

    if (!migrated.some((user) => String(user.email || '').toLowerCase() === DEFAULT_ADMIN.email)) {
      migrated.unshift({
        ...DEFAULT_ADMIN,
        password: hashPassword('admin123', DEFAULT_ADMIN.email),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    Users.saveAll(migrated);
  };

  const login = ({ email, password, remember = true }) => {
    if (!email.trim() || !password.trim()) return { ok: false, field: !email.trim() ? 'email' : 'password', message: 'Email and password are required.' };
    const user = Users.findByEmail(email);
    if (!user) return { ok: false, field: 'email', message: 'No account found for this email.' };
    if (user.status === 'Revoked') return { ok: false, field: 'email', message: 'This account has been revoked. Contact an admin.' };
    if (user.password !== hashPassword(password, user.email)) return { ok: false, field: 'password', message: 'Incorrect password.' };
    Session.set(user.id, remember);
    return { ok: true, user };
  };

  const logout = () => Session.clear();

  const currentUser = () => {
    const session = Session.get();
    if (!session?.userId) return null;
    const user = Users.findById(session.userId);
    if (!user || user.status === 'Revoked') {
      Session.clear();
      return null;
    }
    return user;
  };

  return { DEFAULT_ADMIN, ensureDefaultAdmin, hashPassword, login, logout, currentUser };
})();
