(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .config(['$routeProvider', '$httpProvider', '$locationProvider', function($routeProvider, $httpProvider, $locationProvider) {
      // Setup HTML5 hashbang or standard hash
      $locationProvider.hashPrefix('');

      // Setup HTTP interceptor
      $httpProvider.interceptors.push('AuthInterceptor');

      // Define Routes
      $routeProvider
        .when('/', {
          templateUrl: 'app/views/landing.html',
          controller: 'LandingController',
          controllerAs: 'vm',
          requiresAuth: false
        })
        .when('/login', {
          templateUrl: 'app/views/login.html',
          controller: 'AuthController',
          controllerAs: 'vm',
          requiresAuth: false
        })
        .when('/register', {
          templateUrl: 'app/views/register.html',
          controller: 'AuthController',
          controllerAs: 'vm',
          requiresAuth: false
        })
        .when('/dashboard', {
          templateUrl: 'app/views/dashboard.html',
          controller: 'DashboardController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/subjects', {
          templateUrl: 'app/views/subjects.html',
          controller: 'SubjectsController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/assignments', {
          templateUrl: 'app/views/assignments.html',
          controller: 'AssignmentsController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/calendar', {
          templateUrl: 'app/views/calendar.html',
          controller: 'CalendarController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/workload', {
          templateUrl: 'app/views/workload.html',
          controller: 'WorkloadController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/conflicts', {
          templateUrl: 'app/views/conflicts.html',
          controller: 'ConflictsController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/notifications', {
          templateUrl: 'app/views/notifications.html',
          controller: 'NotificationsController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/reports', {
          templateUrl: 'app/views/reports.html',
          controller: 'ReportsController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .when('/profile', {
          templateUrl: 'app/views/profile.html',
          controller: 'ProfileController',
          controllerAs: 'vm',
          requiresAuth: true
        })
        .otherwise({
          redirectTo: '/'
        });
    }])
    .run(['$rootScope', '$location', 'AuthService', function($rootScope, $location, AuthService) {
      // Protected routes gatekeeper
      $rootScope.$on('$routeChangeStart', function(event, next) {
        if (!next || !next.$$route) return;

        var isAuthenticated = AuthService.isAuthenticated();

        if (next.$$route.requiresAuth && !isAuthenticated) {
          event.preventDefault();
          $location.path('/login');
        } else if ((next.$$route.originalPath === '/' || next.$$route.originalPath === '/login' || next.$$route.originalPath === '/register') && isAuthenticated) {
          event.preventDefault();
          $location.path('/dashboard');
        }
      });
    }]);
})();
