/**
 * InvoiceInfoModal - Étape 1 du processus de facturation
 * 
 * Permet de vérifier et corriger les informations de base:
 * - Client
 * - Lieu d'intervention
 * - No d'unité
 * - Technicien(s) avec titre/spécialisation
 * - Nature du problème
 * - Date d'intervention
 * 
 * Tout est éditable, rien n'est obligatoire.
 * Objectif: Validation/Approbation rapide avant de passer aux montants.
 */

'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, User, MapPin, Calendar, Wrench } from 'lucide-react';

interface TechInfo {
  id: string;
  name: string;
  title: string; // Ex: "Tech Senior", "Electro Mechanical Specialist", "Lead Singer" 😄
}

interface InvoiceInfoData {
  clientCompany: string;
  interventionLocation: string;
  unitNumber: string;
  techs: TechInfo[];
  problemDescription: string;
  interventionDate: Date;
}

interface InvoiceInfoModalProps {
  incidentId: string;
  isOpen: boolean;
  onClose: () => void;
  onNext: (data: InvoiceInfoData) => void;
  initialData?: Partial<InvoiceInfoData>;
}

export function InvoiceInfoModal({
  incidentId,
  isOpen,
  onClose,
  onNext,
  initialData,
}: InvoiceInfoModalProps) {
  const [clientCompany, setClientCompany] = useState('');
  const [interventionLocation, setInterventionLocation] = useState('');
  const [unitNumber, setUnitNumber] = useState('');
  const [techs, setTechs] = useState<TechInfo[]>([]);
  const [problemDescription, setProblemDescription] = useState('');
  const [interventionDate, setInterventionDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);

  // Load data from incident when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const fetchIncidentData = async () => {
      setLoading(true);
      try {
        // Fetch incident details
        const response = await fetch(`/api/incidents/${incidentId}`);
        if (!response.ok) throw new Error('Failed to fetch');
        
        const data = await response.json();
        
        // Populate form
        setClientCompany(data.clientCompany || '');
        setInterventionLocation(data.locationAddress || '');
        setUnitNumber(data.unitNumber || data.equipmentId || '');
        setProblemDescription(data.problemNature || '');
        
        // Parse intervention date
        if (data.completedAt) {
          setInterventionDate(new Date(data.completedAt));
        }
        
        // Parse tech(s)
        const techsArray: TechInfo[] = [];
        if (data.assignedTechName) {
          techsArray.push({
            id: crypto.randomUUID(),
            name: data.assignedTechName,
            title: data.assignedTechTitle || 'Technicien', // Default si pas de titre
          });
        }
        
        // Si il y a des techs additionnels dans metadata
        if (data.additionalTechs && Array.isArray(data.additionalTechs)) {
          data.additionalTechs.forEach((tech: any) => {
            techsArray.push({
              id: crypto.randomUUID(),
              name: tech.name || '',
              title: tech.title || 'Technicien',
            });
          });
        }
        
        setTechs(techsArray);
        
      } catch (error) {
        console.error('Error fetching incident data:', error);
        // Continuer avec données vides si erreur
      } finally {
        setLoading(false);
      }
    };

    fetchIncidentData();
  }, [isOpen, incidentId]);

  // Apply initial data if provided (pour retour depuis étape 2)
  useEffect(() => {
    if (initialData) {
      if (initialData.clientCompany) setClientCompany(initialData.clientCompany);
      if (initialData.interventionLocation) setInterventionLocation(initialData.interventionLocation);
      if (initialData.unitNumber) setUnitNumber(initialData.unitNumber);
      if (initialData.techs) setTechs(initialData.techs);
      if (initialData.problemDescription) setProblemDescription(initialData.problemDescription);
      if (initialData.interventionDate) setInterventionDate(initialData.interventionDate);
    }
  }, [initialData]);

  // Add new tech
  const handleAddTech = () => {
    setTechs([
      ...techs,
      {
        id: crypto.randomUUID(),
        name: '',
        title: '',
      },
    ]);
  };

  // Remove tech
  const handleRemoveTech = (id: string) => {
    setTechs(techs.filter(t => t.id !== id));
  };

  // Update tech info
  const handleUpdateTech = (id: string, field: 'name' | 'title', value: string) => {
    setTechs(techs.map(t => 
      t.id === id ? { ...t, [field]: value } : t
    ));
  };

  // Handle next
  const handleNext = () => {
    const data: InvoiceInfoData = {
      clientCompany,
      interventionLocation,
      unitNumber,
      techs,
      problemDescription,
      interventionDate,
    };
    
    onNext(data);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black/50" onClick={onClose}></div>

        {/* Modal */}
        <div className="relative bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Wrench className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Vérifier Informations
                </h2>
                <p className="text-sm text-slate-600">
                  Étape 1/2 - Valider les détails de l'intervention
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-slate-600">Chargement des données...</p>
              </div>
            ) : (
              <>
                {/* Client Company */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Client
                  </label>
                  <input
                    type="text"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    placeholder="Nom de la compagnie"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Intervention Location */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    <MapPin className="w-4 h-4 inline mr-1" />
                    Lieu d'Intervention
                  </label>
                  <input
                    type="text"
                    value={interventionLocation}
                    onChange={(e) => setInterventionLocation(e.target.value)}
                    placeholder="123 Rue Example, Montréal, QC"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Unit Number */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    No d'Unité / Équipement
                  </label>
                  <input
                    type="text"
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(e.target.value)}
                    placeholder="CAT-7850-2024"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Optionnel - Numéro de série, modèle, ou identifiant
                  </p>
                </div>

                {/* Technicians */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    <User className="w-4 h-4 inline mr-1" />
                    Technicien(s)
                  </label>
                  
                  <div className="space-y-2">
                    {techs.map((tech) => (
                      <div key={tech.id} className="flex gap-2">
                        <input
                          type="text"
                          value={tech.name}
                          onChange={(e) => handleUpdateTech(tech.id, 'name', e.target.value)}
                          placeholder="Nom complet"
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        <input
                          type="text"
                          value={tech.title}
                          onChange={(e) => handleUpdateTech(tech.id, 'title', e.target.value)}
                          placeholder="Titre / Spécialisation"
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        <button
                          onClick={() => handleRemoveTech(tech.id)}
                          className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Retirer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleAddTech}
                    className="mt-2 flex items-center gap-2 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter technicien
                  </button>
                  
                  <p className="mt-1 text-xs text-slate-500">
                    Format: "John Doe, Tech Senior" ou "Jane Smith, Electro Mechanical Specialist"
                  </p>
                </div>

                {/* Problem Description */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Nature du Problème
                  </label>
                  <textarea
                    value={problemDescription}
                    onChange={(e) => setProblemDescription(e.target.value)}
                    placeholder="Description de l'intervention..."
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Intervention Date */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Date d'Intervention
                  </label>
                  <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
                    {interventionDate.toLocaleDateString('fr-CA', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleNext}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition-colors"
            >
              Suivant: Facturation
              <span className="text-lg">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
