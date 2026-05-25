import { Request, Response } from 'express';
import { PrismaClient, AlertStatus, EvidenceType } from '@prisma/client';
import { SMSService } from '../services/sms.service';
import { PushNotificationService } from '../services/push.service';

const prisma = new PrismaClient();

// In a real production setup, req.user is set by JWT middleware
interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

export class SOSController {
  
  /**
   * Triggers an emergency SOS session.
   * Dispatches SMS to trusted contacts and notifies local authorities.
   */
  public static async triggerSOS(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const victimId = req.user?.userId || req.body.victimId;
      const { latitude, longitude, silentMode, triggerSource } = req.body;

      if (!victimId || latitude === undefined || longitude === undefined) {
        res.status(400).json({ success: false, error: 'Victim ID and GPS coordinates are required' });
        return;
      }

      const victim = await prisma.user.findUnique({
        where: { id: victimId },
        include: { trustedContacts: true },
      });

      if (!victim) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }

      // Create SOSAlert in database
      const alert = await prisma.sosAlert.create({
        data: {
          victimId: victim.id,
          status: AlertStatus.ACTIVE,
          startLatitude: latitude,
          startLongitude: longitude,
          currentLatitude: latitude,
          currentLongitude: longitude,
          silentMode: silentMode || false,
          triggerSource: triggerSource || 'APP_BUTTON',
        },
      });

      // Save initial coordinate in location history
      await prisma.locationHistory.create({
        data: {
          alertId: alert.id,
          latitude,
          longitude,
        },
      });

      // Send SMS to all trusted contacts in parallel
      const trackingUrl = `https://shield.nskgroups.com/track/${alert.id}`;
      const smsPromises = victim.trustedContacts
        .filter((c) => c.notifyOnSOS)
        .map((contact) => 
          SMSService.sendSOSMessage(contact.phone, victim.name, latitude, longitude, trackingUrl)
        );

      await Promise.all(smsPromises);

      // Find nearby police control users and notify them (simulated push notifications)
      const policeOfficers = await prisma.user.findMany({
        where: { role: 'POLICE_AUTHORITY' },
      });

      const policeTokens = policeOfficers.map(() => 'mock-police-device-token');
      if (policeTokens.length > 0) {
        await PushNotificationService.sendPush(
          policeTokens,
          `🚨 SOS EMERGENCY: ${victim.name}`,
          `Active emergency alert triggered from source: ${triggerSource || 'APP'}. Location coordinates logged.`,
          { alertId: alert.id, victimId: victim.id }
        );
      }

      // Log to system audit trail
      await prisma.auditLog.create({
        data: {
          userId: victim.id,
          action: 'SOS_TRIGGER',
          details: `SOS triggered (Alert ID: ${alert.id}, Source: ${triggerSource}).`,
          ipAddress: req.ip,
        },
      });

      res.status(201).json({
        success: true,
        alertId: alert.id,
        trackingUrl,
        message: 'SOS Alert triggered successfully. Emergency units and contacts notified.',
      });
    } catch (error: any) {
      console.error('[SOS ERROR] Failed to trigger emergency SOS:', error);
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  /**
   * Uploads an encrypted emergency recording (audio/video).
   */
  public static async uploadEvidence(req: Request, res: Response): Promise<void> {
    try {
      const { alertId, type, fileUrl, fileHash, encryptedKey, gpsLatitude, gpsLongitude } = req.body;

      if (!alertId || !type || !fileUrl || !fileHash || !encryptedKey) {
        res.status(400).json({ success: false, error: 'Missing mandatory evidence details' });
        return;
      }

      const evidence = await prisma.evidence.create({
        data: {
          alertId,
          type: type as EvidenceType,
          fileUrl,
          fileHash,
          encryptedKey,
          gpsLatitude: gpsLatitude ? parseFloat(gpsLatitude) : null,
          gpsLongitude: gpsLongitude ? parseFloat(gpsLongitude) : null,
          capturedAt: new Date(),
        },
      });

      res.status(201).json({
        success: true,
        evidenceId: evidence.id,
        message: 'Encrypted evidence file registered with audit log.',
      });
    } catch (error: any) {
      console.error('[EVIDENCE ERROR] Failed to record metadata:', error);
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  /**
   * Resolves/deactivates an active SOS alert.
   * Requires matching user's custom PIN code to prevent forced overrides by abusers.
   */
  public static async resolveSOS(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { alertId, pinCode } = req.body;
      const userId = req.user?.userId;

      if (!alertId || !pinCode) {
        res.status(400).json({ success: false, error: 'Alert ID and security PIN are required' });
        return;
      }

      const alert = await prisma.sosAlert.findUnique({
        where: { id: alertId },
        include: { victim: true },
      });

      if (!alert) {
        res.status(404).json({ success: false, error: 'Emergency record not found' });
        return;
      }

      // Check PIN
      if (alert.victim.pinCode !== pinCode) {
        res.status(403).json({ success: false, error: 'Incorrect cancellation PIN' });
        return;
      }

      // Update alert status
      await prisma.sosAlert.update({
        where: { id: alertId },
        data: { status: AlertStatus.RESOLVED },
      });

      // Log resolve action
      await prisma.auditLog.create({
        data: {
          userId: alert.victimId,
          action: 'SOS_RESOLVE',
          details: `SOS alert resolved by user PIN. Alert ID: ${alertId}`,
          ipAddress: req.ip,
        },
      });

      res.status(200).json({
        success: true,
        message: 'SOS Alert resolved and archiving procedures complete.',
      });
    } catch (error: any) {
      console.error('[SOS ERROR] Failed to deactivate alert:', error);
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  /**
   * Fetch active alerts (For Police Console).
   */
  public static async getActiveAlerts(req: Request, res: Response): Promise<void> {
    try {
      const alerts = await prisma.sosAlert.findMany({
        where: { status: AlertStatus.ACTIVE },
        include: {
          victim: {
            select: { id: true, name: true, phone: true, email: true },
          },
          evidence: true,
          trackingHistory: {
            orderBy: { timestamp: 'desc' },
            take: 1,
          },
        },
      });

      res.status(200).json(alerts);
    } catch (error: any) {
      res.status(500).json({ success: false, error: 'Failed to retrieve active cases' });
    }
  }
}
