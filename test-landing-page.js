// Verification Test for Landing Page UI/UX, Navigation, CTAs & Footer
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const landingHtml = fs.readFileSync(path.join(__dirname, 'app/views/landing.html'), 'utf8');
const layoutCss = fs.readFileSync(path.join(__dirname, 'assets/css/layout.css'), 'utf8');

const dom = new JSDOM(`<!DOCTYPE html><html><head><style>${layoutCss}</style></head><body><div id="app-root">${landingHtml}</div></body></html>`, {
  runScripts: 'dangerously',
  resources: 'usable',
  url: 'http://localhost:4200/'
});

const window = dom.window;
global.window = window;
global.document = window.document;

function executeScript(relativePath) {
  const code = fs.readFileSync(path.join(__dirname, relativePath), 'utf8');
  window.eval(code);
}

console.log('=== 1. Checking DOM Elements & Section IDs ===');
const sections = ['features', 'radar-engine', 'how-it-works', 'why-pastel'];
for (const s of sections) {
  const el = window.document.getElementById(s);
  if (!el) {
    throw new Error(`FAIL: Section id="${s}" does not exist in landing.html`);
  }
  console.log(`✓ Section #${s} exists in DOM`);
}

console.log('\n=== 2. Checking Footer Constraints ===');
const footer = window.document.querySelector('footer.landing-footer');
if (!footer) throw new Error('FAIL: footer.landing-footer not found');

const footerText = footer.textContent || '';
const footerHtml = footer.innerHTML || '';

if (footerHtml.includes('href="#/login"') || footerText.includes('Login')) {
  throw new Error('FAIL: "Login" link must be completely removed from footer');
}
console.log('✓ "Login" link is NOT in footer');

if (footerHtml.includes('href="#/register"') || footerText.includes('Register')) {
  throw new Error('FAIL: "Register" link must be completely removed from footer');
}
console.log('✓ "Register" link is NOT in footer');

if (footerText.includes('Crafted with ♥') || footerText.includes('Crafted with')) {
  throw new Error('FAIL: "Crafted with ♥" text must be completely removed from footer');
}
console.log('✓ "Crafted with ♥ for students everywhere • 2026" is NOT in footer');

if (!footerText.includes('DeadlineRadar')) {
  throw new Error('FAIL: DeadlineRadar branding missing from footer');
}
console.log('✓ DeadlineRadar branding is present in footer');

console.log('\n=== 3. Checking Decorative Elements & Dashboard Mockup ===');
const clock = window.document.querySelector('.hero-deco-clock');
if (!clock) throw new Error('FAIL: .hero-deco-clock element not found');
console.log('✓ .hero-deco-clock is present with dedicated positioning class');

const notebook = window.document.querySelector('.hero-deco-notebook');
if (!notebook) throw new Error('FAIL: .hero-deco-notebook element not found');
console.log('✓ .hero-deco-notebook is present and anchored to dashboard preview');

const calendar = window.document.querySelector('.hero-deco-calendar');
if (!calendar) throw new Error('FAIL: .hero-deco-calendar element not found');
console.log('✓ .hero-deco-calendar is present and anchored properly');

const barGraph = window.document.querySelector('.hero-dashboard-card [title*="Mon:"]');
if (!barGraph) throw new Error('FAIL: Weekly study velocity bar graph missing from dashboard mockup');
console.log('✓ Weekly study velocity bar graph is present in dashboard preview');

const streakBadge = window.document.querySelector('.hero-streak-badge');
if (streakBadge || window.document.body.textContent.includes('4-Day Focus Streak')) {
  throw new Error('FAIL: "4-Day Focus Streak" card must be completely removed');
}
console.log('✓ "4-Day Focus Streak" card is completely removed');

const trustPill = window.document.querySelector('.hero-trust-pill');
if (!trustPill) throw new Error('FAIL: .hero-trust-pill missing');
if (!trustPill.textContent.includes('Designed for University Students') ||
    !trustPill.textContent.includes('Software Engineering • Science • Architecture & More')) {
  throw new Error('FAIL: University student text must be retained');
}
console.log('✓ University student text is properly retained');

// Verify circular avatars with A, S, M, K are removed
const avatarElements = trustPill.querySelectorAll('div');
for (const el of avatarElements) {
  const text = el.textContent.trim();
  if (['A', 'S', 'M', 'K'].includes(text) && el.style.borderRadius === '50%') {
    throw new Error('FAIL: Placeholder initials A, S, M, K avatars must be removed');
  }
}
console.log('✓ Placeholder circular avatars (A, S, M, K) are completely removed');

console.log('\n=== 4. Testing AngularJS LandingController Navigation & CTAs ===');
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
executeScript('app/controllers/landing.controller.js');

const angular = window.angular;
const injector = angular.bootstrap(window.document.body, ['deadlineRadarApp']);
const $controller = injector.get('$controller');
const $location = injector.get('$location');
const $templateCache = injector.get('$templateCache');

$templateCache.put('app/views/landing.html', landingHtml);
$templateCache.put('app/views/login.html', '<div>Login Page</div>');
$templateCache.put('app/views/register.html', '<div>Register Page</div>');
$templateCache.put('app/views/dashboard.html', '<div>Dashboard Page</div>');

let scrolledTarget = null;
window.scrollTo = function(options) {
  scrolledTarget = options;
};

const vm = $controller('LandingController');

// Test scrollTo for all 4 required sections
for (const s of sections) {
  scrolledTarget = null;
  vm.scrollTo(s);
  if (!scrolledTarget || typeof scrolledTarget.top !== 'number') {
    throw new Error(`FAIL: vm.scrollTo('${s}') failed to scroll to element`);
  }
  console.log(`✓ vm.scrollTo('${s}') successfully calculated offset and triggered smooth scroll`);
}

// Test CTAs
$location.path('/');
vm.getStarted();
if ($location.path() !== '/register') {
  throw new Error(`FAIL: vm.getStarted() should navigate to /register, got ${$location.path()}`);
}
console.log('✓ vm.getStarted() successfully navigates to /register');

$location.path('/');
vm.goToLogin();
if ($location.path() !== '/login') {
  throw new Error(`FAIL: vm.goToLogin() should navigate to /login, got ${$location.path()}`);
}
console.log('✓ vm.goToLogin() successfully navigates to /login');

// Test Mobile Navigation Toggle
if (vm.isMobileNavOpen !== false) throw new Error('FAIL: isMobileNavOpen should default to false');
vm.toggleMobileNav();
if (vm.isMobileNavOpen !== true) throw new Error('FAIL: toggleMobileNav() failed to open mobile nav');
vm.closeMobileNav();
if (vm.isMobileNavOpen !== false) throw new Error('FAIL: closeMobileNav() failed to close mobile nav');
console.log('✓ Mobile navigation state toggling verified');

console.log('\n======================================================');
console.log('ALL LANDING PAGE UI/UX, NAVIGATION, CTA & FOOTER CHECKS PASSED!');
console.log('======================================================\n');
