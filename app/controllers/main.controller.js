(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('MainController', ['$rootScope', '$location', 'AuthService', 'ToastService', 'AssignmentService', 'NotificationService',
      function($rootScope, $location, AuthService, ToastService, AssignmentService, NotificationService) {
        var vm = this;

        vm.isSidebarCollapsed = false;
        vm.isMobileSidebarOpen = false;
        vm.notificationBadgeCount = 0;

        vm.toggleSidebar = function() {
          vm.isSidebarCollapsed = !vm.isSidebarCollapsed;
        };

        vm.toggleMobileSidebar = function() {
          vm.isMobileSidebarOpen = !vm.isMobileSidebarOpen;
        };

        vm.closeMobileSidebar = function() {
          vm.isMobileSidebarOpen = false;
        };

        vm.isActive = function(path) {
          if (path === '/dashboard' && ($location.path() === '/' || $location.path() === '/dashboard')) {
            return $location.path() === '/dashboard';
          }
          return $location.path() === path;
        };

        vm.isAuthenticated = function() {
          return AuthService.isAuthenticated();
        };

        vm.getCurrentUser = function() {
          return AuthService.getUser();
        };

        vm.logout = function() {
          vm.closeMobileSidebar();
          AuthService.logout();
        };

        vm.getToasts = function() {
          return ToastService.getToasts();
        };

        vm.removeToast = function(id) {
          ToastService.remove(id);
        };

        // Update notification count if authenticated
        vm.refreshNotificationBadge = function() {
          if (AuthService.isAuthenticated()) {
            AssignmentService.getAssignments()
              .then(function(assignments) {
                var notes = NotificationService.getNotifications(assignments);
                vm.notificationBadgeCount = notes.totalCount;
              })
              .catch(function() {
                vm.notificationBadgeCount = 0;
              });
          } else {
            vm.notificationBadgeCount = 0;
          }
        };

        // Listen for route changes
        $rootScope.$on('$routeChangeSuccess', function() {
          vm.closeMobileSidebar();
          if (AuthService.isAuthenticated()) {
            vm.refreshNotificationBadge();
          }
        });

        // Listen for login/logout events
        $rootScope.$on('auth:login-success', function() {
          vm.refreshNotificationBadge();
        });

        $rootScope.$on('auth:logout-success', function() {
          vm.notificationBadgeCount = 0;
        });

        // Init
        if (AuthService.isAuthenticated()) {
          vm.refreshNotificationBadge();
        }
      }]);
})();
