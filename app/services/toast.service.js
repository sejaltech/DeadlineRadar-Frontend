(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .factory('ToastService', ['$timeout', function($timeout) {
      var toasts = [];
      var counter = 0;

      function addToast(type, message, title, duration) {
        var id = ++counter;
        var toast = {
          id: id,
          type: type || 'info', // 'success', 'error', 'warning', 'info'
          title: title || '',
          message: message || '',
          createdAt: new Date()
        };

        toasts.push(toast);

        var dismissTime = duration !== undefined ? duration : 4500;
        if (dismissTime > 0) {
          $timeout(function() {
            removeToast(id);
          }, dismissTime);
        }

        return id;
      }

      function removeToast(id) {
        for (var i = 0; i < toasts.length; i++) {
          if (toasts[i].id === id) {
            toasts.splice(i, 1);
            break;
          }
        }
      }

      return {
        getToasts: function() {
          return toasts;
        },
        success: function(msg, title, duration) {
          return addToast('success', msg, title || 'Success', duration);
        },
        error: function(msg, title, duration) {
          return addToast('error', msg, title || 'Error', duration || 6000);
        },
        warning: function(msg, title, duration) {
          return addToast('warning', msg, title || 'Notice', duration);
        },
        info: function(msg, title, duration) {
          return addToast('info', msg, title || 'Information', duration);
        },
        remove: removeToast,
        clear: function() {
          toasts.length = 0;
        }
      };
    }]);
})();
