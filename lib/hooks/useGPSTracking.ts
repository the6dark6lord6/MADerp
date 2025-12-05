/**
 * useGPSTracking Hook
 * 
 * Track position GPS automatiquement et envoie au serveur
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { GPSSource } from '@/lib/services/gps-consolidation';

interface GPSPosition {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: Date;
  speed?: number;
  heading?: number;
}

interface GPSTrackingOptions {
  incidentId: string;
  techId: string;
  enabled: boolean;
  interval?: number; // milliseconds, default 30000 (30s)
  highAccuracy?: boolean;
  source?: GPSSource;
  targetPosition?: { lat: number; lng: number } | null;
  driftThresholdMeters?: number;
}

export function useGPSTracking({
  incidentId,
  techId,
  enabled,
  interval = 30000,
  highAccuracy = true,
  source = 'phone',
  targetPosition = null,
  driftThresholdMeters = 200,
}: GPSTrackingOptions) {
  const [position, setPosition] = useState<GPSPosition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);
  const [distanceToTarget, setDistanceToTarget] = useState<number | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [lastHeartbeatAt, setLastHeartbeatAt] = useState<Date | null>(null);
  const [driftAlert, setDriftAlert] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastDistanceRef = useRef<number | null>(null);

  const calculateDistance = useCallback(
    (techLat: number, techLng: number, targetLat: number, targetLng: number) => {
      const R = 6371000; // meters
      const phi1 = (techLat * Math.PI) / 180;
      const phi2 = (targetLat * Math.PI) / 180;
      const deltaPhi = ((targetLat - techLat) * Math.PI) / 180;
      const deltaLambda = ((targetLng - techLng) * Math.PI) / 180;
      const a =
        Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
        Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    },
    [],
  );

  // Get current position
  const getCurrentPosition = useCallback((): Promise<GPSPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const gpsPosition: GPSPosition = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: new Date(pos.timestamp),
            speed: pos.coords.speed || undefined,
            heading: pos.coords.heading || undefined,
          };
          resolve(gpsPosition);
        },
        (err) => {
          reject(new Error(`GPS error: ${err.message}`));
        },
        {
          enableHighAccuracy: highAccuracy,
          timeout: 10000,
          maximumAge: 5000,
        }
      );
    });
  }, [highAccuracy]);

  // Send position to server
  const sendPosition = useCallback(async (gpsPosition: GPSPosition) => {
    try {
      const response = await fetch('/api/gps/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentId,
          techId,
          readings: [{
            lat: gpsPosition.lat,
            lng: gpsPosition.lng,
            accuracyMeters: gpsPosition.accuracy,
            source,
            timestamp: gpsPosition.timestamp.toISOString(),
            speedKmh: gpsPosition.speed ? gpsPosition.speed * 3.6 : undefined, // m/s to km/h
            headingDegrees: gpsPosition.heading,
          }],
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send GPS: ${response.status}`);
      }

      const result = await response.json();
      
      // Return geofence events if detected
      return result.geofenceEvents || [];
    } catch (err: any) {
      console.error('Failed to send GPS position:', err);
      // Don't throw, just log - GPS failures shouldn't break the app
      return [];
    }
  }, [incidentId, techId, source]);

  // Track and send position
  const trackAndSend = useCallback(async () => {
    try {
      const gpsPosition = await getCurrentPosition();
      setPosition(gpsPosition);
      setError(null);
      setLastHeartbeatAt(new Date());

      if (targetPosition) {
        const nextDistance = calculateDistance(
          gpsPosition.lat,
          gpsPosition.lng,
          targetPosition.lat,
          targetPosition.lng,
        );
        setDistanceToTarget(nextDistance);
        const prev = lastDistanceRef.current;
        lastDistanceRef.current = nextDistance;
        const delta = prev === null ? 0 : nextDistance - prev;
        const drifted = prev !== null && delta > driftThresholdMeters;
        setDriftAlert(drifted);
        if (drifted) {
          console.warn(`GPS drift detected: +${Math.round(delta)}m`);
        }
        const speedMetersPerMinute =
          typeof gpsPosition.speed === 'number' && gpsPosition.speed > 0
            ? gpsPosition.speed * 60
            : null;
        if (speedMetersPerMinute && speedMetersPerMinute > 0) {
          setEtaMinutes(Math.round((nextDistance / speedMetersPerMinute) * 10) / 10);
        } else {
          setEtaMinutes(null);
        }
      } else {
        setDistanceToTarget(null);
        setEtaMinutes(null);
        setDriftAlert(false);
      }
      // Send to server
      const geofenceEvents = await sendPosition(gpsPosition);
      
      // Return events for caller to handle
      return { position: gpsPosition, geofenceEvents };
    } catch (err: any) {
      setError(err.message);
      return { position: null, geofenceEvents: [] };
    }
  }, [calculateDistance, driftThresholdMeters, getCurrentPosition, sendPosition, targetPosition]);

  // Start tracking
  const startTracking = useCallback(() => {
    if (tracking) return;

    setTracking(true);

    // Immediate first read
    trackAndSend();

    // Then periodic reads
    intervalRef.current = setInterval(() => {
      trackAndSend();
    }, interval);
  }, [tracking, trackAndSend, interval]);

  // Stop tracking
  const stopTracking = useCallback(() => {
    setTracking(false);

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Auto-start/stop based on enabled prop
  useEffect(() => {
    if (!enabled) {
      // Stop tracking if disabled
      setTracking(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Start tracking if enabled and not already tracking
    if (intervalRef.current) {
      // Already tracking
      return;
    }

    setTracking(true);
    
    // Immediate first read
    trackAndSend();

    // Then periodic reads
    intervalRef.current = setInterval(() => {
      trackAndSend();
    }, interval);

    // Cleanup on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, interval]);

  return {
    // Current state
    position,
    error,
    tracking,
    distanceToTarget,
    etaMinutes,
    lastHeartbeatAt,
    driftAlert,

    // Actions
    startTracking,
    stopTracking,
    trackAndSend, // Manual trigger
  };
}
