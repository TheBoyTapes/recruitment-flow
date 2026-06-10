const Session = (() => {
  const KEY = 'rf_session';

  const get = () => {
    try {
      const data = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  };

  const set = (userId, remember = true) => {
    const payload = JSON.stringify({ userId, signedInAt: new Date().toISOString() });
    const target = remember ? localStorage : sessionStorage;
    clear();
    target.setItem(KEY, payload);
  };

  const clear = () => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  };

  return { get, set, clear };
})();
