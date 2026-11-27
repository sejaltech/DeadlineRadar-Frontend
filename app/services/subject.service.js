(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('SubjectService', ['ApiService', 'ToastService', function(ApiService, ToastService) {
      return {
        getSubjects: function() {
          return ApiService.get('/subjects');
        },

        getSubjectById: function(id) {
          return ApiService.get('/subjects/' + id);
        },

        createSubject: function(subjectData) {
          return ApiService.post('/subjects', subjectData)
            .then(function(result) {
              ToastService.success('Subject "' + result.subjectName + '" created successfully.');
              return result;
            });
        },

        updateSubject: function(id, subjectData) {
          return ApiService.put('/subjects/' + id, subjectData)
            .then(function(result) {
              ToastService.success('Subject updated to "' + result.subjectName + '".');
              return result;
            });
        },

        deleteSubject: function(id, subjectName) {
          return ApiService.delete('/subjects/' + id)
            .then(function() {
              ToastService.success('Subject ' + (subjectName ? '"' + subjectName + '" ' : '') + 'deleted successfully.');
            });
        }
      };
    }]);
})();
