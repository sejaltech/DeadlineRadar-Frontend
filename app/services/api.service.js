(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('ApiService', ['$http', '$q', 'APP_CONFIG', 'ToastService', function($http, $q, APP_CONFIG, ToastService) {
      var baseUrl = APP_CONFIG.API_BASE_URL;

      /**
       * Safely builds the target request URL, ensuring:
       * - No double slashes (e.g., https://host/api//endpoint)
       * - No duplicate /api prefix if endpoint begins with /api
       * - Proper leading slash for endpoint
       */
      function buildUrl(endpoint) {
        if (!endpoint) return baseUrl;
        var cleanBase = (baseUrl || '').replace(/\/+$/, '');
        var path = endpoint.trim();
        // Remove redundant leading /api if present
        if (path.startsWith('/api/')) {
          path = path.substring(4);
        } else if (path === '/api') {
          path = '';
        }
        if (path && !path.startsWith('/') && !path.startsWith('?')) {
          path = '/' + path;
        }
        return cleanBase + path;
      }

      function extractErrorMessage(response) {
        if (!response) return 'An unexpected error occurred.';
        if (response.data) {
          if (typeof response.data === 'string') return response.data;
          if (response.data.message) return response.data.message;
          if (response.data.error) return response.data.error;
          if (response.data.details && response.data.details.length) {
            return response.data.details.join(', ');
          }
        }
        if (response.status === 404) return 'The requested resource was not found.';
        if (response.status === 400) return 'Invalid request data. Please check your inputs.';
        if (response.status === 401) return 'Session expired or invalid credentials. Please log in again.';
        if (response.status === 409) return 'A resource with these details already exists.';
        if (response.status === 0 || response.status === -1) {
          var isLocal = typeof window !== 'undefined' && window.location && 
                        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
          return isLocal
            ? 'Unable to reach backend server. Please verify backend is running on http://localhost:8080.'
            : 'Unable to reach live backend. The Render service may be waking up from cold start. Please wait a moment and retry.';
        }
        return 'Server returned error status ' + response.status;
      }

      function handleSuccess(response) {
        return response.data;
      }

      function handleError(response) {
        var msg = extractErrorMessage(response);
        return $q.reject({
          status: response.status,
          message: msg,
          raw: response
        });
      }

      return {
        get: function(endpoint, params) {
          return $http.get(buildUrl(endpoint), { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        post: function(endpoint, data, params) {
          return $http.post(buildUrl(endpoint), data, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        put: function(endpoint, data, params) {
          return $http.put(buildUrl(endpoint), data, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        patch: function(endpoint, data, params) {
          return $http.patch(buildUrl(endpoint), data, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        delete: function(endpoint, params) {
          return $http.delete(buildUrl(endpoint), { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        getBaseUrl: function() {
          return baseUrl;
        },

        buildUrl: buildUrl,
        extractErrorMessage: extractErrorMessage
      };
    }]);
})();
