(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('DashboardController', ['$q', '$location', 'AuthService', 'SubjectService', 'AssignmentService', 'WorkloadService', 'ConflictService', 'ToastService',
      function($q, $location, AuthService, SubjectService, AssignmentService, WorkloadService, ConflictService, ToastService) {
        var vm = this;

        vm.user = AuthService.getUser();
        vm.loading = true;
        vm.error = null;

        vm.subjects = [];
        vm.assignments = [];
        vm.stats = {};
        vm.conflicts = [];
        vm.upcomingAssignments = [];
        vm.recentAssignments = [];

        // Quick add modal state
        vm.showQuickAddModal = false;
        vm.quickAddLoading = false;
        vm.quickAddError = '';
        vm.newAssignment = {
          subjectId: '',
          title: '',
          description: '',
          dueDate: '',
          priority: 'Medium',
          estimatedHours: 2.0,
          status: 'Pending'
        };

        // Priority chart configuration
        vm.priorityChart = null;

        vm.loadDashboardData = function() {
          vm.loading = true;
          vm.error = null;

          $q.all([
            SubjectService.getSubjects(),
            AssignmentService.getAssignments()
          ])
          .then(function(results) {
            vm.subjects = results[0] || [];
            vm.assignments = results[1] || [];

            // Calculate statistics
            vm.stats = WorkloadService.analyze(vm.assignments, vm.subjects);

            // Calculate conflicts
            vm.conflicts = ConflictService.detectConflicts(vm.assignments);

            // Filter upcoming deadlines (next 7 days, not completed)
            var todayStr = WorkloadService.getTodayString();
            var d7 = new Date();
            d7.setDate(d7.getDate() + 7);
            var next7Str = d7.toISOString().split('T')[0];

            vm.upcomingAssignments = vm.assignments
              .filter(function(a) {
                return a.status !== 'Completed' && a.dueDate && a.dueDate >= todayStr;
              })
              .sort(function(a, b) {
                return a.dueDate.localeCompare(b.dueDate);
              })
              .slice(0, 5);

            // Recent assignments (sorted by createdAt or assignmentId desc)
            vm.recentAssignments = vm.assignments.slice().sort(function(a, b) {
              return (b.assignmentId || 0) - (a.assignmentId || 0);
            }).slice(0, 5);

            // Setup Priority chart
            setupCharts();
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to load dashboard data.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        function setupCharts() {
          if (!vm.stats || !vm.stats.priorityDistribution) return;

          var prio = vm.stats.priorityDistribution;
          vm.priorityChart = {
            type: 'doughnut',
            data: {
              labels: ['High', 'Medium', 'Low'],
              datasets: [{
                data: [prio.High.count, prio.Medium.count, prio.Low.count],
                backgroundColor: ['#ef4444', '#f59e0b', '#10b981'],
                borderWidth: 2,
                borderColor: '#ffffff'
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    boxWidth: 12,
                    font: { size: 12, family: "'Inter', sans-serif" }
                  }
                }
              },
              cutout: '68%'
            }
          };
        }

        // Quick status patch directly from dashboard
        vm.quickUpdateStatus = function(assignment, newStatus) {
          AssignmentService.updateStatus(assignment.assignmentId, newStatus, assignment.title)
            .then(function() {
              assignment.status = newStatus;
              vm.stats = WorkloadService.analyze(vm.assignments, vm.subjects);
              vm.conflicts = ConflictService.detectConflicts(vm.assignments);
              setupCharts();
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to update status.');
            });
        };

        // Quick add assignment modal
        vm.openQuickAddModal = function() {
          vm.quickAddError = '';
          vm.newAssignment = {
            subjectId: vm.subjects.length > 0 ? vm.subjects[0].subjectId : '',
            title: '',
            description: '',
            dueDate: WorkloadService.getTodayString(),
            priority: 'Medium',
            estimatedHours: 2.0,
            status: 'Pending'
          };
          vm.showQuickAddModal = true;
        };

        vm.closeQuickAddModal = function() {
          vm.showQuickAddModal = false;
        };

        vm.submitQuickAdd = function(form) {
          vm.quickAddError = '';
          if (form && form.$invalid) {
            vm.quickAddError = 'Please fill out all required fields correctly.';
            return;
          }

          if (!vm.newAssignment.subjectId) {
            vm.quickAddError = 'Please select a subject or add one first.';
            return;
          }

          vm.quickAddLoading = true;
          var payload = {
            subjectId: Number(vm.newAssignment.subjectId),
            title: vm.newAssignment.title.trim(),
            description: vm.newAssignment.description ? vm.newAssignment.description.trim() : '',
            dueDate: vm.newAssignment.dueDate,
            priority: vm.newAssignment.priority,
            estimatedHours: Number(vm.newAssignment.estimatedHours) || 0,
            status: vm.newAssignment.status
          };

          AssignmentService.createAssignment(payload)
            .then(function(created) {
              vm.closeQuickAddModal();
              vm.loadDashboardData();
            })
            .catch(function(err) {
              vm.quickAddError = err.message || 'Failed to create assignment.';
            })
            .finally(function() {
              vm.quickAddLoading = false;
            });
        };

        // Initialize dashboard
        vm.loadDashboardData();
      }]);
})();
