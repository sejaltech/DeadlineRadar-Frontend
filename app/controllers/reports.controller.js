(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('ReportsController', ['$q', 'AssignmentService', 'SubjectService', 'WorkloadService',
      function($q, AssignmentService, SubjectService, WorkloadService) {
        var vm = this;

        vm.loading = true;
        vm.error = null;
        vm.todayStr = WorkloadService.getTodayString();

        vm.assignments = [];
        vm.subjects = [];

        // Week offset: 0 = current week, -1 = last week, 1 = next week
        vm.weekOffset = 0;
        vm.startDateStr = '';
        vm.endDateStr = '';

        vm.weekReport = {
          total: 0,
          completed: 0,
          pending: 0,
          inProgress: 0,
          overdue: 0,
          totalHours: 0,
          completedHours: 0,
          completionPercentage: 0,
          assignments: [],
          subjectBreakdown: []
        };

        vm.loadData = function() {
          vm.loading = true;
          vm.error = null;

          $q.all([
            SubjectService.getSubjects(),
            AssignmentService.getAssignments()
          ])
          .then(function(results) {
            vm.subjects = results[0] || [];
            vm.assignments = results[1] || [];
            vm.calculateWeeklyReport();
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to generate weekly report.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        vm.calculateWeeklyReport = function() {
          // Calculate start of week (Monday) and end of week (Sunday) based on weekOffset
          var now = new Date();
          var dayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday
          var distanceToMonday = (dayOfWeek + 6) % 7; // days since last Monday

          var monday = new Date(now);
          monday.setDate(now.getDate() - distanceToMonday + (vm.weekOffset * 7));
          monday.setHours(0, 0, 0, 0);

          var sunday = new Date(monday);
          sunday.setDate(monday.getDate() + 6);
          sunday.setHours(23, 59, 59, 999);

          var formatIso = function(d) {
            var y = d.getFullYear();
            var m = String(d.getMonth() + 1).padStart(2, '0');
            var day = String(d.getDate()).padStart(2, '0');
            return y + '-' + m + '-' + day;
          };

          vm.startDateStr = formatIso(monday);
          vm.endDateStr = formatIso(sunday);

          // Filter assignments for this week
          var weekAssignments = vm.assignments.filter(function(a) {
            if (!a.dueDate) return false;
            return a.dueDate >= vm.startDateStr && a.dueDate <= vm.endDateStr;
          });

          var report = {
            total: weekAssignments.length,
            completed: 0,
            pending: 0,
            inProgress: 0,
            overdue: 0,
            totalHours: 0,
            completedHours: 0,
            completionPercentage: 0,
            assignments: weekAssignments,
            subjectBreakdown: []
          };

          var subMap = {};
          vm.subjects.forEach(function(s) {
            subMap[s.subjectId] = {
              subjectName: s.subjectName,
              total: 0,
              completed: 0,
              hours: 0,
              completedHours: 0
            };
          });

          weekAssignments.forEach(function(a) {
            var hrs = Number(a.estimatedHours) || 0;
            report.totalHours += hrs;

            if (a.status === 'Completed') {
              report.completed++;
              report.completedHours += hrs;
            } else if (a.status === 'In Progress') {
              report.inProgress++;
            } else {
              report.pending++;
            }

            if (WorkloadService.isOverdue(a, vm.todayStr)) {
              report.overdue++;
            }

            if (!subMap[a.subjectId]) {
              subMap[a.subjectId] = {
                subjectName: a.subjectName || ('Subject #' + a.subjectId),
                total: 0,
                completed: 0,
                hours: 0,
                completedHours: 0
              };
            }

            subMap[a.subjectId].total++;
            subMap[a.subjectId].hours += hrs;
            if (a.status === 'Completed') {
              subMap[a.subjectId].completed++;
              subMap[a.subjectId].completedHours += hrs;
            }
          });

          report.totalHours = Math.round(report.totalHours * 10) / 10;
          report.completedHours = Math.round(report.completedHours * 10) / 10;
          report.completionPercentage = report.total > 0 ? Math.round((report.completed / report.total) * 100) : 0;

          // Convert subject map to list
          var subList = [];
          Object.keys(subMap).forEach(function(id) {
            var item = subMap[id];
            if (item.total > 0) {
              item.percentage = Math.round((item.completed / item.total) * 100);
              subList.push(item);
            }
          });
          report.subjectBreakdown = subList;

          vm.weekReport = report;
        };

        vm.changeWeek = function(delta) {
          vm.weekOffset += delta;
          vm.calculateWeeklyReport();
        };

        vm.currentWeek = function() {
          vm.weekOffset = 0;
          vm.calculateWeeklyReport();
        };

        vm.printReport = function() {
          window.print();
        };

        // Initialize
        vm.loadData();
      }]);
})();
