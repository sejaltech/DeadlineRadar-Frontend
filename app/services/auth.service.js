(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('AuthService', ['$window', '$rootScope', '$location', 'ApiService', 'APP_CONFIG', 'ToastService',
      function($window, $rootScope, $location, ApiService, APP_CONFIG, ToastService) {
        var currentUser = null;

        function init() {
          var stored = $window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.USER);
          var token = $window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.TOKEN);
          if (stored && token) {
            try {
              currentUser = JSON.parse(stored);
              $rootScope.currentUser = currentUser;
            } catch(e) {
              currentUser = null;
              $rootScope.currentUser = null;
            }
          }
        }
        init();

        function setSession(authData) {
          if (!authData || !authData.token) return;
          $window.localStorage.setItem(APP_CONFIG.STORAGE_KEYS.TOKEN, authData.token);
          var user = {
            userId: authData.userId,
            name: authData.name,
            email: authData.email
          };
          $window.localStorage.setItem(APP_CONFIG.STORAGE_KEYS.USER, JSON.stringify(user));
          currentUser = user;
          $rootScope.currentUser = user;
          $rootScope.$broadcast('auth:login-success', user);
        }

        function clearSession() {
          $window.localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.TOKEN);
          $window.localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.USER);
          currentUser = null;
          $rootScope.currentUser = null;
          $rootScope.$broadcast('auth:logout-success');
        }

        return {
          register: function(data) {
            return ApiService.post('/auth/register', data)
              .then(function(response) {
                setSession(response);
                ToastService.success('Welcome to DeadlineRadar, ' + response.name + '!', 'Registration Successful');
                return response;
              });
          },

          login: function(credentials) {
            return ApiService.post('/auth/login', credentials)
              .then(function(response) {
                setSession(response);
                ToastService.success('Welcome back, ' + response.name + '!', 'Login Successful');
                return response;
              });
          },

          fetchCurrentUser: function() {
            return ApiService.get('/auth/me')
              .then(function(user) {
                currentUser = user;
                $rootScope.currentUser = user;
                $window.localStorage.setItem(APP_CONFIG.STORAGE_KEYS.USER, JSON.stringify(user));
                return user;
              });
          },

          getUser: function() {
            if (!currentUser) {
              var stored = $window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.USER);
              if (stored) {
                try { currentUser = JSON.parse(stored); } catch(e) {}
              }
            }
            return currentUser;
          },

          getToken: function() {
            return $window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.TOKEN);
          },

          isAuthenticated: function() {
            var token = $window.localStorage.getItem(APP_CONFIG.STORAGE_KEYS.TOKEN);
            return !!token;
          },

          logout: function() {
            clearSession();
            ToastService.info('You have been logged out safely.', 'Logged Out');
            $location.path('/login');
          }
        };
      }]);
})();
