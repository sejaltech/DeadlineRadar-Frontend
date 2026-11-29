(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('MainController', ['$rootScope', '$location', '$timeout', 'AuthService', 'ToastService', 'AssignmentService', 'NotificationService',
      function($rootScope, $location, $timeout, AuthService, ToastService, AssignmentService, NotificationService) {
        var vm = this;

        vm.isSidebarCollapsed = false;
        vm.isMobileSidebarOpen = false;
        vm.notificationBadgeCount = 0;

        // Floating Study Companion Mascot ("Nimbus the Study Cloud")
        vm.isCompanionVisible = true;
        vm.isCompanionBubbleOpen = true;
        vm.companionIndex = 0;
        vm.companionMessages = [
          '✨ Ready for a productive study session today!',
          '🎯 Small steps make big deadlines easy to manage.',
          '💧 Hydration check! Take a quick sip of water.',
          '🌟 You are in control of your academic journey.',
          '🧠 Pro tip: check the Deadline Radar for crunch zones!'
        ];
        vm.companionMessage = vm.companionMessages[0];

        vm.toggleCompanion = function() {
          vm.isCompanionBubbleOpen = !vm.isCompanionBubbleOpen;
          if (vm.isCompanionBubbleOpen) {
            vm.nextCompanionMessage();
          }
        };

        vm.nextCompanionMessage = function() {
          vm.companionIndex = (vm.companionIndex + 1) % vm.companionMessages.length;
          vm.companionMessage = vm.companionMessages[vm.companionIndex];
        };

        // Assignment Completion Confetti Celebration
        vm.confettiActive = false;
        vm.confettiPieces = [];
        var pastelColors = ['#DDD0FA', '#F9D0E2', '#FFDCC5', '#C9EDDF', '#D1E4FF', '#FFF0B8'];

        vm.triggerCelebration = function(title) {
          var pieces = [];
          for (var i = 0; i < 35; i++) {
            var tx = (Math.random() - 0.5) * 600;
            var ty = -Math.random() * 450 - 50;
            var tr = Math.random() * 720 - 360;
            var color = pastelColors[Math.floor(Math.random() * pastelColors.length)];
            pieces.push({
              left: (50 + (Math.random() - 0.5) * 20) + '%',
              top: '60%',
              tx: tx + 'px',
              ty: ty + 'px',
              tr: tr + 'deg',
              color: color,
              size: (Math.random() * 8 + 6) + 'px'
            });
          }
          vm.confettiPieces = pieces;
          vm.confettiActive = true;

          ToastService.success('Woohoo! 🎉 "' + (title || 'Assignment') + '" marked as Completed! Great job staying ahead.');

          $timeout(function() {
            vm.confettiActive = false;
            vm.confettiPieces = [];
          }, 2400);
        };

        $rootScope.$on('celebrate:confetti', function(event, data) {
          vm.triggerCelebration(data && data.title ? data.title : 'Assignment');
        });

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
                vm.notificationBadgeCount = notes.unreadCount;
              })
              .catch(function() {
                vm.notificationBadgeCount = 0;
              });
          } else {
            vm.notificationBadgeCount = 0;
          }
        };

        // Reactive notification badge updates
        $rootScope.$on('notifications:updated', function(event, data) {
          if (data && typeof data.unreadCount === 'number') {
            vm.notificationBadgeCount = data.unreadCount;
          } else {
            vm.refreshNotificationBadge();
          }
        });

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
