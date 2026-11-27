(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('LandingController', ['$location', 'AuthService', function($location, AuthService) {
      var vm = this;

      vm.isAuthenticated = AuthService.isAuthenticated();

      // If already logged in, redirect directly to dashboard
      if (vm.isAuthenticated) {
        $location.path('/dashboard');
        return;
      }

      vm.getStarted = function() {
        if (vm.isAuthenticated) {
          $location.path('/dashboard');
        } else {
          $location.path('/register');
        }
      };

      vm.goToLogin = function() {
        $location.path('/login');
      };
    }]);
})();
