export class PushNotificationService {
  /**
   * Dispatches push notifications to active devices.
   * If Firebase Admin SDK JSON is not supplied, falls back to logging events for debugging.
   */
  public static async sendPush(
    deviceTokens: string[],
    title: string,
    body: string,
    payload: Record<string, string> = {}
  ): Promise<{ success: boolean; dispatchedCount: number }> {
    console.log(`[PUSH OUTBOUND] Targets: [${deviceTokens.join(', ')}] | Title: "${title}" | Body: "${body}"`);

    const hasConfig = !!process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    if (!hasConfig) {
      console.log('[PUSH] Firebase service credentials missing. Simulated push dispatch completed.');
      return { success: true, dispatchedCount: deviceTokens.length };
    }

    try {
      const admin = require('firebase-admin');
      
      // Initialize Firebase App if not already initialized
      if (admin.apps.length === 0) {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON!);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
        });
      }

      const message = {
        notification: {
          title,
          body,
        },
        data: payload,
        tokens: deviceTokens,
      };

      const response = await admin.messaging().sendEachForMulticast(message);
      console.log(`[PUSH SUCCESS] Firebase responses: ${response.successCount} sent, ${response.failureCount} failed.`);
      
      return { 
        success: true, 
        dispatchedCount: response.successCount 
      };
    } catch (error) {
      console.error('[PUSH ERROR] Failed to dispatch Firebase notifications:', error);
      return { success: false, dispatchedCount: 0 };
    }
  }

  /**
   * Utility method to warn guardians when children breach safe geofences.
   */
  public static async sendGeofenceBreachAlert(
    guardianTokens: string[],
    childName: string,
    zoneName: string
  ): Promise<boolean> {
    const { success } = await this.sendPush(
      guardianTokens,
      `🚨 GEOFENCE ALERT: Child safety breach!`,
      `${childName} has left the configured ${zoneName} safety area. Please check coordinates immediately.`,
      { type: 'GEOFENCE_BREACH', childName, zoneName }
    );
    return success;
  }
}
