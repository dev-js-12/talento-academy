import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { User } from '../../../models/User.model';
import { apiCall, createTestUser, startTestServer, type TestServer } from '../../../tests/lms/testHelper';

describe('Mock interview session input validation', () => {
  let server: TestServer;
  let studentId = '';
  let studentToken = '';

  before(async () => {
    server = await startTestServer();
    const student = await createTestUser('student', 'interview-validation');
    studentId = student.user.id;
    studentToken = student.token;
  });

  after(async () => {
    if (studentId) await User.deleteOne({ _id: studentId });
    await server.close();
    await mongoose.disconnect();
  });

  const invalidRoleBodies: Array<[string, Record<string, unknown>]> = [
    ['missing role', { interviewType: 'technical', difficulty: 'beginner' }],
    ['non-string role', { interviewType: 'technical', role: 123, difficulty: 'beginner' }],
    ['blank role', { interviewType: 'technical', role: '   ', difficulty: 'beginner' }],
  ];

  for (const [label, body] of invalidRoleBodies) {
    it(`returns 400 VALIDATION_ERROR for ${label}`, async () => {
      const response = await apiCall(
        server.baseUrl,
        'POST',
        '/api/ai/mock-interview/sessions',
        body,
        studentToken
      );

      assert.equal(response.status, 400);
      assert.equal(response.json.error.code, 'VALIDATION_ERROR');
    });
  }
});
