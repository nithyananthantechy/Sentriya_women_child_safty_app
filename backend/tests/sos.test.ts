import request from 'supertest';
import { app } from '../src/app';

// Mock the Prisma client so we don't need a live database running for our test validation suite
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    user: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({
        id: 'mock-user-123',
        name: 'Jane Tester',
        email: 'jane@test.com',
        phone: '+919999900000',
        role: 'NORMAL_USER',
        pinCode: '1234',
        trustedDevices: [],
      }),
      findUnique: jest.fn().mockResolvedValue({
        id: 'mock-user-123',
        name: 'Jane Tester',
        email: 'jane@test.com',
        phone: '+919999900000',
        passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890', // pre-hashed placeholder
        role: 'NORMAL_USER',
        pinCode: '1234',
        trustedDevices: [],
        trustedContacts: [],
      }),
      update: jest.fn().mockResolvedValue(true),
    },
    sosAlert: {
      create: jest.fn().mockResolvedValue({
        id: 'mock-alert-999',
        victimId: 'mock-user-123',
        status: 'ACTIVE',
        startLatitude: 13.08,
        startLongitude: 80.27,
      }),
      findUnique: jest.fn().mockResolvedValue({
        id: 'mock-alert-999',
        victimId: 'mock-user-123',
        status: 'ACTIVE',
        victim: { pinCode: '1234' },
      }),
      update: jest.fn().mockResolvedValue(true),
    },
    locationHistory: {
      create: jest.fn().mockResolvedValue(true),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue(true),
    },
  };
  
  return {
    PrismaClient: jest.fn().mockImplementation(() => mockPrisma),
    Role: {
      NORMAL_USER: 'NORMAL_USER',
      SUPER_ADMIN: 'SUPER_ADMIN',
    },
    AlertStatus: {
      ACTIVE: 'ACTIVE',
      RESOLVED: 'RESOLVED',
    },
  };
});

describe('SENTRIYA Backend Test Suite', () => {
  let authToken = '';

  beforeAll(async () => {
    // Override bcrypt check for performance and ease in mock testing
    const bcrypt = require('bcryptjs');
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as any);
  });

  it('should authenticate user and return JWT token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'jane@test.com',
        password: 'SecurePassword123',
        deviceId: 'device-id-xyz',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('token');
    authToken = res.body.token;
  });

  it('should prevent unauthorized requests from triggering SOS', async () => {
    const res = await request(app)
      .post('/api/sos/trigger')
      .send({
        latitude: 13.08,
        longitude: 80.27,
      });

    expect(res.status).toBe(401);
  });

  it('should allow authenticated users to trigger SOS', async () => {
    const res = await request(app)
      .post('/api/sos/trigger')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        latitude: 13.08,
        longitude: 80.27,
        silentMode: false,
        triggerSource: 'PANIC_BUTTON',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('alertId');
  });

  it('should allow resolving SOS alert with correct security PIN code', async () => {
    const res = await request(app)
      .post('/api/sos/deactivate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        alertId: 'mock-alert-999',
        pinCode: '1234',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

