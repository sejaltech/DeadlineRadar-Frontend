(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('AuthInterceptor', ['$q', '$location', '$window', 'APP_CONFIG', function($q, $location, $window, APP_CONFIG) {
      return {
        request: function(config) {
          // Attach token and user header for API calls
          if (config.url.indexOf(APP_CONFIG.API_BASE_URL) === 0) {
            var token = $window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.TOKEN);
            var userData = null;
            try {
              userData = JSON.parse($window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.USER));
            } catch(e) {}

            if (token) {
              config.headers['Authorization'] = 'Bearer ' + token;
            }
            if (userData && userData.userId) {
              config.headers['X-User-Id'] = userData.userId;
            }
          }
          return config;
        },

        responseError: function(rejection) {
          // If 401 Unauthorized or 403 Forbidden on an API route (except /api/auth/login and /api/auth/register)
          var isAuthEndpoint = rejection.config && (
            rejection.config.url.indexOf('/api/auth/login') !== -1 ||
            rejection.config.url.indexOf('/api/auth/register') !== -1
          );

          if ((rejection.status === 401 || rejection.status === 403) && !isAuthEndpoint) {
            $window.localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.TOKEN);
            $window.localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.USER);
            $location.path('/login');
          }

          return $q.reject(rejection);
        }
      };
    }]);
})();
