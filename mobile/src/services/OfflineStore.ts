import * as SecureStore from 'expo-secure-store';

export interface CachedLocation {
  alertId: string;
  latitude: number;
  longitude: number;
  speed: number;
  timestamp: string;
}

export class OfflineStore {
  private static readonly PIN_KEY = 'NSK_SECURITY_PIN';
  private static readonly CACHE_LIMIT = 500;
  private static locationQueue: CachedLocation[] = [];

  /**
   * Securely saves user's SOS cancellation PIN code on device hardware.
   */
  public static async saveSecurePIN(pin: string): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(this.PIN_KEY, pin, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      return true;
    } catch (e) {
      console.error('[SECURE STORE] Failed to write security PIN:', e);
      return false;
    }
  }

  /**
   * Retrieves secure PIN from hardware keychain.
   */
  public static async getSecurePIN(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(this.PIN_KEY);
    } catch (e) {
      console.error('[SECURE STORE] Failed to read security PIN:', e);
      return null;
    }
  }

  /**
   * Caches location coordinates in local database/memory during offline SOS status.
   */
  public static async cacheLocationUpdate(
    alertId: string,
    latitude: number,
    longitude: number,
    speed: number
  ) {
    const logItem: CachedLocation = {
      alertId,
      latitude,
      longitude,
      speed,
      timestamp: new Date().toISOString(),
    };

    this.locationQueue.push(logItem);

    // Prevent memory leaks by setting a hard limit on offline cache logs
    if (this.locationQueue.length > this.CACHE_LIMIT) {
      this.locationQueue.shift();
    }

    console.log(`[OFFLINE STORE] Cached telemetry packet (${this.locationQueue.length} total queued)`);
  }

  /**
   * Returns all pending telemetry reports.
   */
  public static getQueuedLocations(): CachedLocation[] {
    return [...this.locationQueue];
  }

  /**
   * Cleans successfully synced coordinates from queue.
   */
  public static clearSyncHistory(count: number) {
    this.locationQueue.splice(0, count);
    console.log(`[OFFLINE STORE] Synchronized and cleared ${count} coordinate rows.`);
  }
}
