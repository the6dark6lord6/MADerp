/**
 * CreateIncidentButton Component (Tech)
 * 
 * Permet au tech de créer incident sur place (truck stop, etc.)
 * Auto-attribution par défaut avec option de choisir autre tech
 */

'use client';

import { useState } from 'react';
import { CreateIncidentModal } from '@/components/dispatcher/CreateIncidentModal';

interface CreateIncidentButtonProps {
  techId: string;
  techName: string;
  onCreated?: () => void;
}

export function CreateIncidentButton({ techId, techName, onCreated }: CreateIncidentButtonProps) {
  const [showModal, setShowModal] = useState(false);

  const handleCreated = (incidentId: string) => {
    setShowModal(false);
    onCreated?.();
    // Optionnel: Ouvrir l'intervention créée
    // window.location.href = `/intervention/${incidentId}`;
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
      >
        <span className="text-lg">+</span>
        <span>Créer Incident</span>
      </button>

      {showModal && (
        <CreateIncidentModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
          techMode={{
            enabled: true,
            techId,
            techName,
          }}
        />
      )}
    </>
  );
}
