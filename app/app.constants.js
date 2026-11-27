(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .constant('APP_CONFIG', {
      API_BASE_URL: 'http://localhost:8080/api',
      APP_NAME: 'DeadlineRadar',
      STORAGE_KEYS: {
        TOKEN: 'dr_auth_token',
        USER: 'dr_user_data'
      },
      PRIORITIES: ['High', 'Medium', 'Low'],
      STATUSES: ['Pending', 'In Progress', 'Completed'],
      CONFLICT_THRESHOLDS: {
        SAME_DAY_MIN_ASSIGNMENTS: 2,
        DAILY_HOURS_OVERLOAD: 8,
        CLOSE_DEADLINE_DAYS: 2
      }
    });
})();
