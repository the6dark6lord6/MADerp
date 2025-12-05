/**
 * RecycleBin Component
 * 
 * Interface for viewing and managing soft-deleted items
 */

'use client';

import { useState, useEffect } from 'react';

interface DeletedItem {
  id: string;
  clientCompany?: string;
  status?: string;
  name?: string;
  email?: string;
  filename?: string;
  type?: string;
  deletedAt: Date;
  sizeBytes?: number;
}

interface RecycleBinData {
  incidents: DeletedItem[];
  media: DeletedItem[];
  users: DeletedItem[];
}

type TabType = 'incidents' | 'media' | 'users';

export function RecycleBin() {
  const [data, setData] = useState<RecycleBinData>({ incidents: [], media: [], users: [] });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('incidents');
  const [emptyCode, setEmptyCode] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/recycle-bin');
      if (response.ok) {
        const result = await response.json();
        setData({
          incidents: result.incidents || [],
          media: result.media || [],
          users: result.users || [],
        });
      }
    } catch (error) {
      console.error('Error fetching recycle bin:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const restoreItem = async (itemType: TabType, itemId: string) => {
    if (!confirm(`Restaurer cet élément?`)) return;

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/recycle-bin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore', itemType, itemId }),
      });

      if (response.ok) {
        alert('Élément restauré avec succès');
        fetchData();
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error restoring:', error);
      alert('Erreur lors de la restauration');
    } finally {
      setLoading(false);
    }
  };

  const purgeItem = async (itemType: TabType, itemId: string) => {
    if (!confirm(`⚠️ PURGE DÉFINITIVE\n\nCette action est IRRÉVERSIBLE!\n\nL'élément sera définitivement supprimé (DB + fichiers disque).\n\nContinuer?`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/recycle-bin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'purge', itemType, itemId }),
      });

      if (response.ok) {
        alert('Élément purgé définitivement');
        fetchData();
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error purging:', error);
      alert('Erreur lors de la purge');
    } finally {
      setLoading(false);
    }
  };

  const emptyTrash = async () => {
    if (emptyCode !== 'EMPTY_TRASH') {
      alert('Code incorrect! Tapez: EMPTY_TRASH');
      return;
    }

    const totalItems = data.incidents.length + data.media.length + data.users.length;

    if (!confirm(`⚠️ VIDER LA CORBEILLE\n\n${totalItems} éléments seront DÉFINITIVEMENT supprimés.\n\nCette action est IRRÉVERSIBLE!\n\nContinuer?`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/super-admin/recycle-bin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'empty', confirmCode: 'EMPTY_TRASH' }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(result.message);
        setEmptyCode('');
        fetchData();
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error}`);
      }
    } catch (error) {
      console.error('Error emptying trash:', error);
      alert('Erreur lors du vidage');
    } finally {
      setLoading(false);
    }
  };

  const activeItems = data[activeTab];
  const totalItems = data.incidents.length + data.media.length + data.users.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="text-blue-600 text-2xl">♻️</div>
          <div>
            <h2 className="text-xl font-bold text-blue-900">Corbeille de Récupération</h2>
            <p className="text-sm text-blue-700 mt-1">
              Éléments supprimés - Récupérables ou purge définitive
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-amber-900">{data.incidents.length}</div>
          <div className="text-sm text-amber-700">Incidents</div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-900">{data.media.length}</div>
          <div className="text-sm text-purple-700">Médias</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-red-900">{data.users.length}</div>
          <div className="text-sm text-red-700">Users</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('incidents')}
            className={`flex-1 px-4 py-3 font-medium transition-colors ${
              activeTab === 'incidents'
                ? 'bg-amber-50 text-amber-900 border-b-2 border-amber-600'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Incidents ({data.incidents.length})
          </button>
          <button
            onClick={() => setActiveTab('media')}
            className={`flex-1 px-4 py-3 font-medium transition-colors ${
              activeTab === 'media'
                ? 'bg-purple-50 text-purple-900 border-b-2 border-purple-600'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Médias ({data.media.length})
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 px-4 py-3 font-medium transition-colors ${
              activeTab === 'users'
                ? 'bg-red-50 text-red-900 border-b-2 border-red-600'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Users ({data.users.length})
          </button>
        </div>

        {/* Items List */}
        <div className="divide-y divide-slate-200 max-h-96 overflow-y-auto">
          {loading && activeItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-500">Chargement...</div>
          ) : activeItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-500">
              Corbeille vide - Aucun {activeTab === 'incidents' ? 'incident' : activeTab === 'media' ? 'média' : 'user'} supprimé
            </div>
          ) : (
            activeItems.map((item) => (
              <div key={item.id} className="px-4 py-3 hover:bg-slate-50 flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-mono text-sm text-slate-600">{item.id}</div>
                  <div className="text-sm text-slate-900 mt-1">
                    {item.clientCompany || item.name || item.filename || 'Sans nom'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Supprimé: {new Date(item.deletedAt).toLocaleString('fr-CA')}
                    {item.sizeBytes && ` • ${(item.sizeBytes / 1024 / 1024).toFixed(2)} MB`}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => restoreItem(activeTab, item.id)}
                    disabled={loading}
                    className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    🔄 Restore
                  </button>
                  <button
                    onClick={() => purgeItem(activeTab, item.id)}
                    disabled={loading}
                    className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    🗑️ Purge
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Empty Trash */}
      {totalItems > 0 && (
        <div className="bg-red-900 border-2 border-red-700 rounded-lg p-4">
          <h3 className="text-white font-bold mb-3">☢️ Vider la corbeille</h3>
          <p className="text-red-200 text-sm mb-3">
            Purge DÉFINITIVE de {totalItems} éléments. Irréversible!
          </p>
          <div className="mb-3">
            <label className="block text-white text-sm font-medium mb-2">
              Tapez "EMPTY_TRASH" pour confirmer:
            </label>
            <input
              type="text"
              value={emptyCode}
              onChange={(e) => setEmptyCode(e.target.value)}
              placeholder="EMPTY_TRASH"
              className="w-full px-3 py-2 bg-red-950 text-white border-2 border-red-600 rounded-lg focus:outline-none focus:border-red-400 font-mono"
            />
          </div>
          <button
            onClick={emptyTrash}
            disabled={loading || emptyCode !== 'EMPTY_TRASH'}
            className="w-full px-4 py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ☢️ VIDER CORBEILLE ({totalItems} éléments)
          </button>
        </div>
      )}

      {/* Refresh Button */}
      <button
        onClick={fetchData}
        disabled={loading}
        className="w-full px-4 py-2 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors disabled:opacity-50"
      >
        🔄 Rafraîchir
      </button>
    </div>
  );
}
