(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('NotificationService', ['$window', '$rootScope', 'WorkloadService', 'ConflictService', 'AuthService',
      function($window, $rootScope, WorkloadService, ConflictService, AuthService) {
        var cachedNotifications = [];
        var cachedUnreadCount = 0;

        function getStorageKey() {
          var user = AuthService.getUser();
          var userId = user ? (user.userId || user.email || 'user') : 'guest';
          return 'dr_read_notifications_' + userId;
        }

        function getReadMap() {
          var key = getStorageKey();
          try {
            var stored = $window.localStorage.getItem(key);
            return stored ? JSON.parse(stored) : {};
          } catch(e) {
            return {};
          }
        }

        function saveReadMap(map) {
          var key = getStorageKey();
          try {
            $window.localStorage.setItem(key, JSON.stringify(map));
          } catch(e) {}
        }

        function buildNotifications(assignments) {
          assignments = assignments || [];
          var todayStr = WorkloadService.getTodayString();
          var notifications = [];

          var activeAssignments = assignments.filter(function(a) {
            return a.status !== 'Completed';
          });

          // 1. Due Today Notifications
          activeAssignments.forEach(function(a) {
            if (a.dueDate === todayStr) {
              notifications.push({
                id: 'DUE_TODAY_' + a.assignmentId,
                type: 'due_today',
                badge: 'Due Today',
                level: 'danger',
                title: 'Due Today: ' + a.title,
                message: 'Assignment for ' + (a.subjectName || 'subject') + ' is due today (' + (a.estimatedHours ? a.estimatedHours + ' hrs est.' : 'no estimate') + ').',
                date: a.dueDate,
                assignmentId: a.assignmentId,
                priority: a.priority
              });
            }
          });

          // 2. Overdue Notifications
          activeAssignments.forEach(function(a) {
            if (a.dueDate && a.dueDate < todayStr) {
              notifications.push({
                id: 'OVERDUE_' + a.assignmentId,
                type: 'overdue',
                badge: 'Overdue',
                level: 'danger',
                title: 'Overdue: ' + a.title,
                message: 'Assignment was due on ' + a.dueDate + ' for ' + (a.subjectName || 'subject') + '. Needs urgent attention.',
                date: a.dueDate,
                assignmentId: a.assignmentId,
                priority: a.priority
              });
            }
          });

          // 3. Upcoming in Next 3 Days
          var d3 = new Date();
          d3.setDate(d3.getDate() + 3);
          var next3Str = d3.toISOString().split('T')[0];

          activeAssignments.forEach(function(a) {
            if (a.dueDate && a.dueDate > todayStr && a.dueDate <= next3Str) {
              notifications.push({
                id: 'UPCOMING_' + a.assignmentId,
                type: 'upcoming',
                badge: 'Upcoming',
                level: 'warning',
                title: 'Upcoming: ' + a.title,
                message: 'Due on ' + a.dueDate + ' for ' + (a.subjectName || 'subject') + ' (' + a.priority + ' Priority).',
                date: a.dueDate,
                assignmentId: a.assignmentId,
                priority: a.priority
              });
            }
          });

          // 4. Detected Conflicts Notifications
          var conflicts = ConflictService.detectConflicts(assignments);
          conflicts.forEach(function(c) {
            notifications.push({
              id: 'CONFLICT_' + c.id,
              type: 'conflict',
              badge: c.severity + ' Conflict',
              level: c.severity === 'High' ? 'danger' : 'warning',
              title: c.title,
              message: c.description,
              date: c.date,
              link: '#/conflicts'
            });
          });

          // Apply persistent read status
          var readMap = getReadMap();
          notifications.forEach(function(n) {
            n.isRead = !!readMap[n.id];
          });

          cachedNotifications = notifications;
          cachedUnreadCount = notifications.filter(function(n) {
            return !n.isRead;
          }).length;

          return {
            list: notifications,
            totalCount: notifications.length,
            unreadCount: cachedUnreadCount,
            overdueCount: notifications.filter(function(n) { return n.type === 'overdue'; }).length,
            dueTodayCount: notifications.filter(function(n) { return n.type === 'due_today'; }).length,
            conflictCount: conflicts.length
          };
        }

        function markAsRead(notificationId) {
          if (!notificationId) return cachedUnreadCount;
          var readMap = getReadMap();
          readMap[notificationId] = true;
          saveReadMap(readMap);

          cachedNotifications.forEach(function(n) {
            if (n.id === notificationId) {
              n.isRead = true;
            }
          });

          cachedUnreadCount = cachedNotifications.filter(function(n) {
            return !n.isRead;
          }).length;

          $rootScope.$broadcast('notifications:updated', {
            unreadCount: cachedUnreadCount,
            list: cachedNotifications
          });

          return cachedUnreadCount;
        }

        function markAllAsRead(list) {
          var targetList = list && list.length ? list : cachedNotifications;
          var readMap = getReadMap();
          targetList.forEach(function(n) {
            readMap[n.id] = true;
            n.isRead = true;
          });
          saveReadMap(readMap);

          cachedUnreadCount = 0;

          $rootScope.$broadcast('notifications:updated', {
            unreadCount: 0,
            list: cachedNotifications
          });

          return 0;
        }

        function getUnreadCount() {
          return cachedUnreadCount;
        }

        function isRead(id) {
          return !!getReadMap()[id];
        }

        return {
          getNotifications: buildNotifications,
          markAsRead: markAsRead,
          markAllAsRead: markAllAsRead,
          getUnreadCount: getUnreadCount,
          isRead: isRead
        };
      }]);
})();
