/**
 * Storage Module
 * Handles all LocalStorage operations with a clean API
 */

const Storage = (() => {
  const KEYS = {
    CANDIDATES: 'rf_candidates',
    JOBS: 'rf_jobs',
    CLIENTS: 'rf_clients',
    INTERVIEWS: 'rf_interviews',
    OFFERS: 'rf_offers',
    PLACEMENTS: 'rf_placements',
    ACTIVITY: 'rf_activity',
    SETTINGS: 'rf_settings'
  };

  /**
   * Generate a unique ID
   */
  const generateId = () => {
    return 'rf_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
  };

  /**
   * Get data from localStorage
   */
  const get = (key) => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error(`Storage.get error for key ${key}:`, e);
      return [];
    }
  };

  /**
   * Set data in localStorage
   */
  const set = (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error(`Storage.set error for key ${key}:`, e);
      return false;
    }
  };

  /**
   * Add a record (auto-assign ID and timestamps)
   */
  const add = (key, record) => {
    const data = get(key);
    const newRecord = {
      ...record,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.push(newRecord);
    set(key, data);
    return newRecord;
  };

  /**
   * Update a record by ID
   */
  const update = (key, id, updates) => {
    const data = get(key);
    const idx = data.findIndex(r => r.id === id);
    if (idx === -1) return null;
    data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() };
    set(key, data);
    return data[idx];
  };

  /**
   * Delete a record by ID
   */
  const remove = (key, id) => {
    const data = get(key);
    const filtered = data.filter(r => r.id !== id);
    set(key, filtered);
    return filtered;
  };

  /**
   * Find a record by ID
   */
  const findById = (key, id) => {
    const data = get(key);
    return data.find(r => r.id === id) || null;
  };

  /**
   * Export all data as JSON
   */
  const exportAll = () => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      data: {}
    };
    Object.entries(KEYS).forEach(([name, key]) => {
      exportData.data[name] = get(key);
    });
    return JSON.stringify(exportData, null, 2);
  };

  /**
   * Import all data from JSON
   */
  const importAll = (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed.data) throw new Error('Invalid format');
      Object.entries(parsed.data).forEach(([name, records]) => {
        if (KEYS[name]) {
          set(KEYS[name], records);
        }
      });
      return true;
    } catch (e) {
      console.error('Import error:', e);
      return false;
    }
  };

  /**
   * Log activity
   */
  const logActivity = (text, type = 'blue') => {
    const activities = get(KEYS.ACTIVITY);
    const newActivity = {
      id: generateId(),
      text,
      type,
      timestamp: new Date().toISOString()
    };
    activities.unshift(newActivity);
    // Keep only last 50 activities
    set(KEYS.ACTIVITY, activities.slice(0, 50));
    return newActivity;
  };

  return {
    KEYS,
    generateId,
    get,
    set,
    add,
    update,
    remove,
    findById,
    exportAll,
    importAll,
    logActivity
  };
})();