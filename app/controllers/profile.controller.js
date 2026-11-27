(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('ProfileController', ['$q', 'AuthService', 'SubjectService', 'AssignmentService', 'WorkloadService',
      function($q, AuthService, SubjectService, AssignmentService, WorkloadService) {
        var vm = this;

        vm.user = AuthService.getUser();
        vm.loading = true;
        vm.error = null;

        vm.academicSummary = {
          totalSubjects: 0,
          totalAssignments: 0,
          completedAssignments: 0,
          pendingHours: 0,
          completionRate: 0
        };

        vm.loadProfileData = function() {
          vm.loading = true;
          vm.error = null;

          $q.all([
            AuthService.fetchCurrentUser(),
            SubjectService.getSubjects(),
            AssignmentService.getAssignments()
          ])
          .then(function(results) {
            vm.user = results[0] || AuthService.getUser();
            var subjects = results[1] || [];
            var assignments = results[2] || [];

            var stats = WorkloadService.analyze(assignments, subjects);
            vm.academicSummary.totalSubjects = subjects.length;
            vm.academicSummary.totalAssignments = assignments.length;
            vm.academicSummary.completedAssignments = stats.completed;
            vm.academicSummary.pendingHours = stats.pendingHours;
            vm.academicSummary.completionRate = stats.completionRate;
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to load profile details.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        vm.logout = function() {
          AuthService.logout();
        };

        // Initialize
        vm.loadProfileData();
      }]);
})();
