(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('NotificationsController', ['AssignmentService', 'NotificationService', 'ToastService',
      function(AssignmentService, NotificationService, ToastService) {
        var vm = this;

        vm.loading = true;
        vm.error = null;
        vm.assignments = [];
        vm.notifications = [];
        vm.dismissedIds = {};

        vm.activeTab = 'ALL'; // 'ALL', 'due_today', 'overdue', 'upcoming', 'conflict'

        vm.loadData = function() {
          vm.loading = true;
          vm.error = null;

          AssignmentService.getAssignments()
            .then(function(assignments) {
              vm.assignments = assignments || [];
              var summary = NotificationService.getNotifications(vm.assignments);
              vm.notifications = summary.list;
            })
            .catch(function(err) {
              vm.error = err.message || 'Failed to generate in-app notifications.';
            })
            .finally(function() {
              vm.loading = false;
            });
        };

        vm.dismiss = function(id) {
          vm.dismissedIds[id] = true;
          ToastService.info('Notification dismissed.');
        };

        vm.clearAllDismissed = function() {
          vm.notifications.forEach(function(n) {
            vm.dismissedIds[n.id] = true;
          });
          ToastService.info('All notifications cleared from view.');
        };

        vm.resetDismissed = function() {
          vm.dismissedIds = {};
        };

        vm.getVisibleNotifications = function() {
          return vm.notifications.filter(function(n) {
            if (vm.dismissedIds[n.id]) return false;
            if (vm.activeTab === 'ALL') return true;
            return n.type === vm.activeTab;
          });
        };

        vm.getTabCount = function(type) {
          return vm.notifications.filter(function(n) {
            if (vm.dismissedIds[n.id]) return false;
            if (type === 'ALL') return true;
            return n.type === type;
          }).length;
        };

        // Initialize
        vm.loadData();
      }]);
})();
