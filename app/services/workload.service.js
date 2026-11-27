(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('WorkloadService', ['APP_CONFIG', function(APP_CONFIG) {
      function getTodayString() {
        var d = new Date();
        var year = d.getFullYear();
        var month = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return year + '-' + month + '-' + day;
      }

      function isOverdue(assignment, todayStr) {
        if (!assignment || assignment.status === 'Completed') return false;
        if (!assignment.dueDate) return false;
        return assignment.dueDate < todayStr;
      }

      function isDueToday(assignment, todayStr) {
        if (!assignment || assignment.status === 'Completed') return false;
        return assignment.dueDate === todayStr;
      }

      return {
        getTodayString: getTodayString,
        isOverdue: isOverdue,
        isDueToday: isDueToday,

        analyze: function(assignments, subjects) {
          var todayStr = getTodayString();
          assignments = assignments || [];
          subjects = subjects || [];

          var stats = {
            total: assignments.length,
            pending: 0,
            inProgress: 0,
            completed: 0,
            overdue: 0,
            dueToday: 0,
            upcoming3Days: 0,

            totalHours: 0,
            pendingHours: 0,
            inProgressHours: 0,
            completedHours: 0,
            overdueHours: 0,

            completionRate: 0,
            hoursCompletionRate: 0,

            priorityDistribution: {
              High: { count: 0, hours: 0 },
              Medium: { count: 0, hours: 0 },
              Low: { count: 0, hours: 0 }
            },

            statusDistribution: {
              Pending: 0,
              'In Progress': 0,
              Completed: 0
            },

            subjectWorkload: {},
            dailyWorkload: {},
            weeklyWorkload: []
          };

          // Initialize subjects in subjectWorkload
          subjects.forEach(function(s) {
            stats.subjectWorkload[s.subjectId] = {
              subjectId: s.subjectId,
              subjectName: s.subjectName,
              totalAssignments: 0,
              pendingCount: 0,
              completedCount: 0,
              totalHours: 0,
              pendingHours: 0,
              completedHours: 0
            };
          });

          // Helper for 3 days forward
          var d3 = new Date();
          d3.setDate(d3.getDate() + 3);
          var threeDaysStr = d3.toISOString().split('T')[0];

          assignments.forEach(function(item) {
            var hours = Number(item.estimatedHours) || 0;
            var isComp = item.status === 'Completed';
            var isInProg = item.status === 'In Progress';
            var isPend = item.status === 'Pending';

            stats.totalHours += hours;

            if (isComp) {
              stats.completed++;
              stats.completedHours += hours;
              stats.statusDistribution.Completed++;
            } else if (isInProg) {
              stats.inProgress++;
              stats.inProgressHours += hours;
              stats.statusDistribution['In Progress']++;
            } else {
              stats.pending++;
              stats.pendingHours += hours;
              stats.statusDistribution.Pending++;
            }

            // Check overdue
            if (isOverdue(item, todayStr)) {
              stats.overdue++;
              stats.overdueHours += hours;
            }

            // Check due today
            if (isDueToday(item, todayStr)) {
              stats.dueToday++;
            }

            // Check upcoming 3 days
            if (!isComp && item.dueDate >= todayStr && item.dueDate <= threeDaysStr) {
              stats.upcoming3Days++;
            }

            // Priority distribution
            var prio = item.priority || 'Medium';
            if (!stats.priorityDistribution[prio]) {
              stats.priorityDistribution[prio] = { count: 0, hours: 0 };
            }
            stats.priorityDistribution[prio].count++;
            stats.priorityDistribution[prio].hours += hours;

            // Subject breakdown
            var subId = item.subjectId;
            if (!stats.subjectWorkload[subId]) {
              stats.subjectWorkload[subId] = {
                subjectId: subId,
                subjectName: item.subjectName || ('Subject #' + subId),
                totalAssignments: 0,
                pendingCount: 0,
                completedCount: 0,
                totalHours: 0,
                pendingHours: 0,
                completedHours: 0
              };
            }
            var subObj = stats.subjectWorkload[subId];
            subObj.totalAssignments++;
            subObj.totalHours += hours;
            if (isComp) {
              subObj.completedCount++;
              subObj.completedHours += hours;
            } else {
              subObj.pendingCount++;
              subObj.pendingHours += hours;
            }

            // Daily Workload
            if (item.dueDate) {
              if (!stats.dailyWorkload[item.dueDate]) {
                stats.dailyWorkload[item.dueDate] = {
                  date: item.dueDate,
                  totalHours: 0,
                  pendingHours: 0,
                  assignments: [],
                  isHeavy: false
                };
              }
              var dayObj = stats.dailyWorkload[item.dueDate];
              dayObj.totalHours += hours;
              if (!isComp) dayObj.pendingHours += hours;
              dayObj.assignments.push(item);
              if (dayObj.pendingHours >= APP_CONFIG.CONFLICT_THRESHOLDS.DAILY_HOURS_OVERLOAD || dayObj.assignments.length >= 3) {
                dayObj.isHeavy = true;
              }
            }
          });

          // Rates
          stats.completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
          stats.hoursCompletionRate = stats.totalHours > 0 ? Math.round((stats.completedHours / stats.totalHours) * 100) : 0;

          // Round hours
          stats.totalHours = Math.round(stats.totalHours * 10) / 10;
          stats.pendingHours = Math.round(stats.pendingHours * 10) / 10;
          stats.inProgressHours = Math.round(stats.inProgressHours * 10) / 10;
          stats.completedHours = Math.round(stats.completedHours * 10) / 10;
          stats.overdueHours = Math.round(stats.overdueHours * 10) / 10;

          return stats;
        }
      };
    }]);
})();
