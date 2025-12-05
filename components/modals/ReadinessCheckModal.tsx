/**
 * ReadinessCheckModal Component
 * 
 * Vérification que le tech a TOUT ce qu'il faut avant de partir
 * Concept: Responsabilité claire dès le début
 * Si tech dit "oui" puis manque quelque chose → Faute Tech
 */

'use client';

import { useState } from 'react';
import { useShowDebugTools } from '@/lib/contexts/DevModeContext';
import { BaseModal } from './BaseModal';

interface ReadinessCheckModalProps {
  isOpen: boolean;
  onClose?: () => void;
  incident: {
    clientName: string;
    problemDescription: string;
  };
  onReady: () => Promise<void>;
  onMissing: (data: MissingEquipmentData) => Promise<void>;
  incidentId?: string;
  logbookSubmitted?: boolean;
  onLogbookSubmit?: () => Promise<void>;
}

export interface MissingEquipmentData {
  category: 'tool' | 'part' | 'epi' | 'documentation' | 'other';
  description: string;
  sourceOption: 'store_local' | 'mad_supplier' | 'client' | 'unknown';
  estimatedTimeMinutes: number;
  estimatedCost?: number;
}

export function ReadinessCheckModal({
  isOpen,
  onClose,
  incident,
  onReady,
  onMissing,
  incidentId,
  logbookSubmitted = false,
  onLogbookSubmit,
}: ReadinessCheckModalProps) {
  const showDebugTools = useShowDebugTools();
  const [showMissingForm, setShowMissingForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Missing form data
  const [category, setCategory] = useState<MissingEquipmentData['category']>('tool');
  const [description, setDescription] = useState('');
  const [sourceOption, setSourceOption] = useState<MissingEquipmentData['sourceOption']>('store_local');
  const [estimatedTimeMinutes, setEstimatedTimeMinutes] = useState(30);
  const [estimatedCost, setEstimatedCost] = useState<number | undefined>(undefined);

  const handleReady = async () => {
    setSubmitting(true);
    try {
      await onReady();
      // Modal will close after transition
    } catch (error) {
      console.error('Error confirming readiness:', error);
      alert('Erreur lors de la confirmation');
      setSubmitting(false);
    }
  };

  const handleMissingClick = () => {
    setShowMissingForm(true);
  };

  const handleSubmitMissing = async () => {
    if (!description.trim()) {
      alert('Veuillez décrire ce qui manque');
      return;
    }

    setSubmitting(true);
    try {
      await onMissing({
        category,
        description,
        sourceOption,
        estimatedTimeMinutes,
        estimatedCost,
      });
      // Modal will close after handling
    } catch (error) {
      console.error('Error submitting missing equipment:', error);
      alert('Erreur lors de la soumission');
      setSubmitting(false);
    }
  };

  if (showMissingForm) {
    return (
      <BaseModal
        isOpen={isOpen}
        onClose={onClose}
        title="Que te manque-t-il?"
        icon="❌"
        size="md"
        closable={true}
      >
        <div className="space-y-4">
          {/* Info */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-xs text-amber-900">
              ⚠️ Cette demande sera envoyée au dispatcher et responsable MAD pour approbation.
              Un timer démarre maintenant (30 min pour résoudre).
            </p>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Catégorie
            </label>
            <div className="space-y-2">
              {[
                { value: 'tool', label: '🔧 Outil spécialisé', desc: 'Clé, appareil, équipement mécanique' },
                { value: 'part', label: '🔩 Pièce de rechange', desc: 'Composant, filtre, fluide' },
                { value: 'epi', label: '🦺 EPI (Équipement Protection)', desc: 'Casque, gants, lunettes' },
                { value: 'documentation', label: '📄 Documentation/Specs', desc: 'Manuel, schéma, code' },
                { value: 'other', label: '📦 Autre', desc: 'Autre équipement nécessaire' },
              ].map((cat) => (
                <label
                  key={cat.value}
                  className={`flex items-start gap-3 p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                    category === cat.value
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={cat.value}
                    checked={category === cat.value}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900">{cat.label}</p>
                    <p className="text-xs text-slate-600">{cat.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Description précise *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Clé dynamométrique 500 lb-ft pour serrage écrous de roues poids lourd"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              rows={3}
              required
            />
          </div>

          {/* Source Option */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Où peut-on l'obtenir?
            </label>
            <select
              value={sourceOption}
              onChange={(e) => setSourceOption(e.target.value as any)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="store_local">🏪 Magasin local (j'y vais)</option>
              <option value="mad_supplier">🏢 Fournisseur MAD</option>
              <option value="client">👤 Chez le client</option>
              <option value="unknown">❓ Inconnu / besoin aide</option>
            </select>
          </div>

          {/* Estimated Time */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Temps additionnel estimé (minutes)
            </label>
            <input
              type="number"
              value={estimatedTimeMinutes}
              onChange={(e) => setEstimatedTimeMinutes(parseInt(e.target.value) || 0)}
              min="0"
              step="15"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          {/* Estimated Cost */}
          {sourceOption === 'store_local' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Coût estimé (optionnel)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-500">$</span>
                <input
                  type="number"
                  value={estimatedCost || ''}
                  onChange={(e) => setEstimatedCost(e.target.value ? parseFloat(e.target.value) : undefined)}
                  min="0"
                  step="10"
                  placeholder="0.00"
                  className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setShowMissingForm(false)}
              disabled={submitting}
              className="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              ← Retour
            </button>
            <button
              onClick={handleSubmitMissing}
              disabled={submitting || !description.trim()}
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {submitting ? '⏳ Envoi...' : '📤 Envoyer Demande'}
            </button>
          </div>
        </div>
      </BaseModal>
    );
  }

  // Main readiness check
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Vérification avant départ"
      icon="🔧"
      size="md"
      closable={true}
    >
      <div className="space-y-4">
        {/* Info Incident */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-xs text-slate-500 mb-1">Intervention</p>
          <p className="text-sm font-semibold text-slate-900">{incident.clientName}</p>
          <p className="text-xs text-slate-600 mt-1">{incident.problemDescription}</p>
        </div>

        {/* Main Question */}
        <div className="text-center py-3">
          <p className="text-lg font-semibold text-slate-900 mb-2">
            As-tu TOUT ce qu'il te faut?
          </p>
          <p className="text-sm text-slate-600">
            Vérifie avant de partir pour éviter les retours inutiles
          </p>
        </div>

        {/* Checklist */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-blue-900 mb-3">Checklist:</p>
          <div className="space-y-2 text-sm text-blue-900">
            <div className="flex items-center gap-2">
              <span>✅</span>
              <span>Outils nécessaires</span>
            </div>
            <div className="flex items-center gap-2">
              <span>✅</span>
              <span>Pièces (ou possibilité d'acheter en route)</span>
            </div>
            <div className="flex items-center gap-2">
              <span>✅</span>
              <span>EPI (équipement de protection individuelle)</span>
            </div>
            <div className="flex items-center gap-2">
              <span>✅</span>
              <span>Autre équipement spécialisé</span>
            </div>
          </div>
        </div>

        {/* Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <span className="text-base flex-shrink-0">⚠️</span>
            <div className="text-xs text-amber-900">
              <p className="font-semibold mb-1">Important</p>
              <p>
                En confirmant "Oui, j'ai tout", tu t'engages à avoir tout l'équipement nécessaire.
                Si quelque chose manque ensuite, ce sera considéré comme <strong>faute tech</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Debug: Soumettre Logbook */}
        {showDebugTools && incidentId && onLogbookSubmit && (
          <button
            onClick={async () => {
              try {
                await onLogbookSubmit();
              } catch (error) {
                console.error('Error submitting logbook:', error);
              }
            }}
            disabled={submitting || logbookSubmitted}
            className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 text-sm"
          >
            {logbookSubmitted ? '✅ Logbook Soumis' : '🧪 Debug: Soumettre Logbook'}
          </button>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3 pt-2">
          <button
            onClick={handleReady}
            disabled={submitting}
            className="w-full px-4 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 text-base"
          >
            {submitting ? '⏳ Confirmation...' : '✅ Oui, j\'ai tout - Je pars!'}
          </button>
          
          <button
            onClick={handleMissingClick}
            disabled={submitting}
            className="w-full px-4 py-3 border-2 border-orange-300 bg-orange-50 text-orange-900 rounded-lg font-medium hover:bg-orange-100 transition-colors disabled:opacity-50"
          >
            ❌ Il me manque quelque chose...
          </button>
        </div>

        {/* Footer note */}
        <div className="text-xs text-center text-slate-500">
          Cette vérification est horodatée et enregistrée
        </div>
      </div>
    </BaseModal>
  );
}
