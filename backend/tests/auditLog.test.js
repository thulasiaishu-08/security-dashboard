const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const AuditLog = require('../src/models/AuditLog');

let mongod;
let app;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

afterEach(async () => {
  await AuditLog.deleteMany({});
});

function sampleRecord(overrides = {}) {
  return {
    actor: 'priya.nair@company.com',
    role: 'admin',
    action: 'DELETE_USER',
    resource: '/api/users/334',
    resourceType: 'USER',
    ipAddress: '192.168.1.45',
    region: 'ap-south-1',
    severity: 'HIGH',
    status: 'Unresolved',
    timestamp: '2025-06-14T08:32:11Z',
    ...overrides,
  };
}

describe('POST /api/audit-logs/bulk', () => {
  it('inserts all valid records and reports the count', async () => {
    const logs = [sampleRecord(), sampleRecord({ actor: 'arun.kumar@company.com' })];
    const res = await request(app).post('/api/audit-logs/bulk').send({ logs });

    expect(res.status).toBe(201);
    expect(res.body.insertedCount).toBe(2);
    expect(res.body.failedCount).toBe(0);
    await expect(AuditLog.countDocuments()).resolves.toBe(2);
  });

  it('inserts the valid records and reports errors for invalid ones by index', async () => {
    const logs = [sampleRecord(), { actor: 'missing-fields@company.com' }];
    const res = await request(app).post('/api/audit-logs/bulk').send({ logs });

    expect(res.status).toBe(201);
    expect(res.body.insertedCount).toBe(1);
    expect(res.body.failedCount).toBe(1);
    expect(res.body.errors[0].index).toBe(1);
  });

  it('rejects a request with no logs array', async () => {
    const res = await request(app).post('/api/audit-logs/bulk').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/audit-logs', () => {
  beforeEach(async () => {
    await AuditLog.insertMany([
      sampleRecord({ actor: 'priya.nair@company.com', severity: 'HIGH', timestamp: new Date('2025-06-14T08:00:00Z') }),
      sampleRecord({ actor: 'arun.kumar@company.com', severity: 'LOW', timestamp: new Date('2025-06-15T08:00:00Z') }),
      sampleRecord({ actor: 'meera.iyer@company.com', severity: 'CRITICAL', timestamp: new Date('2025-06-16T08:00:00Z') }),
    ]);
  });

  it('paginates results', async () => {
    const res = await request(app).get('/api/audit-logs').query({ page: 1, limit: 2 });
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination.total).toBe(3);
    expect(res.body.pagination.totalPages).toBe(2);
  });

  it('filters by severity', async () => {
    const res = await request(app).get('/api/audit-logs').query({ severity: 'LOW' });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].actor).toBe('arun.kumar@company.com');
  });

  it('searches by actor substring', async () => {
    const res = await request(app).get('/api/audit-logs').query({ search: 'priya' });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].actor).toBe('priya.nair@company.com');
  });

  it('sorts by timestamp ascending', async () => {
    const res = await request(app).get('/api/audit-logs').query({ sortBy: 'timestamp', sortOrder: 'asc' });
    expect(res.body.data[0].actor).toBe('priya.nair@company.com');
    expect(res.body.data[2].actor).toBe('meera.iyer@company.com');
  });
});
