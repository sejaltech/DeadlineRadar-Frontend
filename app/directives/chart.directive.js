(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .directive('drChart', ['$timeout', function($timeout) {
      return {
        restrict: 'A',
        scope: {
          drChart: '='
        },
        link: function(scope, element) {
          var chartInstance = null;

          function render() {
            if (chartInstance) {
              chartInstance.destroy();
              chartInstance = null;
            }

            if (!scope.drChart || !window.Chart) return;

            var ctx = element[0].getContext('2d');
            chartInstance = new window.Chart(ctx, angular.copy(scope.drChart));
          }

          scope.$watch('drChart', function(newVal, oldVal) {
            if (newVal) {
              $timeout(render, 50);
            }
          }, true);

          element.on('$destroy', function() {
            if (chartInstance) {
              chartInstance.destroy();
              chartInstance = null;
            }
          });
        }
      };
    }]);
})();
