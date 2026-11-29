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

        vm.markAsRead = function(notification) {
          if (!notification || notification.isRead) return;
          notification.isRead = true;
          NotificationService.markAsRead(notification.id);
          ToastService.info('Notification marked as read.');
        };

        // Backward compatibility
        vm.dismissNotification = vm.markAsRead;
        vm.dismiss = function(id) {
          var n = vm.notifications.find(function(item) { return item.id === id; });
          if (n) {
            vm.markAsRead(n);
          } else {
            NotificationService.markAsRead(id);
          }
        };

        vm.markAllAsRead = function() {
          NotificationService.markAllAsRead(vm.notifications);
          ToastService.info('All notifications marked as read.');
        };

        vm.clearAllDismissed = vm.markAllAsRead;

        vm.resetView = function() {
          vm.activeTab = 'ALL';
          // Reset View must not restore unread status
        };

        vm.resetDismissed = vm.resetView;

        vm.getUnreadCount = function() {
          return vm.notifications.filter(function(n) {
            return !n.isRead;
          }).length;
        };

        vm.getVisibleNotifications = function() {
          return vm.notifications.filter(function(n) {
            if (vm.activeTab === 'ALL') return true;
            return n.type === vm.activeTab;
          });
        };

        vm.getTabCount = function(type) {
          return vm.notifications.filter(function(n) {
            if (type === 'ALL') return true;
            return n.type === type;
          }).length;
        };

        // Initialize
        vm.loadData();
      }]);
})();
