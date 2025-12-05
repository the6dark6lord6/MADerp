/**
 * MasterCleanup Component
 * 
 * Super admin only - Delete test data and manage database cleanup
 */

'use client';

import { useState, useEffect } from 'react';

interface Incident {
  id: string;
  clientCompany: string;
  status: string;
  createdAt: Date;
  isTestData: boolean;
}

export function MasterCleanup() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmCode, setConfirmCode] = useState('');
  const [showDangerZone, setShowDangerZone] = useState(false);

  // Clear browser cache (localStorage, sessionStorage)
  const clearBrowserCache = () => {
    try {
      // Clear localStorage
      const keysToRemove = Object.keys(localStorage).filter(key =>
        key.includes('intervention') ||
        key.includes('incident') ||
        key.includes('state') ||
        key.includes('cache') ||
        key.includes('query')
      );

      keysToRemove.forEach(key => {
        localStorage.removeItem(key);
      });

      // Clear sessionStorage
      sessionStorage.clear();

      console.log(`🧹 Cache cleared: ${keysToRemove.length} localStorage keys removed`);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  };

  // Fetch all incidents
  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/incidents');
      if (response.ok) {
        const data = await response.json();
        setIncidents(data.incidents || []);
      }
    } catch (error) {
      console.error('Error fetching incidents:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  // Delete single incident
  const deleteIncident = async (incidentId: string) => {
    if (!confirm(`Supprimer l'incident ${incidentId} et toutes ses données?\n\nCette action est irréversible!`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete-incident',
          incidentId,
        }),
      });

      if (response.ok) {
        // Clear browser cache to prevent phantom incidents
        clearBrowserCache();
        alert('Incident supprimé avec succès');
        fetchIncidents();
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error deleting incident:', error);
      alert('Erreur lors de la suppression');
    } finally {
      setLoading(false);
    }
  };

  // Delete test data only
  const deleteTestData = async () => {
    const testCount = incidents.filter(i => i.isTestData).length;

    if (!confirm(`Supprimer ${testCount} incidents de test?\n\nCette action est irréversible!`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete-test-data',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // Clear browser cache to prevent phantom incidents
        clearBrowserCache();
        alert(`${result.deletedCount} incidents de test supprimés`);
        fetchIncidents();
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error deleting test data:', error);
      alert('Erreur lors de la suppression');
    } finally {
      setLoading(false);
    }
  };

  // Delete ALL incidents (dangerous!)
  const deleteAllIncidents = async () => {
    if (confirmCode !== 'DELETE_ALL') {
      alert('Code de confirmation incorrect!\n\nTapez: DELETE_ALL');
      return;
    }

    if (!confirm(`⚠️ DANGER ⚠️\n\nSupprimer TOUS les ${incidents.length} incidents?\n\nCette action est IRRÉVERSIBLE!\n\nTous les incidents, médias, factures, et données liées seront DÉFINITIVEMENT supprimés.`)) {
      return;
    }

    if (!confirm('Êtes-vous ABSOLUMENT sûr?\n\nDernière chance d\'annuler!')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete-all-incidents',
          confirmCode: 'DELETE_ALL',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // Clear browser cache to prevent phantom incidents
        clearBrowserCache();
        alert(`✅ ${result.deletedCount} incidents supprimés\n\n🧹 Cache navigateur nettoyé`);
        setConfirmCode('');
        fetchIncidents();
        
        // Optional: reload page after 1 second to ensure clean state
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error deleting all:', error);
      alert('Erreur lors de la suppression');
    } finally {
      setLoading(false);
    }
  };

  // Delete orphaned media
  const deleteOrphanedMedia = async () => {
    if (!confirm('Supprimer les médias orphelins (non liés à des incidents)?')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete-orphaned-media',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // Clear browser cache for media cleanup too
        clearBrowserCache();
        alert(`${result.deletedCount} médias orphelins supprimés`);
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error deleting orphaned media:', error);
      alert('Erreur lors de la suppression');
    } finally {
      setLoading(false);
    }
  };

  const testIncidents = incidents.filter(i => i.isTestData);
  const prodIncidents = incidents.filter(i => !i.isTestData);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-red-50 border-2 border-red-500 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="text-red-600 text-2xl">⚠️</div>
          <div>
            <h2 className="text-xl font-bold text-red-900">Master Cleanup</h2>
            <p className="text-sm text-red-700 mt-1">
              Super Admin seulement - Suppression de données
            </p>
            <p className="text-xs text-red-600 mt-1">
              ⚠️ Toutes les suppressions sont IRRÉVERSIBLES
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-900">{incidents.length}</div>
          <div className="text-sm text-blue-700">Total incidents</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-amber-900">{testIncidents.length}</div>
          <div className="text-sm text-amber-700">Incidents de test</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-900">{prodIncidents.length}</div>
          <div className="text-sm text-green-700">Incidents production</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <h3 className="font-semibold text-slate-900">Actions Rapides</h3>

        <button
          onClick={deleteTestData}
          disabled={loading || testIncidents.length === 0}
          className="w-full px-4 py-3 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          🧹 Supprimer incidents de test ({testIncidents.length})
        </button>

        <button
          onClick={deleteOrphanedMedia}
          disabled={loading}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          📎 Nettoyer médias orphelins
        </button>

        <button
          onClick={() => {
            clearBrowserCache();
            alert('🧹 Cache navigateur nettoyé!\n\nLocalStorage et SessionStorage vidés.');
            setTimeout(() => window.location.reload(), 500);
          }}
          disabled={loading}
          className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50"
        >
          🧹 Vider cache navigateur
        </button>

        <button
          onClick={() => fetchIncidents()}
          disabled={loading}
          className="w-full px-4 py-3 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors disabled:opacity-50"
        >
          🔄 Rafraîchir la liste
        </button>
      </div>

      {/* Incidents List */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-4 py-3 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">
            Incidents ({incidents.length})
          </h3>
        </div>
        
        <div className="divide-y divide-slate-200 max-h-96 overflow-y-auto">
          {loading && incidents.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-500">
              Chargement...
            </div>
          ) : incidents.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-500">
              Aucun incident
            </div>
          ) : (
            incidents.map(inc => (
              <div key={inc.id} className="px-4 py-3 hover:bg-slate-50 flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm text-slate-600">{inc.id}</span>
                    {inc.isTestData && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded">
                        TEST
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-slate-700 mt-1">{inc.clientCompany}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {inc.status} • {new Date(inc.createdAt).toLocaleDateString('fr-CA')}
                  </div>
                </div>
                <button
                  onClick={() => deleteIncident(inc.id)}
                  disabled={loading}
                  className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  🗑️ Supprimer
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-900 border-2 border-red-700 rounded-lg p-4">
        <button
          onClick={() => setShowDangerZone(!showDangerZone)}
          className="w-full flex items-center justify-between text-white font-bold"
        >
          <span>☢️ DANGER ZONE - Supprimer TOUT</span>
          <span>{showDangerZone ? '▼' : '▶'}</span>
        </button>

        {showDangerZone && (
          <div className="mt-4 space-y-3">
            <div className="bg-red-800 rounded-lg p-3">
              <p className="text-white text-sm font-semibold">
                ⚠️ Cette action supprimera TOUS les {incidents.length} incidents et toutes leurs données:
              </p>
              <ul className="text-red-200 text-xs mt-2 space-y-1 list-disc list-inside">
                <li>Tous les incidents (test ET production)</li>
                <li>Toutes les photos et vidéos</li>
                <li>Tous les événements et feed entries</li>
                <li>Toutes les factures et données de facturation</li>
                <li>Tous les GPS tracks et punch clocks</li>
              </ul>
              <p className="text-red-100 text-xs mt-2 font-bold">
                Cette action est IRRÉVERSIBLE!
              </p>
            </div>

            <div>
              <label className="block text-white text-sm font-medium mb-2">
                Tapez "DELETE_ALL" pour confirmer:
              </label>
              <input
                type="text"
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                placeholder="DELETE_ALL"
                className="w-full px-3 py-2 bg-red-950 text-white border-2 border-red-600 rounded-lg focus:outline-none focus:border-red-400 font-mono"
              />
            </div>

            <button
              onClick={deleteAllIncidents}
              disabled={loading || confirmCode !== 'DELETE_ALL'}
              className="w-full px-4 py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ☢️ SUPPRIMER TOUT ({incidents.length} incidents)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
