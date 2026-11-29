(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('LandingController', ['$location', '$window', 'AuthService', function($location, $window, AuthService) {
      var vm = this;

      vm.isAuthenticated = AuthService.isAuthenticated();
      vm.isMobileNavOpen = false;

      // If already logged in, redirect directly to dashboard
      if (vm.isAuthenticated) {
        $location.path('/dashboard');
        return;
      }

      vm.toggleMobileNav = function() {
        vm.isMobileNavOpen = !vm.isMobileNavOpen;
      };

      vm.closeMobileNav = function() {
        vm.isMobileNavOpen = false;
      };

      vm.scrollTo = function(sectionId) {
        vm.isMobileNavOpen = false;
        var el = document.getElementById(sectionId);
        if (el) {
          var headerOffset = 85;
          var rect = el.getBoundingClientRect();
          var scrollTop = $window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
          var offsetPosition = rect.top + scrollTop - headerOffset;

          $window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      };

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
