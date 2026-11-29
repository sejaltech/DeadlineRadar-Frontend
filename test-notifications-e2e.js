// E2E Verification for Notification Center, Persistent Read Status & Reactive Badges
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const notifHtml = fs.readFileSync(path.join(__dirname, 'app/views/notifications.html'), 'utf8');

// Sample test assignments for student (user 4) that produce exactly 4 real-time notifications
const todayObj = new Date();
const ymd = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const todayStr = ymd(todayObj);

const pastDate = new Date(todayObj);
pastDate.setDate(pastDate.getDate() - 3);
const pastStr = ymd(pastDate);

const tomorrowDate = new Date(todayObj);
tomorrowDate.setDate(tomorrowDate.getDate() + 1);
const tomorrowStr = ymd(tomorrowDate);

const dayAfterDate = new Date(todayObj);
dayAfterDate.setDate(dayAfterDate.getDate() + 2);
const dayAfterStr = ymd(dayAfterDate);

const testAssignments = [
  {
    assignmentId: 6,
    userId: 4,
    subjectId: 5,
    subjectName: 'Software Engineering',
    title: 'Mini Project Sprint',
    dueDate: todayStr, // Due today -> 1
    priority: 'Medium',
    estimatedHours: 2.0,
    status: 'Pending'
  },
  {
    assignmentId: 7,
    userId: 4,
    subjectId: 5,
    subjectName: 'Software Engineering',
    title: 'Architecture Graph',
    dueDate: pastStr, // Overdue -> 1
    priority: 'Medium',
    estimatedHours: 2.0,
    status: 'In Progress'
  },
  {
    assignmentId: 8,
    userId: 4,
    subjectId: 5,
    subjectName: 'Software Engineering',
    title: 'SRS Documentation',
    dueDate: tomorrowStr, // Upcoming -> 1
    priority: 'Medium',
    estimatedHours: 2.0,
    status: 'Pending'
  }
  // Conflict Rule 4 triggers OVERDUE_COLLISION because overdue > 0 and upcoming > 0 -> 1 conflict
  // Total = 1 due today + 1 overdue + 1 upcoming + 1 conflict = EXACTLY 4 notifications!
];

function createEnvironment(initialStorage = {}) {
  const dom = new JSDOM(indexHtml, {
    runScripts: 'dangerously',
    resources: 'usable',
    url: 'http://localhost:4200/#/notifications'
  });

  const window = dom.window;
  global.window = window;
  global.document = window.document;
  global.navigator = window.navigator;

  // Populate JSDOM localStorage
  const storageDict = {};
  if (initialStorage && typeof initialStorage.getItem === 'function') {
    for (let i = 0; i < initialStorage.length; i++) {
      const k = initialStorage.key(i);
      storageDict[k] = initialStorage.getItem(k);
    }
  } else if (initialStorage) {
    Object.assign(storageDict, initialStorage);
  }

  Object.keys(storageDict).forEach(k => {
    window.localStorage.setItem(k, storageDict[k]);
  });

  function executeScript(relativePath) {
    const code = fs.readFileSync(path.join(__dirname, relativePath), 'utf8');
    window.eval(code);
  }

  // Load scripts
  executeScript('assets/vendor/angular.min.js');
  executeScript('assets/vendor/angular-route.min.js');
  executeScript('app/app.module.js');
  executeScript('app/app.constants.js');
  executeScript('app/app.config.js');
  executeScript('app/interceptors/auth.interceptor.js');
  executeScript('app/directives/icon.directive.js');
  executeScript('app/services/toast.service.js');
  executeScript('app/services/api.service.js');
  executeScript('app/services/auth.service.js');
  executeScript('app/services/subject.service.js');
  executeScript('app/services/assignment.service.js');
  executeScript('app/services/workload.service.js');
  executeScript('app/services/conflict.service.js');
  executeScript('app/services/notification.service.js');
  executeScript('app/controllers/main.controller.js');
  executeScript('app/controllers/notifications.controller.js');

  const angular = window.angular;
  const injector = angular.bootstrap(window.document.body, ['deadlineRadarApp']);

  const $controller = injector.get('$controller');
  const $rootScope = injector.get('$rootScope');
  const $q = injector.get('$q');
  const AuthService = injector.get('AuthService');
  const AssignmentService = injector.get('AssignmentService');
  const NotificationService = injector.get('NotificationService');
  const $templateCache = injector.get('$templateCache');

  $templateCache.put('app/views/notifications.html', notifHtml);

  return { window, storage: window.localStorage, injector, $controller, $rootScope, $q, AuthService, AssignmentService, NotificationService };
}

console.log('=== TEST 1: Initial State with 4 Unread Notifications ===');
// Simulate logged-in user 4
const userKey = 'dr_user_data';
const tokenKey = 'dr_auth_token';
const initialStorage = {};
initialStorage[tokenKey] = 'fake-jwt-token-user-4';
initialStorage[userKey] = JSON.stringify({ userId: 4, name: 'Sejal Singh', email: '2025.sejals@isu.ac.in' });

let env = createEnvironment(initialStorage);
let currentAssignments = testAssignments.slice();

// Stub AssignmentService.getAssignments
env.AssignmentService.getAssignments = function() {
  return env.$q.when(currentAssignments);
};

// Instantiate MainController and NotificationsController
const mainScope = env.$rootScope.$new();
const mainVm = env.$controller('MainController as mainVm', { $scope: mainScope });
const notifScope = env.$rootScope.$new();
const notifVm = env.$controller('NotificationsController as vm', { $scope: notifScope });

mainVm.refreshNotificationBadge();
// Resolve promises
env.$rootScope.$digest();

console.log('Generated notification IDs:', notifVm.notifications.map(n => ({ id: n.id, type: n.type })));
console.log(`Initial total notifications in history: ${notifVm.notifications.length}`);
console.log(`Initial unread count in NotificationsController: ${notifVm.getUnreadCount()}`);
console.log(`Initial badge count in MainController: ${mainVm.notificationBadgeCount}`);

if (notifVm.notifications.length !== 4) {
  throw new Error(`Expected 4 notifications, got ${notifVm.notifications.length}`);
}
if (notifVm.getUnreadCount() !== 4) {
  throw new Error(`Expected 4 unread notifications, got ${notifVm.getUnreadCount()}`);
}
if (mainVm.notificationBadgeCount !== 4) {
  throw new Error(`Expected mainVm.notificationBadgeCount to be 4, got ${mainVm.notificationBadgeCount}`);
}
console.log('✓ Initial 4 unread notifications confirmed!');

console.log('\n=== TEST 2: Step-by-Step Mark as Read (4 → 3 → 2 → 1 → 0) ===');
const nList = notifVm.notifications;

// 1. Mark 1st notification as read (4 -> 3)
console.log(`Marking notification 1 ("${nList[0].title}") as read...`);
notifVm.markAsRead(nList[0]);
env.$rootScope.$digest();

console.log(`Unread count: ${notifVm.getUnreadCount()} | Badge count: ${mainVm.notificationBadgeCount}`);
if (notifVm.getUnreadCount() !== 3 || mainVm.notificationBadgeCount !== 3) {
  throw new Error(`Expected count 3, got unread=${notifVm.getUnreadCount()}, badge=${mainVm.notificationBadgeCount}`);
}
if (!nList[0].isRead) throw new Error('Expected notification 1 to have isRead = true');
if (notifVm.getVisibleNotifications().length !== 4) {
  throw new Error('All 4 notifications must remain visible in history!');
}
console.log('✓ Successfully decreased 4 → 3! Notification remains in history with Read label.');

// 2. Mark 2nd notification as read (3 -> 2)
console.log(`Marking notification 2 ("${nList[1].title}") as read...`);
notifVm.markAsRead(nList[1]);
env.$rootScope.$digest();

console.log(`Unread count: ${notifVm.getUnreadCount()} | Badge count: ${mainVm.notificationBadgeCount}`);
if (notifVm.getUnreadCount() !== 2 || mainVm.notificationBadgeCount !== 2) {
  throw new Error(`Expected count 2, got unread=${notifVm.getUnreadCount()}, badge=${mainVm.notificationBadgeCount}`);
}
console.log('✓ Successfully decreased 3 → 2!');

// 3. Mark 3rd notification as read (2 -> 1)
console.log(`Marking notification 3 ("${nList[2].title}") as read...`);
notifVm.markAsRead(nList[2]);
env.$rootScope.$digest();

console.log(`Unread count: ${notifVm.getUnreadCount()} | Badge count: ${mainVm.notificationBadgeCount}`);
if (notifVm.getUnreadCount() !== 1 || mainVm.notificationBadgeCount !== 1) {
  throw new Error(`Expected count 1, got unread=${notifVm.getUnreadCount()}, badge=${mainVm.notificationBadgeCount}`);
}
console.log('✓ Successfully decreased 2 → 1!');

// 4. Mark 4th notification as read (1 -> 0)
console.log(`Marking notification 4 ("${nList[3].title}") as read...`);
notifVm.markAsRead(nList[3]);
env.$rootScope.$digest();

console.log(`Unread count: ${notifVm.getUnreadCount()} | Badge count: ${mainVm.notificationBadgeCount}`);
if (notifVm.getUnreadCount() !== 0 || mainVm.notificationBadgeCount !== 0) {
  throw new Error(`Expected count 0, got unread=${notifVm.getUnreadCount()}, badge=${mainVm.notificationBadgeCount}`);
}
if (notifVm.getVisibleNotifications().length !== 4) {
  throw new Error('All 4 notifications must remain visible in history even when read!');
}
console.log('✓ Successfully decreased 1 → 0! Both badges hide at count 0. All 4 notifications saved in history.');

console.log('\n=== TEST 3: Reset View Must NOT Restore Unread Status ===');
notifVm.activeTab = 'overdue';
notifVm.resetView();
env.$rootScope.$digest();

if (notifVm.activeTab !== 'ALL') throw new Error('resetView should reset activeTab to ALL');
if (notifVm.getUnreadCount() !== 0 || mainVm.notificationBadgeCount !== 0) {
  throw new Error('Reset View MUST NOT restore unread status!');
}
console.log('✓ Reset View verified: resets view tab, unread status remains 0!');

console.log('\n=== TEST 4: Persistence Across Page Refresh ===');
// Simulate refreshing the page by bootstrapping a new environment with the persisted localStorage
const refreshedEnv = createEnvironment(env.storage);
refreshedEnv.AssignmentService.getAssignments = function() {
  return refreshedEnv.$q.when(currentAssignments);
};

const refreshedMainVm = refreshedEnv.$controller('MainController as mainVm', { $scope: refreshedEnv.$rootScope.$new() });
const refreshedNotifVm = refreshedEnv.$controller('NotificationsController as vm', { $scope: refreshedEnv.$rootScope.$new() });
refreshedEnv.$rootScope.$digest();

console.log(`After refresh: Unread count=${refreshedNotifVm.getUnreadCount()}, Badge count=${refreshedMainVm.notificationBadgeCount}, Total in history=${refreshedNotifVm.notifications.length}`);
if (refreshedNotifVm.getUnreadCount() !== 0 || refreshedMainVm.notificationBadgeCount !== 0) {
  throw new Error(`Persistence failed on refresh: expected 0 unread, got ${refreshedNotifVm.getUnreadCount()}`);
}
if (refreshedNotifVm.notifications.length !== 4) {
  throw new Error(`Expected 4 saved notifications in history, got ${refreshedNotifVm.notifications.length}`);
}
console.log('✓ Persistence verified across page refresh!');

console.log('\n=== TEST 5: Persistence Across Logout & Login ===');
// Logout
refreshedEnv.AuthService.logout();
refreshedEnv.$rootScope.$digest();
console.log(`Logged out. Main badge count: ${refreshedMainVm.notificationBadgeCount}`);
if (refreshedMainVm.notificationBadgeCount !== 0) {
  throw new Error('Badge count must be 0 after logout');
}

// Login back as user 4
refreshedEnv.storage.setItem(tokenKey, 'new-jwt-token-user-4');
refreshedEnv.storage.setItem(userKey, JSON.stringify({ userId: 4, name: 'Sejal Singh', email: '2025.sejals@isu.ac.in' }));
refreshedEnv.AuthService.fetchCurrentUser = function() {
  return refreshedEnv.$q.when({ userId: 4, name: 'Sejal Singh', email: '2025.sejals@isu.ac.in' });
};
refreshedMainVm.refreshNotificationBadge();
refreshedEnv.$rootScope.$digest();

console.log(`Logged back in as user 4. Main badge count: ${refreshedMainVm.notificationBadgeCount}`);
if (refreshedMainVm.notificationBadgeCount !== 0) {
  throw new Error(`Read status should persist across re-login for user 4. Expected 0, got ${refreshedMainVm.notificationBadgeCount}`);
}
console.log('✓ Persistence verified across logout and re-login!');

console.log('\n=== TEST 6: New Notifications Increase the Unread Count ===');
// Add a single 5th assignment (upcoming, low priority, no conflicts)
currentAssignments.push({
  assignmentId: 99,
  userId: 4,
  subjectId: 5,
  subjectName: 'Software Engineering',
  title: 'Future Lab Submission',
  dueDate: dayAfterStr,
  priority: 'Low',
  estimatedHours: 1.0,
  status: 'Pending'
});

refreshedNotifVm.loadData();
refreshedMainVm.refreshNotificationBadge();
refreshedEnv.$rootScope.$digest();

console.log(`New assignment added. Total notifications: ${refreshedNotifVm.notifications.length}, Unread count: ${refreshedNotifVm.getUnreadCount()}, Badge count: ${refreshedMainVm.notificationBadgeCount}`);
if (refreshedNotifVm.notifications.length !== 5) {
  throw new Error(`Expected 5 notifications, got ${refreshedNotifVm.notifications.length}`);
}
if (refreshedNotifVm.getUnreadCount() !== 1 || refreshedMainVm.notificationBadgeCount !== 1) {
  throw new Error(`New notification must increase unread count to 1! Got unread=${refreshedNotifVm.getUnreadCount()}, badge=${refreshedMainVm.notificationBadgeCount}`);
}
console.log('✓ New notification properly increases unread count from 0 to 1!');

console.log('\n=== TEST 7: Mark All as Read ===');
refreshedNotifVm.markAllAsRead();
refreshedEnv.$rootScope.$digest();
console.log(`After Mark All as Read: Unread count=${refreshedNotifVm.getUnreadCount()}, Badge count=${refreshedMainVm.notificationBadgeCount}`);
if (refreshedNotifVm.getUnreadCount() !== 0 || refreshedMainVm.notificationBadgeCount !== 0) {
  throw new Error('Mark All as Read must reduce count to 0');
}
console.log('✓ Mark All as Read verified!');

console.log('\n======================================================');
console.log('ALL NOTIFICATION CENTER VERIFICATION TESTS PASSED (100%)!');
console.log('======================================================\n');
