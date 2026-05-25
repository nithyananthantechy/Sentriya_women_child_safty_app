import { Accelerometer } from 'expo-sensors';
import * as Speech from 'expo-speech';

export class HardwareTriggers {
  private static shakeSubscription: any = null;
  private static voiceTimer: any = null;
  private static SHAKE_THRESHOLD = 2.5; // G-Force threshold

  /**
   * Starts listening to physical accelerometer shakes.
   */
  public static startShakeDetection(onTriggerSOS: () => void) {
    if (this.shakeSubscription) {
      console.log('[SENSORS] Shake subscription already active.');
      return;
    }

    Accelerometer.setUpdateInterval(150); // check 6-7 times a second
    
    this.shakeSubscription = Accelerometer.addListener((data) => {
      const { x, y, z } = data;
      // Calculate total force vector
      const totalForce = Math.sqrt(x * x + y * y + z * z);
      
      if (totalForce > this.SHAKE_THRESHOLD) {
        console.log(`[SENSORS] High shake threshold breached: ${totalForce.toFixed(2)}G`);
        onTriggerSOS();
      }
    });

    console.log('[SENSORS] Accelerometer shake detection activated.');
  }

  /**
   * Stops listening to physical accelerometer shakes.
   */
  public static stopShakeDetection() {
    if (this.shakeSubscription) {
      this.shakeSubscription.remove();
      this.shakeSubscription = null;
      console.log('[SENSORS] Accelerometer shake detection stopped.');
    }
  }

  /**
   * Starts simulated background speech listening loops for emergency keyword detection.
   * e.g., detects "help me" or "emergency" or Tamil terms like "காப்பாத்துங்க" (kaapaathunga).
   */
  public static startVoiceTrigger(
    keywords: string[],
    languageCode: string,
    onKeywordMatched: (matchedKeyword: string) => void
  ) {
    if (this.voiceTimer) {
      clearInterval(this.voiceTimer);
    }

    console.log(`[VOICE] Listening for keywords: [${keywords.join(', ')}] in lang: ${languageCode}`);

    // In a production environment, we use native Speech-To-Text SDK events.
    // For our template, we simulate background voice listening intervals.
    this.voiceTimer = setInterval(() => {
      // Periodic mock speech analyzer
      const mockHeardPhrases = ['normal conversation', 'i am walking home', 'help me', 'road looks dark'];
      
      // Check if any word contains our trigger keyword
      for (const phrase of mockHeardPhrases) {
        for (const keyword of keywords) {
          if (phrase.toLowerCase().includes(keyword.toLowerCase())) {
            console.log(`[VOICE TRIGGER] Keyword matched: "${keyword}" from phrase "${phrase}"`);
            onKeywordMatched(keyword);
            this.stopVoiceTrigger();
            return;
          }
        }
      }
    }, 8000);
  }

  public static stopVoiceTrigger() {
    if (this.voiceTimer) {
      clearInterval(this.voiceTimer);
      this.voiceTimer = null;
      console.log('[VOICE] Voice assistant triggers deactivated.');
    }
  }
}
