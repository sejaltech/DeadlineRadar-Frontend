(function() {
  'use strict';

  var RENDER_BACKEND_URL = 'https://deadlineradar-backend.onrender.com/api';
  var LOCAL_BACKEND_URL = 'http://localhost:8080/api';

  /**
   * Determine the API Base URL dynamically:
   * 1. Window runtime override (e.g. window.__ENV__.API_BASE_URL or window.API_BASE_URL)
   * 2. Local development detection (localhost, 127.0.0.1, 0.0.0.0) -> localhost:8080/api
   * 3. Production hosting (Vercel, custom domain) -> Render backend
   */
  function resolveApiBaseUrl() {
    if (typeof window !== 'undefined') {
      // 1. Runtime override if configured
      if (window.__ENV__ && window.__ENV__.API_BASE_URL) {
        return normalizeApiUrl(window.__ENV__.API_BASE_URL);
      }
      if (window.API_BASE_URL) {
        return normalizeApiUrl(window.API_BASE_URL);
      }

      // 2. Localhost detection
      if (window.location && window.location.hostname) {
        var host = window.location.hostname.toLowerCase();
        if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') {
          return LOCAL_BACKEND_URL;
        }
      }
    }

    // 3. Production default: Deployed Render backend
    return RENDER_BACKEND_URL;
  }

  /**
   * Normalizes an API URL to guarantee:
   * - No trailing slashes
   * - Includes /api prefix without duplicate /api/api
   */
  function normalizeApiUrl(url) {
    if (!url || typeof url !== 'string') {
      return RENDER_BACKEND_URL;
    }
    var clean = url.trim().replace(/\/+$/, '');
    if (!clean.endsWith('/api')) {
      clean += '/api';
    }
    return clean;
  }

  var API_BASE_URL = resolveApiBaseUrl();

  angular.module('deadlineRadarApp')
    .constant('APP_CONFIG', {
      API_BASE_URL: API_BASE_URL,
      RENDER_BACKEND_URL: RENDER_BACKEND_URL,
      LOCAL_BACKEND_URL: LOCAL_BACKEND_URL,
      APP_NAME: 'DeadlineRadar',
      STORAGE_KEYS: {
        TOKEN: 'dr_auth_token',
        USER: 'dr_user_data'
      },
      PRIORITIES: ['High', 'Medium', 'Low'],
      STATUSES: ['Pending', 'In Progress', 'Completed'],
      CONFLICT_THRESHOLDS: {
        SAME_DAY_MIN_ASSIGNMENTS: 2,
        DAILY_HOURS_OVERLOAD: 8,
        CLOSE_DEADLINE_DAYS: 2
      }
    });
})();
