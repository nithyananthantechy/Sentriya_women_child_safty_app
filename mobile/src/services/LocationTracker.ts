import * as Location from 'expo-location';
import { OfflineStore } from './OfflineStore';

export class LocationTracker {
  private static isTracking = false;
  private static watcher: Location.LocationSubscription | null = null;

  /**
   * Request system-level location permissions (foreground and background).
   */
  public static async requestPermissions(): Promise<boolean> {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
      console.warn('[GPS] Foreground tracking permission denied.');
      return false;
    }

    const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
    if (backgroundStatus !== 'granted') {
      console.warn('[GPS] Background tracking permission denied. App will only track when active.');
    }

    return true;
  }

  /**
   * Starts tracking active GPS coordinates.
   * If online, coordinates are streamed immediately. If offline, cached in SQLite DB.
   */
  public static async startActiveTracking(
    alertId: string,
    onLocationReceived: (lat: number, lng: number, speed: number) => void
  ) {
    if (this.isTracking) return;

    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return;

    this.isTracking = true;

    // Enforce high accuracy location tracking
    this.watcher = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 2000, // update every 2 seconds
        distanceInterval: 3, // update every 3 meters
      },
      async (location) => {
        const { latitude, longitude, speed } = location.coords;
        const currentSpeed = speed || 0;

        console.log(`[GPS LOCATION] Active tracking update: Lat ${latitude}, Lng ${longitude}`);
        
        // Callback for instant Socket UI transmission
        onLocationReceived(latitude, longitude, currentSpeed);

        // Cache coordinates offline in case connection is drop-sensitive
        await OfflineStore.cacheLocationUpdate(alertId, latitude, longitude, currentSpeed);
      }
    );
  }

  /**
   * Stops the active coordinate tracking watcher.
   */
  public static stopActiveTracking() {
    if (this.watcher) {
      this.watcher.remove();
      this.watcher = null;
    }
    this.isTracking = false;
    console.log('[GPS] GPS tracker subscription finalized.');
  }
}
