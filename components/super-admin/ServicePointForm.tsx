/**
 * ServicePointForm Component
 * 
 * Formulaire pour créer/éditer un service point
 */

'use client';

import { useState, useEffect } from 'react';

interface ServicePoint {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  branchId: string | null;
  geofenceRadiusMeters: number;
  active: boolean;
}

interface Branch {
  id: string;
  name: string;
}

interface ServicePointFormProps {
  servicePoint?: ServicePoint;
  onClose: () => void;
  onSuccess: () => void;
}

export function ServicePointForm({ servicePoint, onClose, onSuccess }: ServicePointFormProps) {
  const [name, setName] = useState(servicePoint?.name || '');
  const [address, setAddress] = useState(servicePoint?.address || '');
  const [lat, setLat] = useState(servicePoint?.lat?.toString() || '');
  const [lng, setLng] = useState(servicePoint?.lng?.toString() || '');
  const [branchId, setBranchId] = useState(servicePoint?.branchId || '');
  const [geofenceRadius, setGeofenceRadius] = useState(servicePoint?.geofenceRadiusMeters?.toString() || '250');
  const [active, setActive] = useState(servicePoint?.active ?? true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch branches
  useEffect(() => {
    fetch('/api/super-admin/branches')
      .then(res => res.json())
      .then(data => setBranches(data.branches || []))
      .catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const url = servicePoint
        ? `/api/super-admin/service-points/${servicePoint.id}`
        : '/api/super-admin/service-points';
      
      const method = servicePoint ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          address,
          lat: parseFloat(lat),
          lng: parseFloat(lng),
          branchId: branchId || null,
          geofenceRadiusMeters: parseInt(geofenceRadius, 10),
          active,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save');
      }

      alert(servicePoint ? '✅ Point mis à jour' : '✅ Point créé');
      onSuccess();
    } catch (error) {
      console.error('Error saving:', error);
      alert('❌ Erreur lors de l\'enregistrement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {servicePoint ? 'Éditer Point de Service' : 'Nouveau Point de Service'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-4 space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nom *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: MAD Rouyn"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Adresse *
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ex: 630 Boul Rideau, Rouyn-Noranda, QC"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* GPS Coordinates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Latitude *
                </label>
                <input
                  type="number"
                  step="0.000001"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="48.2426"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Longitude *
                </label>
                <input
                  type="number"
                  step="0.000001"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="-79.0219"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Help Text for GPS */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-800">
                💡 <strong>Astuce</strong>: Allez sur Google Maps, clic droit sur l'emplacement exact → "Latitude, Longitude" apparaît en haut. Copiez-collez les valeurs.
              </p>
            </div>

            {/* Branch */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Succursale (optionnel)
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">-- Aucune --</option>
                {branches.map(branch => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Geofence Radius */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Rayon Geofence (mètres) *
              </label>
              <input
                type="number"
                value={geofenceRadius}
                onChange={(e) => setGeofenceRadius(e.target.value)}
                min="50"
                max="1000"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                Distance de détection automatique (défaut: 250m)
              </p>
            </div>

            {/* Active */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="active"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="active" className="text-sm font-medium text-slate-700">
                Point actif (utilisable pour les interventions)
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Enregistrement...' : servicePoint ? 'Mettre à jour' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
