import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';

process.env.JWT_SECRET ||= 'test-secret';
const uri = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/interntrack_test';

const api = request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const account = { name: 'Asha', email: 'asha@example.com', password: 'password123' };
let token;
let otherToken;
let id;

before(async () => {
  // Guard: the database is dropped, so its name must end in "_test".
  assert.match(new URL(uri).pathname, /_test$/);
  await connectDB(uri);
  await mongoose.connection.dropDatabase();
  await User.init(); // build the unique email index before testing duplicates
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('register returns a token and never the password hash', async () => {
  const res = await api.post('/api/auth/register').send(account).expect(201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.passwordHash, undefined);
  token = res.body.token;
});

test('register rejects duplicates, short passwords and bad emails', async () => {
  await api.post('/api/auth/register').send(account).expect(409);
  await api.post('/api/auth/register').send({ ...account, email: 'b@x.com', password: 'short' }).expect(400);
  await api.post('/api/auth/register').send({ ...account, email: 'nope' }).expect(400);
});

test('login works and rejects wrong passwords and injection attempts', async () => {
  await api.post('/api/auth/login').send({ email: 'ASHA@example.com', password: account.password }).expect(200);
  await api.post('/api/auth/login').send({ email: account.email, password: 'wrongpass1' }).expect(401);
  await api.post('/api/auth/login').send({ email: { $ne: null }, password: 'password123' }).expect(400);
});

test('protected routes need a valid token', async () => {
  await api.get('/api/applications').expect(401);
  await api.get('/api/applications').set(auth('garbage')).expect(401);
});

test('create saves an application with defaults', async () => {
  const res = await api
    .post('/api/applications')
    .set(auth(token))
    .send({ company: 'Acme (India)', role: 'SDE Intern' })
    .expect(201);
  assert.equal(res.body.status, 'Applied');
  id = res.body._id;
});

test('create validates input', async () => {
  const bad = [
    { role: 'SDE' },
    { company: 'A', role: 'B', status: 'Hired' },
    { company: 'A', role: 'B', link: 'javascript:alert(1)' },
    { company: 'A', role: 'B', deadline: 'tomorrow' },
  ];
  for (const body of bad) {
    await api.post('/api/applications').set(auth(token)).send(body).expect(400);
  }
});

test('list supports search (including regex characters) and status filter', async () => {
  const found = await api.get('/api/applications?search=(india').set(auth(token)).expect(200);
  assert.equal(found.body.length, 1);
  const none = await api.get('/api/applications?status=Offer').set(auth(token)).expect(200);
  assert.equal(none.body.length, 0);
});

test('update changes status, runs validation and stats follow', async () => {
  const url = `/api/applications/${id}`;
  await api.put(url).set(auth(token)).send({ status: 'Interview' }).expect(200);
  await api.put(url).set(auth(token)).send({ company: '' }).expect(400);
  const res = await api.get('/api/applications/stats').set(auth(token)).expect(200);
  assert.equal(res.body.total, 1);
  assert.equal(res.body.byStatus.Interview, 1);
});

test('one user cannot see or change another user\'s data', async () => {
  const res = await api.post('/api/auth/register').send({ ...account, email: 'ravi@example.com' });
  otherToken = res.body.token;
  const list = await api.get('/api/applications').set(auth(otherToken)).expect(200);
  assert.equal(list.body.length, 0);
  await api.put(`/api/applications/${id}`).set(auth(otherToken)).send({ status: 'Offer' }).expect(404);
  await api.delete(`/api/applications/${id}`).set(auth(otherToken)).expect(404);
});

test('bad ids, bad JSON and unknown routes give clean errors', async () => {
  await api.delete('/api/applications/123').set(auth(token)).expect(400);
  await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{oops').expect(400);
  await api.get('/api/nothing').expect(404);
});

test('search by role finds matching applications', async () => {
  await api.post('/api/applications').set(auth(token)).send({ company: 'B', role: 'Data Scientist' }).expect(201);
  const found = await api.get('/api/applications?search=data scientist').set(auth(token)).expect(200);
  assert.equal(found.body.length, 1);
  assert.equal(found.body[0].role, 'Data Scientist');

  const none = await api.get('/api/applications?search=astronaut').set(auth(token)).expect(200);
  assert.equal(none.body.length, 0);
});

test('delete removes the application', async () => {
  await api.delete(`/api/applications/${id}`).set(auth(token)).expect(204);
  await api.delete(`/api/applications/${id}`).set(auth(token)).expect(404);
});
