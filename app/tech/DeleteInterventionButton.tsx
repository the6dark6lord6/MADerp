'use client';

/**
 * Debug Button - Delete Intervention
 * 
 * Visible only in development mode
 * Purple color to match other debug buttons
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface DeleteInterventionButtonProps {
  incidentId: string;
}

export default function DeleteInterventionButton({ incidentId }: DeleteInterventionButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent link navigation
    e.stopPropagation(); // Prevent card click

    if (!showConfirm) {
      setShowConfirm(true);
      return;
    }

    setIsDeleting(true);

    try {
      const response = await fetch(`/api/incidents/${incidentId}/delete-debug`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete intervention');
      }

      // Refresh the page to update the list
      router.refresh();
    } catch (error) {
      console.error('Error deleting intervention:', error);
      alert('Erreur lors de la suppression');
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowConfirm(false);
  };

  if (!showConfirm) {
    return (
      <button
        onClick={handleDelete}
        className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg shadow-md transition-colors"
        title="🧪 Debug: Supprimer intervention"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>
    );
  }

  return (
    <div
      className="flex gap-1"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-xs font-medium rounded shadow-md transition-colors"
      >
        {isDeleting ? '...' : 'Oui'}
      </button>
      <button
        onClick={handleCancel}
        disabled={isDeleting}
        className="px-3 py-1 bg-slate-600 hover:bg-slate-700 disabled:bg-slate-400 text-white text-xs font-medium rounded shadow-md transition-colors"
      >
        Non
      </button>
    </div>
  );
}
