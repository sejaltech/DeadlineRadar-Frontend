// AngularJS In-Memory Bootstrap and Dependency Injection Verification
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body><div ng-view></div></body></html>`, {
  runScripts: 'dangerously',
  resources: 'usable',
  url: 'http://localhost:4200/'
});

const window = dom.window;
global.window = window;
global.document = window.document;
global.navigator = window.navigator;
global.localStorage = window.localStorage;

// Mock Chart on window so chart.directive doesn't complain if initialized
window.Chart = function() {
  return {
    destroy: function() {},
    update: function() {}
  };
};

function executeScript(relativePath) {
  const code = fs.readFileSync(path.join(__dirname, relativePath), 'utf8');
  window.eval(code);
}

try {
  console.log('Loading Vendor Scripts...');
  executeScript('assets/vendor/angular.min.js');
  executeScript('assets/vendor/angular-route.min.js');

  console.log('Loading App Modules & Config...');
  executeScript('app/app.module.js');
  executeScript('app/app.constants.js');
  executeScript('app/app.config.js');

  console.log('Loading Interceptors...');
  executeScript('app/interceptors/auth.interceptor.js');

  console.log('Loading Directives...');
  executeScript('app/directives/icon.directive.js');
  executeScript('app/directives/chart.directive.js');

  console.log('Loading Services...');
  executeScript('app/services/toast.service.js');
  executeScript('app/services/api.service.js');
  executeScript('app/services/auth.service.js');
  executeScript('app/services/subject.service.js');
  executeScript('app/services/assignment.service.js');
  executeScript('app/services/workload.service.js');
  executeScript('app/services/conflict.service.js');
  executeScript('app/services/notification.service.js');

  console.log('Loading Controllers...');
  executeScript('app/controllers/main.controller.js');
  executeScript('app/controllers/landing.controller.js');
  executeScript('app/controllers/auth.controller.js');
  executeScript('app/controllers/dashboard.controller.js');
  executeScript('app/controllers/subjects.controller.js');
  executeScript('app/controllers/assignments.controller.js');
  executeScript('app/controllers/calendar.controller.js');
  executeScript('app/controllers/workload.controller.js');
  executeScript('app/controllers/conflicts.controller.js');
  executeScript('app/controllers/notifications.controller.js');
  executeScript('app/controllers/reports.controller.js');
  executeScript('app/controllers/profile.controller.js');

  console.log('\n=== Bootstrapping AngularJS Application on Document Body ===');
  const angular = window.angular;
  const injector = angular.bootstrap(window.document.body, ['deadlineRadarApp']);

  const services = [
    'APP_CONFIG',
    'AuthInterceptor',
    'ToastService',
    'ApiService',
    'AuthService',
    'SubjectService',
    'AssignmentService',
    'WorkloadService',
    'ConflictService',
    'NotificationService'
  ];

  for (const s of services) {
    const instance = injector.get(s);
    if (!instance) throw new Error(`Service ${s} resolved to null/undefined`);
    console.log(`✓ Injected service: ${s}`);
  }

  console.log('\n=== Testing Controller Instantiation ===');
  const $controller = injector.get('$controller');
  const $rootScope = injector.get('$rootScope');

  const controllers = [
    'MainController',
    'LandingController',
    'AuthController',
    'DashboardController',
    'SubjectsController',
    'AssignmentsController',
    'CalendarController',
    'WorkloadController',
    'ConflictsController',
    'NotificationsController',
    'ReportsController',
    'ProfileController'
  ];

  for (const ctrl of controllers) {
    const scope = $rootScope.$new();
    const ctrlInstance = $controller(ctrl, { $scope: scope });
    if (!ctrlInstance) throw new Error(`Failed to instantiate controller ${ctrl}`);
    console.log(`✓ Instantiated controller: ${ctrl}`);
  }

  console.log('\n=== Testing Registered Routes ===');
  const $route = injector.get('$route');
  const expectedRoutes = [
    '/',
    '/login',
    '/register',
    '/dashboard',
    '/subjects',
    '/assignments',
    '/calendar',
    '/workload',
    '/conflicts',
    '/notifications',
    '/reports',
    '/profile'
  ];

  for (const route of expectedRoutes) {
    if (!$route.routes[route]) {
      throw new Error(`Route ${route} is not registered in $route`);
    }
    console.log(`✓ Route verified: ${route} (template: ${$route.routes[route].templateUrl})`);
  }

  console.log('\n======================================================');
  console.log('ALL ANGULARJS MODULES, SERVICES & CONTROLLERS VERIFIED!');
  console.log('======================================================\n');
  process.exit(0);
} catch (err) {
  console.error('\n✗ BOOTSTRAP FAILURE:', err);
  process.exit(1);
}
