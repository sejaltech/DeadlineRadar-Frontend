(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('AuthController', ['$location', 'AuthService', 'ToastService', function($location, AuthService, ToastService) {
      var vm = this;

      vm.isLogin = $location.path() === '/login';
      vm.showPassword = false;
      vm.showConfirmPassword = false;
      vm.loading = false;
      vm.errorMessage = '';

      vm.formData = {
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
      };

      vm.toggleShowPassword = function() {
        vm.showPassword = !vm.showPassword;
      };

      vm.toggleShowConfirmPassword = function() {
        vm.showConfirmPassword = !vm.showConfirmPassword;
      };

      vm.submitLogin = function(form) {
        vm.errorMessage = '';
        if (form && form.$invalid) {
          vm.errorMessage = 'Please provide a valid email and password.';
          return;
        }

        vm.loading = true;
        AuthService.login({
          email: vm.formData.email.trim(),
          password: vm.formData.password
        })
        .then(function() {
          $location.path('/dashboard');
        })
        .catch(function(err) {
          vm.errorMessage = err.message || 'Login failed. Please check your credentials.';
        })
        .finally(function() {
          vm.loading = false;
        });
      };

      vm.submitRegister = function(form) {
        vm.errorMessage = '';

        if (form && form.$invalid) {
          vm.errorMessage = 'Please complete all required fields correctly.';
          return;
        }

        if (vm.formData.password !== vm.formData.confirmPassword) {
          vm.errorMessage = 'Passwords do not match. Please ensure both passwords match.';
          return;
        }

        if (vm.formData.password.length < 6) {
          vm.errorMessage = 'Password must be at least 6 characters long.';
          return;
        }

        vm.loading = true;
        AuthService.register({
          name: vm.formData.name.trim(),
          email: vm.formData.email.trim(),
          password: vm.formData.password
        })
        .then(function() {
          $location.path('/dashboard');
        })
        .catch(function(err) {
          vm.errorMessage = err.message || 'Registration failed. Please try a different email.';
        })
        .finally(function() {
          vm.loading = false;
        });
      };
    }]);
})();
