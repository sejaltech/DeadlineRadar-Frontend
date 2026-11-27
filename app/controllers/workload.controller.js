(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('WorkloadController', ['$q', 'AssignmentService', 'SubjectService', 'WorkloadService',
      function($q, AssignmentService, SubjectService, WorkloadService) {
        var vm = this;

        vm.loading = true;
        vm.error = null;
        vm.todayStr = WorkloadService.getTodayString();

        vm.assignments = [];
        vm.subjects = [];
        vm.stats = {};

        // Charts
        vm.subjectHoursChart = null;
        vm.dailyTimelineChart = null;
        vm.statusBreakdownChart = null;

        // Daily workload table items
        vm.dailyWorkloadList = [];
        vm.heavyWorkloadDays = [];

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

            vm.stats = WorkloadService.analyze(vm.assignments, vm.subjects);

            // Convert daily workload to sorted array
            var dailyArr = [];
            Object.keys(vm.stats.dailyWorkload).forEach(function(date) {
              dailyArr.push(vm.stats.dailyWorkload[date]);
            });
            dailyArr.sort(function(a, b) {
              return a.date.localeCompare(b.date);
            });
            vm.dailyWorkloadList = dailyArr;
            vm.heavyWorkloadDays = dailyArr.filter(function(d) {
              return d.isHeavy && d.date >= vm.todayStr;
            });

            setupCharts();
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to load workload analytics.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        function setupCharts() {
          // 1. Subject-Wise Hours Bar Chart
          var subjectLabels = [];
          var pendingHoursData = [];
          var completedHoursData = [];

          Object.keys(vm.stats.subjectWorkload).forEach(function(id) {
            var item = vm.stats.subjectWorkload[id];
            if (item.totalHours > 0 || item.totalAssignments > 0) {
              subjectLabels.push(item.subjectName);
              pendingHoursData.push(item.pendingHours);
              completedHoursData.push(item.completedHours);
            }
          });

          vm.subjectHoursChart = {
            type: 'bar',
            data: {
              labels: subjectLabels.length > 0 ? subjectLabels : ['No Subjects'],
              datasets: [
                {
                  label: 'Pending Workload (hrs)',
                  data: pendingHoursData.length > 0 ? pendingHoursData : [0],
                  backgroundColor: '#DDD0FA',
                  borderColor: '#6443C7',
                  borderWidth: 1.5,
                  borderRadius: 8
                },
                {
                  label: 'Completed Workload (hrs)',
                  data: completedHoursData.length > 0 ? completedHoursData : [0],
                  backgroundColor: '#C9EDDF',
                  borderColor: '#1F7D5D',
                  borderWidth: 1.5,
                  borderRadius: 8
                }
              ]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: { stacked: true, grid: { display: false } },
                y: { stacked: true, beginAtZero: true, title: { display: true, text: 'Hours' } }
              },
              plugins: {
                legend: { position: 'top' }
              }
            }
          };

          // 2. Status Breakdown Doughnut Chart
          vm.statusBreakdownChart = {
            type: 'doughnut',
            data: {
              labels: ['Pending', 'In Progress', 'Completed'],
              datasets: [{
                data: [
                  vm.stats.statusDistribution.Pending,
                  vm.stats.statusDistribution['In Progress'],
                  vm.stats.statusDistribution.Completed
                ],
                backgroundColor: ['#FFF0B8', '#D1E4FF', '#C9EDDF'],
                borderWidth: 3,
                borderColor: '#ffffff'
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { position: 'bottom' }
              },
              cutout: '70%'
            }
          };

          // 3. Daily Timeline Chart (Next 14 Days)
          var timelineLabels = [];
          var timelineHours = [];
          var backgroundColors = [];

          vm.dailyWorkloadList.slice(0, 14).forEach(function(d) {
            timelineLabels.push(d.date);
            timelineHours.push(d.totalHours);
            backgroundColors.push(d.isHeavy ? '#F9D0E2' : '#DDD0FA');
          });

          vm.dailyTimelineChart = {
            type: 'bar',
            data: {
              labels: timelineLabels.length > 0 ? timelineLabels : ['No Deadlines'],
              datasets: [{
                label: 'Estimated Workload (hrs)',
                data: timelineHours.length > 0 ? timelineHours : [0],
                backgroundColor: backgroundColors.length > 0 ? backgroundColors : ['#DDD0FA'],
                borderColor: '#6443C7',
                borderWidth: 1,
                borderRadius: 6
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                y: { beginAtZero: true, title: { display: true, text: 'Hours' } },
                x: { grid: { display: false } }
              },
              plugins: {
                legend: { display: false }
              }
            }
          };
        }

        // Initialize
        vm.loadData();
      }]);
})();
