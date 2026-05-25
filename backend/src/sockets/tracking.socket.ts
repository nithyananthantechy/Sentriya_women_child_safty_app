import { Server, Socket } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import { PushNotificationService } from '../services/push.service';

const prisma = new PrismaClient();

export function setupTrackingSockets(io: Server) {
  // Namespace for GPS telemetry
  const trackingNamespace = io.of('/sockets/tracking');

  trackingNamespace.on('connection', (socket: Socket) => {
    console.log(`[SOCKET CONNECTED] Socket ID: ${socket.id}`);

    // Join room channel (e.g. for police officers or parents following a specific alert)
    socket.on('join_session', (data: { alertId: string; role: string }) => {
      const { alertId, role } = data;
      socket.join(alertId);
      console.log(`[SOCKET JOIN] Socket ${socket.id} (Role: ${role}) joined alert room: ${alertId}`);
    });

    // Real-time position coordinate telemetry package
    socket.on('location_update', async (data: {
      alertId: string;
      latitude: number;
      longitude: number;
      speed?: number;
    }) => {
      const { alertId, latitude, longitude, speed } = data;
      
      console.log(`[SOCKET TRACKING] Alert: ${alertId} | Lat: ${latitude} | Lng: ${longitude} | Speed: ${speed || 0} m/s`);

      try {
        // 1. Broadcast telemetry coordinate update to all listening clients in alert room
        trackingNamespace.to(alertId).emit('live_track', {
          alertId,
          latitude,
          longitude,
          speed,
          updatedAt: new Date().toISOString()
        });

        // 2. Append coordinates to Database History log
        await prisma.locationHistory.create({
          data: {
            alertId,
            latitude,
            longitude,
            speed: speed || null,
          }
        });

        // 3. Update the active GPS cache on the Alert itself
        const alert = await prisma.sosAlert.update({
          where: { id: alertId },
          data: {
            currentLatitude: latitude,
            currentLongitude: longitude,
          },
          include: { victim: { include: { children: true } } }
        });

        // 4. Geofencing check: If victim is a child, check geofence breach bounds
        const childSafetyProfiles = await prisma.childSafety.findMany({
          where: { parentId: alert.victimId }
        });

        for (const child of childSafetyProfiles) {
          if (child.geofenceLat && child.geofenceLng && child.geofenceRadius) {
            const distance = calculateDistanceInMeters(
              latitude,
              longitude,
              child.geofenceLat,
              child.geofenceLng
            );

            if (distance > child.geofenceRadius) {
              console.warn(`[GEOFENCE BREACH] Child ${child.name} has crossed safety geofence radius.`);
              
              // Notify Parent (Victim in this context is the parent/user setting geofence)
              await PushNotificationService.sendGeofenceBreachAlert(
                ['mock-parent-device-token'],
                child.name,
                'Configured Safety Boundary'
              );
            }
          }
        }
      } catch (error) {
        console.error('[SOCKET ERROR] Failed processing geolocation telemetry packet:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[SOCKET DISCONNECTED] Socket ID: ${socket.id}`);
    });
  });
}

/**
 * Calculates geographic distance in meters between two coordinates using the Haversine formula.
 */
function calculateDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}
