(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('ConflictService', ['APP_CONFIG', 'WorkloadService', function(APP_CONFIG, WorkloadService) {
      return {
        detectConflicts: function(assignments) {
          assignments = assignments || [];
          var todayStr = WorkloadService.getTodayString();
          var conflicts = [];

          // Only evaluate active (Pending or In Progress) assignments
          var activeAssignments = assignments.filter(function(a) {
            return a.status !== 'Completed';
          });

          // 1. Group active assignments by dueDate
          var dateMap = {};
          activeAssignments.forEach(function(a) {
            if (!a.dueDate) return;
            if (!dateMap[a.dueDate]) {
              dateMap[a.dueDate] = [];
            }
            dateMap[a.dueDate].push(a);
          });

          // RULE 1: Multiple Assignments Due on Same Day (>= 2)
          Object.keys(dateMap).forEach(function(date) {
            var items = dateMap[date];
            if (items.length >= APP_CONFIG.CONFLICT_THRESHOLDS.SAME_DAY_MIN_ASSIGNMENTS) {
              var dayHours = items.reduce(function(sum, x) {
                return sum + (Number(x.estimatedHours) || 0);
              }, 0);
              dayHours = Math.round(dayHours * 10) / 10;

              var severity = 'Medium';
              if (items.length >= 3 || dayHours >= APP_CONFIG.CONFLICT_THRESHOLDS.DAILY_HOURS_OVERLOAD) {
                severity = 'High';
              }

              conflicts.push({
                id: 'SAME_DAY_' + date,
                rule: 'Same-Day Deadline Conflict',
                type: 'same_day',
                severity: severity,
                date: date,
                title: items.length + ' Assignments Clashing on ' + date,
                description: 'You have ' + items.length + ' pending assignments due on the same day with a combined estimated workload of ' + dayHours + ' hours.',
                affectedAssignments: items,
                totalHours: dayHours,
                recommendation: 'Plan ahead and begin drafting the highest priority assignment at least 2 days early to avoid last-minute rush.'
              });
            }
          });

          // RULE 2: Excessive Daily Workload (> 8 hours on a single day)
          Object.keys(dateMap).forEach(function(date) {
            var items = dateMap[date];
            var dayHours = items.reduce(function(sum, x) {
              return sum + (Number(x.estimatedHours) || 0);
            }, 0);
            dayHours = Math.round(dayHours * 10) / 10;

            if (dayHours > APP_CONFIG.CONFLICT_THRESHOLDS.DAILY_HOURS_OVERLOAD) {
              // Check if not already added by rule 1 with high severity
              var existing = conflicts.find(function(c) {
                return c.type === 'same_day' && c.date === date;
              });
              if (!existing) {
                conflicts.push({
                  id: 'OVERLOAD_' + date,
                  rule: 'Excessive Daily Workload',
                  type: 'overload',
                  severity: 'High',
                  date: date,
                  title: 'Excessive Workload Alert (' + dayHours + ' hrs) on ' + date,
                  description: 'Estimated workload for ' + date + ' exceeds ' + APP_CONFIG.CONFLICT_THRESHOLDS.DAILY_HOURS_OVERLOAD + ' hours. This significantly exceeds standard daily student study capacity.',
                  affectedAssignments: items,
                  totalHours: dayHours,
                  recommendation: 'Break down larger tasks and complete foundational research earlier in the week.'
                });
              }
            }
          });

          // RULE 3: Closely Scheduled Deadlines (Consecutive High-Priority Deadlines within 48 hours)
          var sortedActive = activeAssignments.slice().sort(function(a, b) {
            return (a.dueDate || '').localeCompare(b.dueDate || '');
          });

          for (var i = 0; i < sortedActive.length - 1; i++) {
            var current = sortedActive[i];
            var next = sortedActive[i + 1];

            if (current.dueDate && next.dueDate && current.dueDate !== next.dueDate) {
              var d1 = new Date(current.dueDate);
              var d2 = new Date(next.dueDate);
              var diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));

              if (diffDays <= APP_CONFIG.CONFLICT_THRESHOLDS.CLOSE_DEADLINE_DAYS) {
                // If either is High priority or combined hours > 8
                var combinedHrs = (Number(current.estimatedHours) || 0) + (Number(next.estimatedHours) || 0);
                if (current.priority === 'High' || next.priority === 'High' || combinedHrs >= 8) {
                  conflicts.push({
                    id: 'CLUSTERED_' + current.assignmentId + '_' + next.assignmentId,
                    rule: 'Consecutive Tight Deadlines',
                    type: 'consecutive',
                    severity: (current.priority === 'High' && next.priority === 'High') ? 'High' : 'Medium',
                    date: current.dueDate + ' to ' + next.dueDate,
                    title: 'Tight Schedule: ' + current.title + ' & ' + next.title,
                    description: 'Two significant tasks are due within ' + diffDays + ' day(s) of each other (' + current.dueDate + ' and ' + next.dueDate + ') with combined workload of ' + combinedHrs + ' hours.',
                    affectedAssignments: [current, next],
                    totalHours: combinedHrs,
                    recommendation: 'Stagger your working sessions. Finalize "' + current.title + '" before starting "' + next.title + '".'
                  });
                }
              }
            }
          }

          // RULE 4: Overdue Pileup with Imminent Upcoming Tasks
          var overdueItems = activeAssignments.filter(function(a) {
            return a.dueDate && a.dueDate < todayStr;
          });

          var dueNext3Days = activeAssignments.filter(function(a) {
            return a.dueDate && a.dueDate >= todayStr && a.dueDate <= new Date(Date.now() + 3*24*60*60*1000).toISOString().split('T')[0];
          });

          if (overdueItems.length > 0 && dueNext3Days.length > 0) {
            var overdueHrs = overdueItems.reduce(function(s, x) { return s + (Number(x.estimatedHours) || 0); }, 0);
            var nextHrs = dueNext3Days.reduce(function(s, x) { return s + (Number(x.estimatedHours) || 0); }, 0);
            conflicts.push({
              id: 'OVERDUE_COLLISION',
              rule: 'Overdue Backlog Collision',
              type: 'backlog',
              severity: 'High',
              date: todayStr,
              title: 'Overdue Backlog Clashing With Upcoming Deadlines',
              description: 'You have ' + overdueItems.length + ' overdue assignment(s) (' + overdueHrs + ' hrs) while facing ' + dueNext3Days.length + ' upcoming deadline(s) (' + nextHrs + ' hrs) in the next 3 days.',
              affectedAssignments: overdueItems.concat(dueNext3Days),
              totalHours: overdueHrs + nextHrs,
              recommendation: 'Triage overdue assignments immediately. Prioritize overdue high-priority items before beginning new tasks.'
            });
          }

          return conflicts;
        }
      };
    }]);
})();
