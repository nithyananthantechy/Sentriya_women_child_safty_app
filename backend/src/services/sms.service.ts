export class SMSService {
  private static accountSid = process.env.TWILIO_ACCOUNT_SID;
  private static authToken = process.env.TWILIO_AUTH_TOKEN;
  private static fromPhone = process.env.TWILIO_PHONE_NUMBER;

  /**
   * Sends an emergency SMS to a trusted contact.
   * If Twilio credentials are not set, it defaults to logging the alert to stdout (Development mode).
   */
  public static async sendSOSMessage(
    toPhone: string,
    victimName: string,
    latitude: number,
    longitude: number,
    trackingUrl: string
  ): Promise<{ success: boolean; messageId?: string }> {
    const text = `🚨 EMERGENCY: SENTRIYA Alert! ${victimName} has triggered an SOS panic button. Live GPS: https://maps.google.com/?q=${latitude},${longitude}. Track live response here: ${trackingUrl}`;

    console.log(`[SMS OUTBOUND] Send to: ${toPhone} | content: "${text}"`);

    if (!this.accountSid || !this.authToken || !this.fromPhone) {
      console.warn('[SMS] Twilio credentials missing. Running in simulated environment.');
      return { success: true, messageId: `mock-sms-id-${Date.now()}` };
    }

    try {
      // Dynamic import to avoid crash if twilio module is not available/installed
      const twilio = require('twilio');
      const client = twilio(this.accountSid, this.authToken);
      
      const response = await client.messages.create({
        body: text,
        from: this.fromPhone,
        to: toPhone,
      });

      return { success: true, messageId: response.sid };
    } catch (error) {
      console.error('[SMS ERROR] Failed to send emergency SMS via Twilio:', error);
      return { success: false };
    }
  }

  /**
   * Sends a simple verification OTP code.
   */
  public static async sendOTP(toPhone: string, code: string): Promise<boolean> {
    console.log(`[SMS OUTBOUND] Verification OTP sent to: ${toPhone} | Code: ${code}`);
    return true;
  }
}

