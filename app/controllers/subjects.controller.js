(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('SubjectsController', ['$q', 'SubjectService', 'AssignmentService', 'ToastService',
      function($q, SubjectService, AssignmentService, ToastService) {
        var vm = this;

        vm.subjects = [];
        vm.assignments = [];
        vm.loading = true;
        vm.error = null;

        // Modal states
        vm.showModal = false;
        vm.modalMode = 'add'; // 'add' or 'edit'
        vm.modalLoading = false;
        vm.modalError = '';
        vm.subjectForm = {
          id: null,
          subjectName: ''
        };

        // Delete confirmation state
        vm.showDeleteModal = false;
        vm.subjectToDelete = null;
        vm.deleteLoading = false;

        // Subject details drawer/modal
        vm.selectedSubject = null;
        vm.selectedSubjectAssignments = [];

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

            // Compute assignment counts and total hours per subject
            vm.subjects.forEach(function(s) {
              var related = vm.assignments.filter(function(a) {
                return a.subjectId === s.subjectId;
              });
              s.totalAssignments = related.length;
              s.completedAssignments = related.filter(function(a) { return a.status === 'Completed'; }).length;
              s.pendingAssignments = related.filter(function(a) { return a.status !== 'Completed'; }).length;
              s.totalHours = related.reduce(function(sum, a) { return sum + (Number(a.estimatedHours) || 0); }, 0);
              s.totalHours = Math.round(s.totalHours * 10) / 10;
              s.completionRate = s.totalAssignments > 0 ? Math.round((s.completedAssignments / s.totalAssignments) * 100) : 0;
            });
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to load subjects.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        vm.openAddModal = function() {
          vm.modalMode = 'add';
          vm.modalError = '';
          vm.subjectForm = { id: null, subjectName: '' };
          vm.showModal = true;
        };

        vm.openEditModal = function(subject) {
          vm.modalMode = 'edit';
          vm.modalError = '';
          vm.subjectForm = {
            id: subject.subjectId,
            subjectName: subject.subjectName
          };
          vm.showModal = true;
        };

        vm.closeModal = function() {
          vm.showModal = false;
        };

        vm.saveSubject = function(form) {
          vm.modalError = '';
          if (form && form.$invalid) {
            vm.modalError = 'Subject name must be between 2 and 100 characters.';
            return;
          }

          var name = (vm.subjectForm.subjectName || '').trim();
          if (name.length < 2 || name.length > 100) {
            vm.modalError = 'Subject name must be between 2 and 100 characters.';
            return;
          }

          vm.modalLoading = true;
          var promise;
          if (vm.modalMode === 'add') {
            promise = SubjectService.createSubject({ subjectName: name });
          } else {
            promise = SubjectService.updateSubject(vm.subjectForm.id, { subjectName: name });
          }

          promise
            .then(function() {
              vm.closeModal();
              vm.loadData();
            })
            .catch(function(err) {
              vm.modalError = err.message || 'Failed to save subject.';
            })
            .finally(function() {
              vm.modalLoading = false;
            });
        };

        // Form submission alias for backwards compatibility
        vm.submitForm = vm.saveSubject;

        vm.confirmDelete = function(subject) {
          vm.subjectToDelete = subject;
          vm.showDeleteModal = true;
        };

        vm.closeDeleteModal = function() {
          vm.showDeleteModal = false;
          vm.subjectToDelete = null;
        };

        vm.executeDelete = function() {
          if (!vm.subjectToDelete) return;
          vm.deleteLoading = true;

          SubjectService.deleteSubject(vm.subjectToDelete.subjectId, vm.subjectToDelete.subjectName)
            .then(function() {
              vm.closeDeleteModal();
              vm.loadData();
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to delete subject.');
            })
            .finally(function() {
              vm.deleteLoading = false;
            });
        };

        vm.viewSubjectDetails = function(subject) {
          vm.selectedSubject = subject;
          vm.selectedSubjectAssignments = vm.assignments.filter(function(a) {
            return a.subjectId === subject.subjectId;
          });
        };

        vm.closeDetails = function() {
          vm.selectedSubject = null;
          vm.selectedSubjectAssignments = [];
        };

        // Initialize
        vm.loadData();
      }]);
})();
