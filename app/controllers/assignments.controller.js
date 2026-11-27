(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('AssignmentsController', ['$rootScope', '$q', 'AssignmentService', 'SubjectService', 'WorkloadService', 'ToastService', 'APP_CONFIG',
      function($rootScope, $q, AssignmentService, SubjectService, WorkloadService, ToastService, APP_CONFIG) {
        var vm = this;

        vm.assignments = [];
        vm.filteredAssignments = [];
        vm.subjects = [];
        vm.loading = true;
        vm.error = null;

        vm.priorities = APP_CONFIG.PRIORITIES;
        vm.statuses = APP_CONFIG.STATUSES;
        vm.todayStr = WorkloadService.getTodayString();

        // Search & Filters
        vm.searchQuery = '';
        vm.filterSubject = '';
        vm.filterPriority = '';
        vm.filterStatus = '';
        vm.sortBy = 'dueDate';
        vm.sortDirection = 'asc';

        // Modal states
        vm.showModal = false;
        vm.modalMode = 'add'; // 'add' or 'edit'
        vm.modalLoading = false;
        vm.modalError = '';
        vm.assignmentForm = {
          id: null,
          subjectId: '',
          title: '',
          description: '',
          dueDate: '',
          priority: 'Medium',
          estimatedHours: 2.0,
          status: 'Pending'
        };

        // Delete modal
        vm.showDeleteModal = false;
        vm.assignmentToDelete = null;
        vm.deleteLoading = false;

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
            vm.applyFilters();
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to load assignments.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        vm.applyFilters = function() {
          var query = (vm.searchQuery || '').toLowerCase().trim();
          var subId = vm.filterSubject ? Number(vm.filterSubject) : null;
          var prio = vm.filterPriority || null;
          var stat = vm.filterStatus || null;

          var list = vm.assignments.filter(function(item) {
            if (subId && item.subjectId !== subId) return false;
            if (prio && item.priority !== prio) return false;
            if (stat && item.status !== stat) return false;

            if (query) {
              var inTitle = item.title && item.title.toLowerCase().indexOf(query) !== -1;
              var inDesc = item.description && item.description.toLowerCase().indexOf(query) !== -1;
              var inSubject = item.subjectName && item.subjectName.toLowerCase().indexOf(query) !== -1;
              if (!inTitle && !inDesc && !inSubject) return false;
            }

            return true;
          });

          // Sorting
          list.sort(function(a, b) {
            var valA = a[vm.sortBy];
            var valB = b[vm.sortBy];

            if (vm.sortBy === 'dueDate') {
              valA = valA || '9999-99-99';
              valB = valB || '9999-99-99';
            } else if (vm.sortBy === 'priority') {
              var order = { 'High': 1, 'Medium': 2, 'Low': 3 };
              valA = order[a.priority] || 4;
              valB = order[b.priority] || 4;
            } else if (typeof valA === 'string') {
              valA = valA.toLowerCase();
              valB = (valB || '').toLowerCase();
            }

            if (valA < valB) return vm.sortDirection === 'asc' ? -1 : 1;
            if (valA > valB) return vm.sortDirection === 'asc' ? 1 : -1;
            return 0;
          });

          vm.filteredAssignments = list;
        };

        vm.toggleSort = function(field) {
          if (vm.sortBy === field) {
            vm.sortDirection = vm.sortDirection === 'asc' ? 'desc' : 'asc';
          } else {
            vm.sortBy = field;
            vm.sortDirection = 'asc';
          }
          vm.applyFilters();
        };

        vm.clearFilters = function() {
          vm.searchQuery = '';
          vm.filterSubject = '';
          vm.filterPriority = '';
          vm.filterStatus = '';
          vm.sortBy = 'dueDate';
          vm.sortDirection = 'asc';
          vm.applyFilters();
        };

        // Quick status patch
        vm.updateStatus = function(assignment, newStatus) {
          AssignmentService.updateStatus(assignment.assignmentId, newStatus, assignment.title)
            .then(function(updated) {
              assignment.status = newStatus;
              vm.applyFilters();
              if (newStatus === 'Completed') {
                $rootScope.$broadcast('celebrate:confetti', { title: assignment.title });
              }
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to update status.');
            });
        };

        // Add Modal
        vm.openAddModal = function() {
          vm.modalMode = 'add';
          vm.modalError = '';
          vm.assignmentForm = {
            id: null,
            subjectId: vm.subjects.length > 0 ? vm.subjects[0].subjectId : '',
            title: '',
            description: '',
            dueDate: vm.todayStr,
            priority: 'Medium',
            estimatedHours: 2.0,
            status: 'Pending'
          };
          vm.showModal = true;
        };

        // Edit Modal
        vm.openEditModal = function(assignment) {
          vm.modalMode = 'edit';
          vm.modalError = '';
          vm.assignmentForm = {
            id: assignment.assignmentId,
            subjectId: assignment.subjectId,
            title: assignment.title,
            description: assignment.description || '',
            dueDate: assignment.dueDate,
            priority: assignment.priority || 'Medium',
            estimatedHours: assignment.estimatedHours !== null && assignment.estimatedHours !== undefined ? assignment.estimatedHours : 2.0,
            status: assignment.status || 'Pending'
          };
          vm.showModal = true;
        };

        vm.closeModal = function() {
          vm.showModal = false;
        };

        vm.saveAssignment = function(form) {
          vm.modalError = '';

          if (form && form.$invalid) {
            vm.modalError = 'Please check the required fields (title, subject, due date).';
            return;
          }

          if (!vm.assignmentForm.subjectId) {
            vm.modalError = 'Please select a subject.';
            return;
          }

          if (!vm.assignmentForm.title || vm.assignmentForm.title.trim().length < 2) {
            vm.modalError = 'Title must be at least 2 characters long.';
            return;
          }

          if (!vm.assignmentForm.dueDate) {
            vm.modalError = 'Due date is required.';
            return;
          }

          var payload = {
            subjectId: Number(vm.assignmentForm.subjectId),
            title: vm.assignmentForm.title.trim(),
            description: vm.assignmentForm.description ? vm.assignmentForm.description.trim() : '',
            dueDate: vm.assignmentForm.dueDate,
            priority: vm.assignmentForm.priority,
            estimatedHours: Number(vm.assignmentForm.estimatedHours) || 0,
            status: vm.assignmentForm.status
          };

          vm.modalLoading = true;
          var promise;
          if (vm.modalMode === 'add') {
            promise = AssignmentService.createAssignment(payload);
          } else {
            promise = AssignmentService.updateAssignment(vm.assignmentForm.id, payload);
          }

          promise
            .then(function() {
              vm.closeModal();
              vm.loadData();
            })
            .catch(function(err) {
              vm.modalError = err.message || 'Failed to save assignment.';
            })
            .finally(function() {
              vm.modalLoading = false;
            });
        };

        // Delete confirmation
        vm.confirmDelete = function(assignment) {
          vm.assignmentToDelete = assignment;
          vm.showDeleteModal = true;
        };

        vm.closeDeleteModal = function() {
          vm.showDeleteModal = false;
          vm.assignmentToDelete = null;
        };

        vm.executeDelete = function() {
          if (!vm.assignmentToDelete) return;
          vm.deleteLoading = true;

          AssignmentService.deleteAssignment(vm.assignmentToDelete.assignmentId, vm.assignmentToDelete.title)
            .then(function() {
              vm.closeDeleteModal();
              vm.loadData();
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to delete assignment.');
            })
            .finally(function() {
              vm.deleteLoading = false;
            });
        };

        // Helpers
        vm.isOverdue = function(a) {
          return WorkloadService.isOverdue(a, vm.todayStr);
        };

        // Initialize
        vm.loadData();
      }]);
})();
