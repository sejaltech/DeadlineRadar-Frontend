(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('ApiService', ['$http', '$q', 'APP_CONFIG', 'ToastService', function($http, $q, APP_CONFIG, ToastService) {
      var baseUrl = APP_CONFIG.API_BASE_URL;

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
        if (response.status === 0 || response.status === -1) return 'Unable to reach backend server. Please verify backend is running on http://localhost:8080.';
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
          return $http.get(baseUrl + endpoint, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        post: function(endpoint, data, params) {
          return $http.post(baseUrl + endpoint, data, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        put: function(endpoint, data, params) {
          return $http.put(baseUrl + endpoint, data, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        patch: function(endpoint, data, params) {
          return $http.patch(baseUrl + endpoint, data, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        delete: function(endpoint, params) {
          return $http.delete(baseUrl + endpoint, { params: params })
            .then(handleSuccess)
            .catch(handleError);
        },

        extractErrorMessage: extractErrorMessage
      };
    }]);
})();
