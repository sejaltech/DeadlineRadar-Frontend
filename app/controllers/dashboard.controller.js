(function() {
  'use strict';

  angular.module('deadlineRadarApp')
    .controller('DashboardController', ['$rootScope', '$q', '$location', 'AuthService', 'SubjectService', 'AssignmentService', 'WorkloadService', 'ConflictService', 'ToastService',
      function($rootScope, $q, $location, AuthService, SubjectService, AssignmentService, WorkloadService, ConflictService, ToastService) {
        var vm = this;

        vm.user = AuthService.getUser();
        vm.loading = true;
        vm.error = null;

        vm.subjects = [];
        vm.assignments = [];
        vm.stats = {};
        vm.conflicts = [];
        vm.upcomingAssignments = [];
        vm.recentAssignments = [];
        vm.radarBlips = [];
        vm.selectedRadarAssignment = null;

        // Motivational Study Quotes
        var quotes = [
          { quote: "Focus on progress, not perfection.", author: "Study Studio Mantra" },
          { quote: "Clear deadlines turn vague wishes into real achievements.", author: "Academic Flow" },
          { quote: "Consistent daily rhythm conquers any exam week.", author: "Student Wisdom" },
          { quote: "Take it one assignment at a time. You've got this!", author: "Nimbus Companion" }
        ];
        vm.studyQuote = quotes[Math.floor(Math.random() * quotes.length)];

        // Quick add modal state
        vm.showQuickAddModal = false;
        vm.quickAddLoading = false;
        vm.quickAddError = '';
        vm.newAssignment = {
          subjectId: '',
          title: '',
          description: '',
          dueDate: '',
          priority: 'Medium',
          estimatedHours: 2.0,
          status: 'Pending'
        };

        // Priority chart configuration
        vm.priorityChart = null;

        vm.loadDashboardData = function() {
          vm.loading = true;
          vm.error = null;

          $q.all([
            SubjectService.getSubjects(),
            AssignmentService.getAssignments()
          ])
          .then(function(results) {
            vm.subjects = results[0] || [];
            vm.assignments = results[1] || [];

            // Calculate statistics
            vm.stats = WorkloadService.analyze(vm.assignments, vm.subjects);

            // Calculate conflicts
            vm.conflicts = ConflictService.detectConflicts(vm.assignments);

            // Filter upcoming deadlines (next 10 days, not completed)
            var todayStr = WorkloadService.getTodayString();

            vm.upcomingAssignments = vm.assignments
              .filter(function(a) {
                return a.status !== 'Completed' && a.dueDate && a.dueDate >= todayStr;
              })
              .sort(function(a, b) {
                return a.dueDate.localeCompare(b.dueDate);
              })
              .slice(0, 8);

            // Recent assignments
            vm.recentAssignments = vm.assignments.slice().sort(function(a, b) {
              return (b.assignmentId || 0) - (a.assignmentId || 0);
            }).slice(0, 5);

            // Build Signature Animated Deadline Radar Blips with real assignment deadlines
            computeRadarBlips(todayStr);

            // Setup Priority chart with pastel styling
            setupCharts();
          })
          .catch(function(err) {
            vm.error = err.message || 'Failed to load dashboard data.';
          })
          .finally(function() {
            vm.loading = false;
          });
        };

        function computeRadarBlips(todayStr) {
          var uncompleted = vm.assignments.filter(function(a) {
            return a.status !== 'Completed' && a.dueDate;
          });

          // Sort by due date
          uncompleted.sort(function(a, b) {
            return a.dueDate.localeCompare(b.dueDate);
          });

          var activeList = uncompleted.slice(0, 10);
          var blips = [];
          var count = activeList.length;

          activeList.forEach(function(a, idx) {
            var todayDate = new Date(todayStr);
            var dueDate = new Date(a.dueDate);
            var diffDays = Math.ceil((dueDate.getTime() - todayDate.getTime()) / (1000 * 3600 * 24));

            var ring = 'distant';
            var distPct = 43; // outer ring
            var urgencyClass = 'low';

            if (diffDays <= 2) {
              ring = 'urgent';
              distPct = 14 + (idx % 2) * 5; // inner ring (14-19%)
              urgencyClass = 'urgent';
            } else if (diffDays <= 5) {
              ring = 'medium';
              distPct = 28 + (idx % 2) * 6; // middle ring (28-34%)
              urgencyClass = a.priority === 'High' ? 'urgent' : 'medium';
            } else {
              ring = 'distant';
              distPct = 39 + (idx % 2) * 4; // outer ring
              urgencyClass = a.priority === 'High' ? 'medium' : 'low';
            }

            // Distribute polar angles around 360 degrees so dots don't clash
            var baseAngle = count > 0 ? (idx * (360 / count) + 35) : 45;
            var rad = baseAngle * (Math.PI / 180);

            var x = 50 + distPct * Math.cos(rad);
            var y = 50 + distPct * Math.sin(rad);

            blips.push({
              assignment: a,
              x: x.toFixed(2),
              y: y.toFixed(2),
              diffDays: diffDays,
              ring: ring,
              urgencyClass: urgencyClass,
              daysText: diffDays <= 0 ? 'Due Today!' : (diffDays === 1 ? 'Due Tomorrow' : 'In ' + diffDays + ' days')
            });
          });

          vm.radarBlips = blips;
        }

        vm.selectRadarBlip = function(blip) {
          vm.selectedRadarAssignment = blip.assignment;
        };

        function setupCharts() {
          if (!vm.stats || !vm.stats.priorityDistribution) return;

          var prio = vm.stats.priorityDistribution;
          vm.priorityChart = {
            type: 'doughnut',
            data: {
              labels: ['High', 'Medium', 'Low'],
              datasets: [{
                data: [prio.High.count, prio.Medium.count, prio.Low.count],
                backgroundColor: ['#F9D0E2', '#FFDCC5', '#C9EDDF'],
                borderColor: '#ffffff',
                borderWidth: 3,
                hoverOffset: 6
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: {
                    boxWidth: 12,
                    boxHeight: 12,
                    usePointStyle: true,
                    pointStyle: 'circle',
                    font: { size: 12, family: "'Plus Jakarta Sans', sans-serif", weight: '600' },
                    color: '#302B43'
                  }
                }
              },
              cutout: '72%'
            }
          };
        }

        // Quick status patch directly from dashboard
        vm.quickUpdateStatus = function(assignment, newStatus) {
          AssignmentService.updateStatus(assignment.assignmentId, newStatus, assignment.title)
            .then(function() {
              assignment.status = newStatus;
              vm.stats = WorkloadService.analyze(vm.assignments, vm.subjects);
              vm.conflicts = ConflictService.detectConflicts(vm.assignments);

              var todayStr = WorkloadService.getTodayString();
              computeRadarBlips(todayStr);
              setupCharts();

              // Trigger pastel celebration confetti if Completed!
              if (newStatus === 'Completed') {
                $rootScope.$broadcast('celebrate:confetti', { title: assignment.title });
              }
            })
            .catch(function(err) {
              ToastService.error(err.message || 'Failed to update status.');
            });
        };

        // Quick add assignment modal
        vm.openQuickAddModal = function() {
          vm.quickAddError = '';
          vm.newAssignment = {
            subjectId: vm.subjects.length > 0 ? vm.subjects[0].subjectId : '',
            title: '',
            description: '',
            dueDate: WorkloadService.getTodayString(),
            priority: 'Medium',
            estimatedHours: 2.0,
            status: 'Pending'
          };
          vm.showQuickAddModal = true;
        };

        vm.closeQuickAddModal = function() {
          vm.showQuickAddModal = false;
        };

        vm.submitQuickAdd = function(form) {
          if (form.$invalid) return;

          vm.quickAddLoading = true;
          vm.quickAddError = '';

          AssignmentService.createAssignment(vm.newAssignment)
            .then(function() {
              vm.closeQuickAddModal();
              vm.loadDashboardData();
              ToastService.success('Assignment added to radar!');
            })
            .catch(function(err) {
              vm.quickAddError = err.message || 'Failed to create assignment.';
            })
            .finally(function() {
              vm.quickAddLoading = false;
            });
        };

        // Initialize
        vm.loadDashboardData();
      }]);
})();
