/**
 * useGeofenceDetection Hook
 *
 * Détecte si le tech est dans la zone d'intervention
 * et signale les dérives (s'éloigne du point cible).
 */

import { useState, useEffect, useRef } from 'react';

interface GeofenceDetectionOptions {
  techPosition: { lat: number; lng: number } | null;
  targetPosition: { lat: number; lng: number } | null;
  radiusMeters?: number;
  driftThresholdMeters?: number;
  onDrift?: (distanceMeters: number) => void;
}

// Haversine distance calculation (en mètres)
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Rayon de la Terre en mètres
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function useGeofenceDetection({
  techPosition,
  targetPosition,
  radiusMeters = 250,
  driftThresholdMeters = 150,
  onDrift,
}: GeofenceDetectionOptions) {
  const [isInZone, setIsInZone] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [distanceDelta, setDistanceDelta] = useState<number>(0);
  const [drifted, setDrifted] = useState(false);
  const lastDistanceRef = useRef<number | null>(null);
  const lastInZoneRef = useRef<boolean>(false);

  const techKey = techPosition ? `${techPosition.lat},${techPosition.lng}` : 'none';
  const targetKey = targetPosition ? `${targetPosition.lat},${targetPosition.lng}` : 'none';

  useEffect(() => {
    if (!techPosition || !targetPosition) {
      setIsInZone(false);
      setDistance(null);
      setDistanceDelta(0);
      setDrifted(false);
      lastDistanceRef.current = null;
      return;
    }

    const dist = calculateDistance(
      techPosition.lat,
      techPosition.lng,
      targetPosition.lat,
      targetPosition.lng,
    );

    const prevDistance = lastDistanceRef.current;
    const delta = prevDistance === null ? 0 : dist - prevDistance;
    if (prevDistance === null || Math.abs(delta) > 0.01) {
      setDistance(dist);
      setDistanceDelta(delta);
      lastDistanceRef.current = dist;
    }

    const nextInZone = dist <= radiusMeters;
    if (lastInZoneRef.current !== nextInZone) {
      setIsInZone(nextInZone);
      lastInZoneRef.current = nextInZone;
    }

    const driftDetected = prevDistance !== null && delta > driftThresholdMeters;
    if (driftDetected) {
      setDrifted(true);
      onDrift?.(dist);
    } else if (!driftDetected && drifted) {
      setDrifted(false);
    }
  }, [techKey, targetKey, radiusMeters, driftThresholdMeters, drifted, onDrift]);

  return {
    isInZone,
    distance,
    distanceDelta,
    drifted,
    radiusMeters,
  };
}
