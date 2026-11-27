(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('ConflictsController', ['AssignmentService', 'ConflictService', 'ToastService',
      function(AssignmentService, ConflictService, ToastService) {
        var vm = this;

        vm.assignments = [];
        vm.conflicts = [];
        vm.loading = true;
        vm.error = null;

        vm.filterSeverity = 'ALL';

        vm.loadData = function() {
          vm.loading = true;
          vm.error = null;

          AssignmentService.getAssignments()
            .then(function(assignments) {
              vm.assignments = assignments || [];
              vm.conflicts = ConflictService.detectConflicts(vm.assignments);
            })
            .catch(function(err) {
              vm.error = err.message || 'Failed to detect scheduling conflicts.';
            })
            .finally(function() {
              vm.loading = false;
            });
        };

        vm.getFilteredConflicts = function() {
          if (vm.filterSeverity === 'ALL') return vm.conflicts;
          return vm.conflicts.filter(function(c) {
            return c.severity.toUpperCase() === vm.filterSeverity;
          });
        };

        vm.getSeverityCount = function(sev) {
          return vm.conflicts.filter(function(c) {
            return c.severity.toUpperCase() === sev;
          }).length;
        };

        vm.quickUpdateStatus = function(assignment, status) {
          AssignmentService.updateStatus(assignment.assignmentId, status, assignment.title)
            .then(function() {
              assignment.status = status;
              vm.conflicts = ConflictService.detectConflicts(vm.assignments);
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to update assignment status.');
            });
        };

        // Initialize
        vm.loadData();
      }]);
})();
