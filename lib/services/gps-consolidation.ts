/**
 * GPS Consolidation Service
 * 
 * Gère la consolidation de 4 sources GPS avec voting logic:
 * 1. Vehicle GPS (priorité 1)
 * 2. Starlink (priorité 2)
 * 3. Electronic Logbook (priorité 3)
 * 4. Tech Phone (priorité 4)
 */

export type GPSSource = 'vehicle' | 'starlink' | 'logbook' | 'phone' | 'consolidated';

export interface GPSReading {
  lat: number;
  lng: number;
  accuracyMeters: number;
  source: GPSSource;
  timestamp: Date;
  speedKmh?: number;
  headingDegrees?: number;
}

export interface ConsolidatedGPS {
  lat: number;
  lng: number;
  accuracyMeters: number;
  source: 'consolidated';
  timestamp: Date;
  sourcesUsed: GPSSource[];
  conflict: boolean;
  conflictDetails?: {
    maxDistanceMeters: number;
    readings: GPSReading[];
  };
}

// Haversine distance calculation (en mètres)
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Rayon de la Terre en mètres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lng2 - lng1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

// Calcule le centroid de plusieurs positions GPS
function calculateCentroid(readings: GPSReading[]): { lat: number; lng: number } {
  if (readings.length === 0) {
    throw new Error('Cannot calculate centroid of empty readings');
  }

  if (readings.length === 1) {
    return { lat: readings[0].lat, lng: readings[0].lng };
  }

  // Weighted average based on accuracy (meilleure accuracy = plus de poids)
  const totalWeight = readings.reduce((sum, r) => sum + (1 / r.accuracyMeters), 0);
  
  const weightedLat = readings.reduce((sum, r) => 
    sum + (r.lat * (1 / r.accuracyMeters)), 0
  ) / totalWeight;
  
  const weightedLng = readings.reduce((sum, r) => 
    sum + (r.lng * (1 / r.accuracyMeters)), 0
  ) / totalWeight;

  return { lat: weightedLat, lng: weightedLng };
}

/**
 * Consolide plusieurs lectures GPS en une seule position
 * 
 * Logique:
 * - Si une seule source disponible: utilise directement
 * - Si sources multiples: calcule centroid pondéré par accuracy
 * - Détecte conflits si distance entre sources > 100m
 * - En cas de conflit: utilise source prioritaire, flag pour révision
 */
export function consolidateGPS(readings: GPSReading[]): ConsolidatedGPS {
  if (readings.length === 0) {
    throw new Error('No GPS readings provided');
  }

  // Source unique = pas de consolidation nécessaire
  if (readings.length === 1) {
    return {
      lat: readings[0].lat,
      lng: readings[0].lng,
      accuracyMeters: readings[0].accuracyMeters,
      source: 'consolidated',
      timestamp: readings[0].timestamp,
      sourcesUsed: [readings[0].source],
      conflict: false,
    };
  }

  // Calcule centroid
  const centroid = calculateCentroid(readings);

  // Détecte conflits: vérifie distance max entre toutes les paires
  let maxDistance = 0;
  let hasConflict = false;

  for (let i = 0; i < readings.length; i++) {
    for (let j = i + 1; j < readings.length; j++) {
      const distance = calculateDistance(
        readings[i].lat, readings[i].lng,
        readings[j].lat, readings[j].lng
      );
      
      if (distance > maxDistance) {
        maxDistance = distance;
      }

      // Conflit si distance > 100m entre 2 sources
      if (distance > 100) {
        hasConflict = true;
      }
    }
  }

  // Accuracy moyenne pondérée
  const avgAccuracy = readings.reduce((sum, r) => sum + r.accuracyMeters, 0) / readings.length;

  const result: ConsolidatedGPS = {
    lat: centroid.lat,
    lng: centroid.lng,
    accuracyMeters: avgAccuracy,
    source: 'consolidated',
    timestamp: new Date(),
    sourcesUsed: readings.map(r => r.source),
    conflict: hasConflict,
  };

  if (hasConflict) {
    result.conflictDetails = {
      maxDistanceMeters: Math.round(maxDistance),
      readings: readings,
    };
  }

  return result;
}

/**
 * Sélectionne la meilleure source GPS selon priorité
 * 
 * Priorités:
 * 1. Vehicle GPS (plus fiable pour véhicules lourds)
 * 2. Starlink (excellent en zones éloignées)
 * 3. Electronic Logbook (intégré au véhicule)
 * 4. Phone (fallback)
 */
export function selectBestSource(readings: GPSReading[]): GPSReading {
  const priorities: GPSSource[] = ['vehicle', 'starlink', 'logbook', 'phone'];

  for (const priority of priorities) {
    const reading = readings.find(r => r.source === priority);
    if (reading) {
      return reading;
    }
  }

  // Fallback: première lecture disponible
  return readings[0];
}

/**
 * Valide si une lecture GPS est raisonnable
 */
const MAX_ACCURACY_METERS = 100_000; // 100 km fallback for coarse desktop/IP fixes

export function validateGPSReading(reading: GPSReading): boolean {
  // Vérifications de base
  if (reading.lat < -90 || reading.lat > 90) return false;
  if (reading.lng < -180 || reading.lng > 180) return false;
  if (reading.accuracyMeters < 0 || reading.accuracyMeters > MAX_ACCURACY_METERS) return false;
  
  // Vérifications optionnelles
  if (reading.speedKmh !== undefined) {
    if (reading.speedKmh < 0 || reading.speedKmh > 200) return false; // Max 200 km/h
  }
  
  if (reading.headingDegrees !== undefined) {
    if (reading.headingDegrees < 0 || reading.headingDegrees >= 360) return false;
  }

  return true;
}

/**
 * Détermine si des lectures GPS sont "stalées" (trop vieilles)
 */
export function isGPSStale(reading: GPSReading, maxAgeSeconds: number = 60): boolean {
  const ageSeconds = (Date.now() - reading.timestamp.getTime()) / 1000;
  return ageSeconds > maxAgeSeconds;
}
