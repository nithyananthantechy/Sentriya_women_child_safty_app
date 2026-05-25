import { Request, Response } from 'express';
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { SMSService } from '../services/sms.service';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secure-jwt-signing-secret-key-nsk-groups';

export class AuthController {
  
  /**
   * Registers a new user. Enforces uniqueness on email and phone numbers.
   */
  public static async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, phone, password, role, pinCode } = req.body;

      if (!name || !email || !phone || !password) {
        res.status(400).json({ success: false, error: 'Name, email, phone, and password are required' });
        return;
      }

      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: { OR: [{ email }, { phone }] },
      });

      if (existingUser) {
        res.status(400).json({ success: false, error: 'Email or phone number already registered' });
        return;
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      // Create new user
      const user = await prisma.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash,
          role: role ? (role as Role) : Role.NORMAL_USER,
          pinCode: pinCode || '1234',
        },
      });

      // Log action
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'AUTH_REGISTER',
          details: `User registered with role: ${user.role}`,
          ipAddress: req.ip,
        },
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        userId: user.id,
      });
    } catch (error: any) {
      console.error('[AUTH ERROR] Registration failed:', error);
      res.status(500).json({ success: false, error: 'Internal server error during registration' });
    }
  }

  /**
   * standard password-based login. Returns token + user profile.
   */
  public static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, deviceId } = req.body;

      if (!email || !password) {
        res.status(400).json({ success: false, error: 'Email and password are required' });
        return;
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        res.status(401).json({ success: false, error: 'Invalid credentials' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ success: false, error: 'Invalid credentials' });
        return;
      }

      // Check trusted device or add to list if not present
      let trustedDevices = [...user.trustedDevices];
      if (deviceId && !trustedDevices.includes(deviceId)) {
        trustedDevices.push(deviceId);
        await prisma.user.update({
          where: { id: user.id },
          data: { trustedDevices },
        });
      }

      const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

      // Log action
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'AUTH_LOGIN',
          details: `User logged in. Device: ${deviceId || 'Unknown'}`,
          ipAddress: req.ip,
        },
      });

      res.status(200).json({
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      });
    } catch (error: any) {
      console.error('[AUTH ERROR] Login failed:', error);
      res.status(500).json({ success: false, error: 'Internal server error during login' });
    }
  }

  /**
   * Endpoint to mock sending an OTP to a phone number.
   */
  public static async requestOTP(req: Request, res: Response): Promise<void> {
    try {
      const { phone } = req.body;
      if (!phone) {
        res.status(400).json({ success: false, error: 'Phone number is required' });
        return;
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store in memory or database mock. Here, we simulate and log it.
      await SMSService.sendOTP(phone, otp);

      res.status(200).json({
        success: true,
        message: 'OTP verification code dispatched',
        otpCodeMock: process.env.NODE_ENV !== 'production' ? otp : undefined, // expose mock key in testing
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: 'Failed to request OTP' });
    }
  }
}
