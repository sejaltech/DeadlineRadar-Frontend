(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('AssignmentService', ['ApiService', 'ToastService', function(ApiService, ToastService) {
      return {
        getAssignments: function(filters) {
          // filters can include subjectId, priority, status
          var params = {};
          if (filters) {
            if (filters.subjectId) params.subjectId = filters.subjectId;
            if (filters.priority) params.priority = filters.priority;
            if (filters.status) params.status = filters.status;
          }
          return ApiService.get('/assignments', params);
        },

        getAssignmentById: function(id) {
          return ApiService.get('/assignments/' + id);
        },

        createAssignment: function(assignmentData) {
          return ApiService.post('/assignments', assignmentData)
            .then(function(result) {
              ToastService.success('Assignment "' + result.title + '" added to your workload.');
              return result;
            });
        },

        updateAssignment: function(id, assignmentData) {
          return ApiService.put('/assignments/' + id, assignmentData)
            .then(function(result) {
              ToastService.success('Assignment "' + result.title + '" updated successfully.');
              return result;
            });
        },

        updateStatus: function(id, status, title) {
          return ApiService.patch('/assignments/' + id + '/status', { status: status })
            .then(function(result) {
              ToastService.success('Status updated to "' + status + '" for ' + (title ? '"' + title + '"' : 'assignment') + '.');
              return result;
            });
        },

        deleteAssignment: function(id, title) {
          return ApiService.delete('/assignments/' + id)
            .then(function() {
              ToastService.success('Assignment ' + (title ? '"' + title + '" ' : '') + 'deleted.');
            });
        }
      };
    }]);
})();
