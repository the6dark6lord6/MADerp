/**
 * PoolProgressModal Component
 * 
 * Prompts contextuels pour 50%, 90%, 100% du pool
 */

'use client';

import { useState } from 'react';
import { BaseModal } from './BaseModal';

interface PoolProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: 50 | 90 | 100;
  elapsedMinutes: number;
  remainingMinutes: number;
  iterationCount: number;
  onResponse: (response: PoolProgressResponse) => void;
}

export interface PoolProgressResponse {
  status: 'on-track' | 'need-extension' | 'blocked' | 'call-advisor' | 'call-dispatcher';
  notes?: string;
}

export function PoolProgressModal({
  isOpen,
  onClose,
  progress,
  elapsedMinutes,
  remainingMinutes,
  iterationCount,
  onResponse,
}: PoolProgressModalProps) {
  const [notes, setNotes] = useState('');

  const handleResponse = (status: PoolProgressResponse['status']) => {
    onResponse({ status, notes: notes || undefined });
    setNotes('');
    onClose();
  };

  // Content varies by progress level
  const content = {
    50: {
      icon: '🔄',
      title: 'Mi-parcours - Comment ça avance?',
      subtitle: `${Math.round(elapsedMinutes)}min écoulées, ${Math.round(remainingMinutes)}min restantes`,
      description: 'Évaluation informelle, non-intrusive',
    },
    90: {
      icon: '⏰',
      title: 'Attention - Temps presque écoulé',
      subtitle: `${Math.round(remainingMinutes)}min restantes seulement`,
      description: 'Allez-vous terminer à temps?',
    },
    100: {
      icon: '🚨',
      title: 'Temps pool écoulé!',
      subtitle: 'Horloge suspendue',
      description: 'Escalade obligatoire - Choisissez une option',
    },
  }[progress];

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={progress === 100 ? undefined : onClose} // 100% non-closable
      title={content.title}
      icon={content.icon}
      size="md"
      closable={progress !== 100}
    >
      <div className="space-y-4">
        {/* Status */}
        <div className="text-center">
          <div className="text-sm text-slate-600 mb-2">
            {content.subtitle}
          </div>
          <div className="text-sm font-medium text-slate-900">
            {iterationCount} itération{iterationCount > 1 ? 's' : ''} effectuée{iterationCount > 1 ? 's' : ''}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {content.description}
          </div>
        </div>

        {/* Progress bar */}
        <div className="bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full transition-all ${
              progress >= 100 ? 'bg-red-600' :
              progress >= 90 ? 'bg-orange-500' :
              'bg-blue-600'
            }`}
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>

        {/* Options */}
        <div className="space-y-2 pt-2">
          {progress === 50 && (
            <>
              <button
                onClick={() => handleResponse('on-track')}
                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>😊</span>
                <span>Sur la bonne piste</span>
              </button>
              <button
                onClick={() => handleResponse('need-extension')}
                className="w-full px-4 py-3 bg-orange-600 text-white rounded-lg font-medium hover:bg-orange-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>😐</span>
                <span>Plusieurs essais nécessaires</span>
              </button>
              <button
                onClick={() => handleResponse('blocked')}
                className="w-full px-4 py-3 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>😟</span>
                <span>Bloqué, incertain</span>
              </button>
              <button
                onClick={() => handleResponse('call-advisor')}
                className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>🆘</span>
                <span>Besoin aviseur technique</span>
              </button>
            </>
          )}

          {progress === 90 && (
            <>
              <button
                onClick={() => handleResponse('on-track')}
                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>✅</span>
                <span>Oui, presque fini</span>
              </button>
              <button
                onClick={() => handleResponse('need-extension')}
                className="w-full px-4 py-3 bg-orange-600 text-white rounded-lg font-medium hover:bg-orange-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>⏱️</span>
                <span>Besoin prolongation (+30min)</span>
              </button>
              <button
                onClick={() => handleResponse('call-dispatcher')}
                className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>☎️</span>
                <span>Appeler répartiteur</span>
              </button>
            </>
          )}

          {progress === 100 && (
            <>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-2">
                <div className="text-sm text-red-800 font-medium">
                  ⚠️ Pool dépassé - Action requise
                </div>
                <div className="text-xs text-red-600 mt-1">
                  Horloge suspendue jusqu'à escalade
                </div>
              </div>
              
              <button
                onClick={() => handleResponse('call-advisor')}
                className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>☎️</span>
                <span>Appeler aviseur (conseils)</span>
              </button>
              <button
                onClick={() => handleResponse('call-dispatcher')}
                className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>☎️</span>
                <span>Appeler répartiteur (négociation client)</span>
              </button>
              
              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-300"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-2 bg-white text-slate-500">ou</span>
                </div>
              </div>
              
              <button
                onClick={() => handleResponse('blocked')}
                className="w-full px-4 py-3 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
              >
                <span>📹</span>
                <span>Vidéo justification (problème imprévu)</span>
              </button>
            </>
          )}
        </div>

        {/* Optional notes for 90% and 100% */}
        {(progress === 90 || progress === 100) && (
          <div className="pt-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes additionnelles (optionnel)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Décrivez la situation..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              rows={3}
            />
          </div>
        )}
      </div>
    </BaseModal>
  );
}
