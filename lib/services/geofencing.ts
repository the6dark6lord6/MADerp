/**
 * Geofencing Service
 * 
 * Gère la détection d'entrée/sortie de zones géographiques (geofences).
 * 3 types de geofences:
 * 1. Service Point (points fixes MAD Services)
 * 2. Tech Dynamic (position du tech lors de l'assignation)
 * 3. Intervention Site (localisation du client)
 */

export interface GeofenceConfig {
  id: string;
  type: 'service_point' | 'tech_dynamic' | 'intervention_site';
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  referenceId: string; // service_point_id, tech_id, ou incident_id
}

export interface GeofenceEvent {
  geofenceId: string;
  eventType: 'enter' | 'exit';
  timestamp: Date;
  lat: number;
  lng: number;
  distanceFromCenter: number;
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

/**
 * Vérifie si une position est à l'intérieur d'un geofence
 */
export function isInsideGeofence(
  lat: number,
  lng: number,
  geofence: GeofenceConfig
): boolean {
  const distance = calculateDistance(lat, lng, geofence.centerLat, geofence.centerLng);
  return distance <= geofence.radiusMeters;
}

/**
 * Calcule la distance depuis le centre d'un geofence
 */
export function distanceFromGeofence(
  lat: number,
  lng: number,
  geofence: GeofenceConfig
): number {
  return calculateDistance(lat, lng, geofence.centerLat, geofence.centerLng);
}

/**
 * Détecte les transitions geofence (enter/exit)
 * 
 * @param previousLat Position précédente latitude
 * @param previousLng Position précédente longitude
 * @param currentLat Position actuelle latitude
 * @param currentLng Position actuelle longitude
 * @param geofence Configuration du geofence
 * @returns Event si transition détectée, null sinon
 */
export function detectGeofenceTransition(
  previousLat: number,
  previousLng: number,
  currentLat: number,
  currentLng: number,
  geofence: GeofenceConfig
): GeofenceEvent | null {
  const wasInside = isInsideGeofence(previousLat, previousLng, geofence);
  const isInside = isInsideGeofence(currentLat, currentLng, geofence);

  // Pas de transition
  if (wasInside === isInside) {
    return null;
  }

  const eventType = isInside ? 'enter' : 'exit';
  const distance = distanceFromGeofence(currentLat, currentLng, geofence);

  return {
    geofenceId: geofence.id,
    eventType,
    timestamp: new Date(),
    lat: currentLat,
    lng: currentLng,
    distanceFromCenter: Math.round(distance),
  };
}

/**
 * Vérifie toutes les geofences actives pour détecter transitions
 */
export function checkAllGeofences(
  previousLat: number,
  previousLng: number,
  currentLat: number,
  currentLng: number,
  geofences: GeofenceConfig[]
): GeofenceEvent[] {
  const events: GeofenceEvent[] = [];

  for (const geofence of geofences) {
    const event = detectGeofenceTransition(
      previousLat,
      previousLng,
      currentLat,
      currentLng,
      geofence
    );

    if (event) {
      events.push(event);
    }
  }

  return events;
}

/**
 * Trouve le geofence le plus proche d'une position
 */
export function findNearestGeofence(
  lat: number,
  lng: number,
  geofences: GeofenceConfig[]
): { geofence: GeofenceConfig; distance: number } | null {
  if (geofences.length === 0) {
    return null;
  }

  let nearest = geofences[0];
  let minDistance = distanceFromGeofence(lat, lng, nearest);

  for (let i = 1; i < geofences.length; i++) {
    const distance = distanceFromGeofence(lat, lng, geofences[i]);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = geofences[i];
    }
  }

  return { geofence: nearest, distance: Math.round(minDistance) };
}

/**
 * Crée un geofence pour un point de service
 */
export function createServicePointGeofence(
  servicePointId: string,
  lat: number,
  lng: number,
  radiusMeters: number = 250
): GeofenceConfig {
  return {
    id: `sp_${servicePointId}`,
    type: 'service_point',
    centerLat: lat,
    centerLng: lng,
    radiusMeters,
    referenceId: servicePointId,
  };
}

/**
 * Crée un geofence dynamique pour la position actuelle du tech
 */
export function createTechDynamicGeofence(
  techId: string,
  lat: number,
  lng: number,
  radiusMeters: number = 250
): GeofenceConfig {
  return {
    id: `tech_${techId}_${Date.now()}`,
    type: 'tech_dynamic',
    centerLat: lat,
    centerLng: lng,
    radiusMeters,
    referenceId: techId,
  };
}

/**
 * Crée un geofence pour le site d'intervention
 */
export function createInterventionSiteGeofence(
  incidentId: string,
  lat: number,
  lng: number,
  radiusMeters: number = 250
): GeofenceConfig {
  return {
    id: `incident_${incidentId}`,
    type: 'intervention_site',
    centerLat: lat,
    centerLng: lng,
    radiusMeters,
    referenceId: incidentId,
  };
}

/**
 * Détermine le point de départ facturable (tech ou service point le plus proche)
 */
export function determineBillableStartPoint(
  techLat: number,
  techLng: number,
  servicePoints: GeofenceConfig[]
): { lat: number; lng: number; source: 'tech' | 'service_point'; servicePointId?: string } {
  const nearest = findNearestGeofence(techLat, techLng, servicePoints);

  if (!nearest) {
    // Pas de service point, utilise position tech
    return { lat: techLat, lng: techLng, source: 'tech' };
  }

  // Tech est-il plus proche que le service point le plus proche?
  const nearestServicePoint = nearest.geofence;
  const distanceToServicePoint = nearest.distance;

  // Si le tech est à l'intérieur d'un service point OU très proche (< 1km)
  if (distanceToServicePoint < 1000) {
    return {
      lat: nearestServicePoint.centerLat,
      lng: nearestServicePoint.centerLng,
      source: 'service_point',
      servicePointId: nearestServicePoint.referenceId,
    };
  }

  // Sinon, utilise position tech
  return { lat: techLat, lng: techLng, source: 'tech' };
}
