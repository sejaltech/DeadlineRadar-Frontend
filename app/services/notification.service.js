(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('NotificationService', ['WorkloadService', 'ConflictService', function(WorkloadService, ConflictService) {
      return {
        getNotifications: function(assignments) {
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

          return {
            list: notifications,
            totalCount: notifications.length,
            overdueCount: notifications.filter(function(n) { return n.type === 'overdue'; }).length,
            dueTodayCount: notifications.filter(function(n) { return n.type === 'due_today'; }).length,
            conflictCount: conflicts.length
          };
        }
      };
    }]);
})();
