(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('CalendarController', ['AssignmentService', 'WorkloadService', 'ToastService',
      function(AssignmentService, WorkloadService, ToastService) {
        var vm = this;

        vm.todayStr = WorkloadService.getTodayString();
        var currentDate = new Date();
        vm.currentYear = currentDate.getFullYear();
        vm.currentMonth = currentDate.getMonth(); // 0-11

        vm.monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        vm.weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        vm.calendarWeeks = [];
        vm.assignments = [];
        vm.loading = true;
        vm.error = null;

        // Selection
        vm.selectedDateStr = vm.todayStr;
        vm.selectedDateAssignments = [];
        vm.upcomingDeadlines = [];
        vm.overdueAssignments = [];

        vm.loadData = function() {
          vm.loading = true;
          vm.error = null;

          AssignmentService.getAssignments()
            .then(function(assignments) {
              vm.assignments = assignments || [];
              vm.buildCalendar();
              vm.selectDate(vm.selectedDateStr);
              vm.extractSummaries();
            })
            .catch(function(err) {
              vm.error = err.message || 'Failed to load calendar assignments.';
            })
            .finally(function() {
              vm.loading = false;
            });
        };

        vm.prevMonth = function() {
          if (vm.currentMonth === 0) {
            vm.currentMonth = 11;
            vm.currentYear--;
          } else {
            vm.currentMonth--;
          }
          vm.buildCalendar();
        };

        vm.nextMonth = function() {
          if (vm.currentMonth === 11) {
            vm.currentMonth = 0;
            vm.currentYear++;
          } else {
            vm.currentMonth++;
          }
          vm.buildCalendar();
        };

        vm.goToToday = function() {
          var now = new Date();
          vm.currentYear = now.getFullYear();
          vm.currentMonth = now.getMonth();
          vm.selectedDateStr = vm.todayStr;
          vm.buildCalendar();
          vm.selectDate(vm.todayStr);
        };

        vm.buildCalendar = function() {
          // Map assignments by date
          var dateMap = {};
          vm.assignments.forEach(function(a) {
            if (!a.dueDate) return;
            if (!dateMap[a.dueDate]) dateMap[a.dueDate] = [];
            dateMap[a.dueDate].push(a);
          });

          var firstDayOfMonth = new Date(vm.currentYear, vm.currentMonth, 1).getDay();
          var daysInMonth = new Date(vm.currentYear, vm.currentMonth + 1, 0).getDate();
          var daysInPrevMonth = new Date(vm.currentYear, vm.currentMonth, 0).getDate();

          var weeks = [];
          var currentWeek = [];

          // Previous month filler days
          for (var i = firstDayOfMonth - 1; i >= 0; i--) {
            var prevDayNum = daysInPrevMonth - i;
            var prevMonthNum = vm.currentMonth === 0 ? 12 : vm.currentMonth;
            var prevYearNum = vm.currentMonth === 0 ? vm.currentYear - 1 : vm.currentYear;
            var dateStr = prevYearNum + '-' + String(prevMonthNum).padStart(2, '0') + '-' + String(prevDayNum).padStart(2, '0');

            currentWeek.push({
              dayNumber: prevDayNum,
              dateStr: dateStr,
              isCurrentMonth: false,
              isToday: dateStr === vm.todayStr,
              assignments: dateMap[dateStr] || []
            });
          }

          // Current month days
          for (var day = 1; day <= daysInMonth; day++) {
            var curDateStr = vm.currentYear + '-' + String(vm.currentMonth + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
            var dayAssignments = dateMap[curDateStr] || [];

            currentWeek.push({
              dayNumber: day,
              dateStr: curDateStr,
              isCurrentMonth: true,
              isToday: curDateStr === vm.todayStr,
              assignments: dayAssignments,
              hasOverdue: dayAssignments.some(function(a) {
                return a.status !== 'Completed' && curDateStr < vm.todayStr;
              }),
              hasPending: dayAssignments.some(function(a) {
                return a.status !== 'Completed';
              })
            });

            if (currentWeek.length === 7) {
              weeks.push(currentWeek);
              currentWeek = [];
            }
          }

          // Next month filler days to complete week
          if (currentWeek.length > 0) {
            var nextDay = 1;
            var nextMonthNum = vm.currentMonth === 11 ? 1 : vm.currentMonth + 2;
            var nextYearNum = vm.currentMonth === 11 ? vm.currentYear + 1 : vm.currentYear;
            while (currentWeek.length < 7) {
              var nextDateStr = nextYearNum + '-' + String(nextMonthNum).padStart(2, '0') + '-' + String(nextDay).padStart(2, '0');
              currentWeek.push({
                dayNumber: nextDay,
                dateStr: nextDateStr,
                isCurrentMonth: false,
                isToday: nextDateStr === vm.todayStr,
                assignments: dateMap[nextDateStr] || []
              });
              nextDay++;
            }
            weeks.push(currentWeek);
          }

          vm.calendarWeeks = weeks;
        };

        vm.selectDate = function(dateStr) {
          vm.selectedDateStr = dateStr;
          vm.selectedDateAssignments = vm.assignments.filter(function(a) {
            return a.dueDate === dateStr;
          });
        };

        vm.extractSummaries = function() {
          // Upcoming 7 days
          vm.upcomingDeadlines = vm.assignments
            .filter(function(a) {
              return a.status !== 'Completed' && a.dueDate && a.dueDate >= vm.todayStr;
            })
            .sort(function(a, b) {
              return a.dueDate.localeCompare(b.dueDate);
            })
            .slice(0, 7);

          // Overdue
          vm.overdueAssignments = vm.assignments
            .filter(function(a) {
              return a.status !== 'Completed' && a.dueDate && a.dueDate < vm.todayStr;
            })
            .sort(function(a, b) {
              return a.dueDate.localeCompare(b.dueDate);
            });
        };

        vm.quickUpdateStatus = function(assignment, status) {
          AssignmentService.updateStatus(assignment.assignmentId, status, assignment.title)
            .then(function() {
              assignment.status = status;
              vm.buildCalendar();
              vm.selectDate(vm.selectedDateStr);
              vm.extractSummaries();
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to update status.');
            });
        };

        // Initialize
        vm.loadData();
      }]);
})();
