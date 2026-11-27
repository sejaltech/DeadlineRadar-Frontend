// Comprehensive Backend API Integration Test
const http = require('http');

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch(e) { json = data; }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('=== STARTING INTEGRATION TESTS ===\n');
  const timestamp = Date.now();
  const testEmail = `student_${timestamp}@university.edu`;
  const testPassword = 'Password123!';
  let token = '';
  let userId = null;
  let subjectId = null;
  let assignmentId = null;

  // 1. Register Student
  console.log('1. Testing POST /api/auth/register...');
  const regRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/auth/register',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    name: 'Radar Tester',
    email: testEmail,
    password: testPassword
  });

  console.log(`Status: ${regRes.status}`);
  if (regRes.status !== 201) {
    console.error('Registration failed:', regRes.body);
    process.exit(1);
  }
  token = regRes.body.token;
  userId = regRes.body.userId;
  console.log(`✓ Registration passed! UserId: ${userId}, Token received.`);

  // 2. Login Student
  console.log('\n2. Testing POST /api/auth/login...');
  const loginRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    email: testEmail,
    password: testPassword
  });
  console.log(`Status: ${loginRes.status}`);
  if (loginRes.status !== 200 || !loginRes.body.token) {
    console.error('Login failed:', loginRes.body);
    process.exit(1);
  }
  token = loginRes.body.token;
  console.log(`✓ Login passed! Token verified.`);

  // 3. Get Current User (/api/auth/me)
  console.log('\n3. Testing GET /api/auth/me with Bearer token...');
  const meRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/auth/me',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log(`Status: ${meRes.status}`);
  if (meRes.status !== 200 || meRes.body.email !== testEmail) {
    console.error('Get current user failed:', meRes.body);
    process.exit(1);
  }
  console.log(`✓ Auth me passed! User name: ${meRes.body.name}`);

  // 4. Create Subject
  console.log('\n4. Testing POST /api/subjects...');
  const subRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/subjects',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, {
    subjectName: 'Software Engineering'
  });
  console.log(`Status: ${subRes.status}`);
  if (subRes.status !== 201 || !subRes.body.subjectId) {
    console.error('Create subject failed:', subRes.body);
    process.exit(1);
  }
  subjectId = subRes.body.subjectId;
  console.log(`✓ Subject created! SubjectId: ${subjectId}, Name: ${subRes.body.subjectName}`);

  // 5. Get Subjects
  console.log('\n5. Testing GET /api/subjects...');
  const getSubsRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/subjects',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log(`Status: ${getSubsRes.status}, Count: ${getSubsRes.body.length}`);
  if (getSubsRes.status !== 200 || !Array.isArray(getSubsRes.body)) {
    console.error('Get subjects failed:', getSubsRes.body);
    process.exit(1);
  }
  console.log(`✓ Get subjects passed!`);

  // 6. Create Assignment
  console.log('\n6. Testing POST /api/assignments...');
  const assignRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/assignments',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, {
    subjectId: subjectId,
    title: 'Architecture & Design Patterns',
    description: 'Implement MVC and dependency injection pattern report',
    dueDate: '2026-11-30',
    priority: 'High',
    estimatedHours: 6.0,
    status: 'Pending'
  });
  console.log(`Status: ${assignRes.status}`);
  if (assignRes.status !== 201 || !assignRes.body.assignmentId) {
    console.error('Create assignment failed:', assignRes.body);
    process.exit(1);
  }
  assignmentId = assignRes.body.assignmentId;
  console.log(`✓ Assignment created! AssignmentId: ${assignmentId}, Title: ${assignRes.body.title}`);

  // 7. Get Assignments with Filters
  console.log('\n7. Testing GET /api/assignments with filters...');
  const getAssignRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: `/api/assignments?subjectId=${subjectId}&priority=High&status=Pending`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log(`Status: ${getAssignRes.status}, Count: ${getAssignRes.body.length}`);
  if (getAssignRes.status !== 200 || getAssignRes.body.length !== 1) {
    console.error('Filtered get assignments failed:', getAssignRes.body);
    process.exit(1);
  }
  console.log(`✓ Get assignments with filters passed!`);

  // 8. Patch Assignment Status
  console.log('\n8. Testing PATCH /api/assignments/{id}/status...');
  const patchRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: `/api/assignments/${assignmentId}/status`,
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, {
    status: 'Completed'
  });
  console.log(`Status: ${patchRes.status}, Updated Status: ${patchRes.body.status}`);
  if (patchRes.status !== 200 || patchRes.body.status !== 'Completed') {
    console.error('Patch status failed:', patchRes.body);
    process.exit(1);
  }
  console.log(`✓ Patch assignment status passed!`);

  // 9. Put (Update) Assignment
  console.log('\n9. Testing PUT /api/assignments/{id}...');
  const putRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: `/api/assignments/${assignmentId}`,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, {
    subjectId: subjectId,
    title: 'Architecture & Design Patterns (Revised)',
    description: 'Updated with sequence diagrams and test reports',
    dueDate: '2026-12-05',
    priority: 'Medium',
    estimatedHours: 4.5,
    status: 'In Progress'
  });
  console.log(`Status: ${putRes.status}, Updated Title: ${putRes.body.title}`);
  if (putRes.status !== 200 || putRes.body.priority !== 'Medium') {
    console.error('Put assignment failed:', putRes.body);
    process.exit(1);
  }
  console.log(`✓ Update assignment passed!`);

  // 10. CORS Preflight & Origin Check
  console.log('\n10. Testing CORS Preflight OPTIONS from http://localhost:4200...');
  const corsRes = await request({
    hostname: 'localhost',
    port: 8080,
    path: '/api/assignments',
    method: 'OPTIONS',
    headers: {
      'Origin': 'http://localhost:4200',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Authorization,Content-Type'
    }
  });
  console.log(`Status: ${corsRes.status}, Allow-Origin: ${corsRes.headers['access-control-allow-origin']}`);
  if (corsRes.status !== 200 || corsRes.headers['access-control-allow-origin'] !== 'http://localhost:4200') {
    console.error('CORS verification failed:', corsRes.headers);
    process.exit(1);
  }
  console.log(`✓ CORS preflight verification passed!`);

  console.log('\n=============================================');
  console.log('ALL 10 API & CORS INTEGRATION TESTS PASSED!');
  console.log('=============================================\n');
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
