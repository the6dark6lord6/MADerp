import { describe, it, expect } from '@jest/globals';
import {
  consolidateGPS,
  selectBestSource,
  validateGPSReading,
  isGPSStale,
  type GPSReading,
} from '../gps-consolidation';

describe('GPS Consolidation Service', () => {
  const mockReading1: GPSReading = {
    lat: 48.071634,
    lng: -77.382723,
    accuracyMeters: 10,
    source: 'vehicle',
    timestamp: new Date(),
  };

  const mockReading2: GPSReading = {
    lat: 48.071700,
    lng: -77.382800,
    accuracyMeters: 15,
    source: 'starlink',
    timestamp: new Date(),
  };

  describe('consolidateGPS', () => {
    it('should return single reading as-is', () => {
      const result = consolidateGPS([mockReading1]);
      
      expect(result.lat).toBe(mockReading1.lat);
      expect(result.lng).toBe(mockReading1.lng);
      expect(result.conflict).toBe(false);
      expect(result.sourcesUsed).toEqual(['vehicle']);
    });

    it('should calculate centroid for multiple readings', () => {
      const result = consolidateGPS([mockReading1, mockReading2]);
      
      expect(result.source).toBe('consolidated');
      expect(result.sourcesUsed).toContain('vehicle');
      expect(result.sourcesUsed).toContain('starlink');
      expect(result.lat).toBeGreaterThan(Math.min(mockReading1.lat, mockReading2.lat));
      expect(result.lat).toBeLessThan(Math.max(mockReading1.lat, mockReading2.lat));
    });

    it('should detect conflicts when readings are far apart', () => {
      const farReading: GPSReading = {
        lat: 48.100000, // ~3km away
        lng: -77.400000,
        accuracyMeters: 10,
        source: 'phone',
        timestamp: new Date(),
      };

      const result = consolidateGPS([mockReading1, farReading]);
      
      expect(result.conflict).toBe(true);
      expect(result.conflictDetails).toBeDefined();
      expect(result.conflictDetails!.maxDistanceMeters).toBeGreaterThan(100);
    });
  });

  describe('selectBestSource', () => {
    it('should prioritize vehicle GPS', () => {
      const readings = [mockReading2, mockReading1]; // starlink first, vehicle second
      const best = selectBestSource(readings);
      
      expect(best.source).toBe('vehicle');
    });

    it('should fallback to starlink if no vehicle GPS', () => {
      const readings = [mockReading2]; // only starlink
      const best = selectBestSource(readings);
      
      expect(best.source).toBe('starlink');
    });
  });

  describe('validateGPSReading', () => {
    it('should accept valid reading', () => {
      expect(validateGPSReading(mockReading1)).toBe(true);
    });

    it('should reject invalid latitude', () => {
      const invalid = { ...mockReading1, lat: 100 };
      expect(validateGPSReading(invalid)).toBe(false);
    });

    it('should reject invalid longitude', () => {
      const invalid = { ...mockReading1, lng: 200 };
      expect(validateGPSReading(invalid)).toBe(false);
    });

    it('should reject negative accuracy', () => {
      const invalid = { ...mockReading1, accuracyMeters: -5 };
      expect(validateGPSReading(invalid)).toBe(false);
    });
  });

  describe('isGPSStale', () => {
    it('should detect fresh reading', () => {
      const fresh = { ...mockReading1, timestamp: new Date() };
      expect(isGPSStale(fresh, 60)).toBe(false);
    });

    it('should detect stale reading', () => {
      const old = new Date();
      old.setMinutes(old.getMinutes() - 5); // 5 minutes ago
      const stale = { ...mockReading1, timestamp: old };
      
      expect(isGPSStale(stale, 60)).toBe(true);
    });
  });
});
