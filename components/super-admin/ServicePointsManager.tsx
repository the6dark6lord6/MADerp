/**
 * ServicePointsManager Component
 * 
 * Interface complète de gestion des service points:
 * - Liste avec filtres
 * - Créer nouveau point
 * - Éditer point existant
 * - Activer/Désactiver
 * - Supprimer
 */

'use client';

import { useState, useEffect } from 'react';
import { ServicePointForm } from './ServicePointForm';

interface ServicePoint {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  branchId: string | null;
  branchName?: string;
  geofenceRadiusMeters: number;
  active: boolean;
  createdAt: Date | null;
}

export function ServicePointsManager() {
  const [servicePoints, setServicePoints] = useState<ServicePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPoint, setEditingPoint] = useState<ServicePoint | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Fetch service points
  const fetchServicePoints = async () => {
    try {
      const response = await fetch('/api/super-admin/service-points');
      if (!response.ok) throw new Error('Failed to fetch');
      const data = await response.json();
      setServicePoints(data.servicePoints || []);
    } catch (error) {
      console.error('Error fetching service points:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServicePoints();
  }, []);

  // Toggle active status
  const toggleActive = async (id: string, currentActive: boolean) => {
    try {
      const response = await fetch(`/api/super-admin/service-points/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !currentActive }),
      });
      
      if (!response.ok) throw new Error('Failed to update');
      
      fetchServicePoints();
    } catch (error) {
      console.error('Error toggling active:', error);
      alert('Erreur lors de la mise à jour');
    }
  };

  // Delete service point
  const deletePoint = async (id: string, name: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer "${name}"?\n\nCette action est irréversible.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/super-admin/service-points/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete');
      
      fetchServicePoints();
      alert(`✅ ${name} supprimé`);
    } catch (error) {
      console.error('Error deleting:', error);
      alert('Erreur lors de la suppression');
    }
  };

  // Filter points
  const filteredPoints = servicePoints.filter(point => {
    if (filter === 'active') return point.active;
    if (filter === 'inactive') return !point.active;
    return true;
  });

  // Stats
  const stats = {
    total: servicePoints.length,
    active: servicePoints.filter(p => p.active).length,
    inactive: servicePoints.filter(p => !p.active).length,
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <div className="text-sm text-slate-600">Total</div>
          <div className="text-3xl font-bold text-slate-900">{stats.total}</div>
          <div className="text-xs text-slate-500 mt-1">Points de service</div>
        </div>
        
        <div className="bg-white rounded-lg border border-green-200 p-4">
          <div className="text-sm text-green-600">Actifs</div>
          <div className="text-3xl font-bold text-green-700">{stats.active}</div>
          <div className="text-xs text-green-600 mt-1">En opération</div>
        </div>
        
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <div className="text-sm text-slate-600">Inactifs</div>
          <div className="text-3xl font-bold text-slate-700">{stats.inactive}</div>
          <div className="text-xs text-slate-500 mt-1">Désactivés</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            Tous ({stats.total})
          </button>
          <button
            onClick={() => setFilter('active')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'active'
                ? 'bg-green-600 text-white'
                : 'bg-white text-green-700 border border-green-300 hover:bg-green-50'
            }`}
          >
            Actifs ({stats.active})
          </button>
          <button
            onClick={() => setFilter('inactive')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'inactive'
                ? 'bg-slate-600 text-white'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            Inactifs ({stats.inactive})
          </button>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          + Nouveau Point
        </button>
      </div>

      {/* List */}
      <div className="bg-white rounded-lg border border-slate-200">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin text-4xl mb-3">⚙️</div>
            <p className="text-slate-600">Chargement...</p>
          </div>
        ) : filteredPoints.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-5xl mb-3">📍</div>
            <p className="text-slate-900 font-semibold mb-1">Aucun point de service</p>
            <p className="text-sm text-slate-600">
              {filter === 'all' 
                ? 'Créez votre premier point de service'
                : `Aucun point ${filter === 'active' ? 'actif' : 'inactif'}`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                    Nom
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                    Adresse
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                    GPS
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                    Geofence
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-600 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredPoints.map((point) => (
                  <tr key={point.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{point.name}</div>
                      {point.branchName && (
                        <div className="text-xs text-slate-500">{point.branchName}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-slate-700">{point.address}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-mono text-slate-600">
                        {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-slate-700">{point.geofenceRadiusMeters}m</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        point.active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {point.active ? '✓ Actif' : '○ Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingPoint(point)}
                          className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        >
                          Éditer
                        </button>
                        <button
                          onClick={() => toggleActive(point.id, point.active)}
                          className="px-3 py-1 text-sm text-slate-600 hover:bg-slate-50 rounded transition-colors"
                        >
                          {point.active ? 'Désactiver' : 'Activer'}
                        </button>
                        <button
                          onClick={() => deletePoint(point.id, point.name)}
                          className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <ServicePointForm
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchServicePoints();
          }}
        />
      )}

      {/* Edit Modal */}
      {editingPoint && (
        <ServicePointForm
          servicePoint={editingPoint}
          onClose={() => setEditingPoint(null)}
          onSuccess={() => {
            setEditingPoint(null);
            fetchServicePoints();
          }}
        />
      )}
    </div>
  );
}
