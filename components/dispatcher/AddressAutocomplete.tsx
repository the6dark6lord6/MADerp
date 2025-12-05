/**
 * AddressAutocomplete
 * 
 * Composant d'autocomplete d'adresses utilisant Mapbox Geocoding API
 * Intégré avec la logique de détection USA/Canada existante
 */

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { debounce } from '@/lib/utils/debounce';

interface AddressSuggestion {
  id: string;
  place_name: string;
  text: string;
  center: [number, number]; // [lng, lat]
  place_type: string[];
  context?: Array<{ id: string; text: string }>;
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (address: string, coordinates: { lat: number; lng: number }) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = 'Entrer une adresse...',
  className = '',
  disabled = false,
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Détecter USA vs Canada (copié de CreateIncidentModal)
  const detectCountry = (address: string): 'USA' | 'CA' | 'auto' => {
    const canadianProvinceCodes = /\b(QC|ON|BC|AB|MB|SK|NS|NB|NL|PE|NT|YT|NU)\b/i;
    const usaStateCodes = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/i;
    
    const hasCanadianCode = canadianProvinceCodes.test(address);
    const hasUSACode = usaStateCodes.test(address);
    
    if (hasUSACode && !hasCanadianCode) return 'USA';
    if (hasCanadianCode) return 'CA';
    return 'auto';
  };

  // Fetch suggestions from Mapbox
  const fetchSuggestions = useCallback(
    debounce(async (query: string) => {
      if (!query || query.length < 3) {
        setSuggestions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
        const country = detectCountry(query);
        
        const params = new URLSearchParams({
          access_token: token!,
          proximity: '-79.0219,48.2426', // Priorise Abitibi
          types: 'address,place',
          limit: '5',
          autocomplete: 'true', // Active l'autocomplete
        });
        
        // Restreindre au Canada seulement si pas USA
        if (country === 'CA') {
          params.set('country', 'CA');
        } else if (country === 'USA') {
          params.set('country', 'US');
        }
        // Si 'auto', on ne met pas de restriction pays
        
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`
        );

        if (!response.ok) {
          throw new Error('Mapbox API error');
        }

        const data = await response.json();
        
        console.log('🗺️ Mapbox Autocomplete:', {
          query,
          country,
          results: data.features?.length || 0,
        });

        setSuggestions(data.features || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Autocomplete error:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300),
    []
  );

  // Trigger fetch when value changes
  useEffect(() => {
    if (value && value.length >= 3) {
      fetchSuggestions(value);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [value, fetchSuggestions]);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setSelectedIndex(-1);
  };

  // Handle suggestion selection
  const handleSelectSuggestion = (suggestion: AddressSuggestion) => {
    const [lng, lat] = suggestion.center;
    onSelect(suggestion.place_name, { lat, lng });
    setShowSuggestions(false);
    setSuggestions([]);
    setSelectedIndex(-1);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSelectSuggestion(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format suggestion display
  const formatSuggestion = (suggestion: AddressSuggestion) => {
    // Extract main text and context (city, province/state, country)
    const mainText = suggestion.text;
    const context = suggestion.context?.slice(0, 2).map(c => c.text).join(', ') || '';
    
    return {
      main: mainText,
      context: context,
      full: suggestion.place_name,
    };
  };

  return (
    <div className="relative">
      {/* Input field */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (suggestions.length > 0) {
            setShowSuggestions(true);
          }
        }}
        placeholder={placeholder}
        disabled={disabled}
        className={`
          w-full px-3 py-2 border rounded-lg
          focus:outline-none focus:ring-2 focus:ring-sky-500
          disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed
          ${className}
        `}
      />

      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-64 overflow-y-auto"
        >
          {suggestions.map((suggestion, index) => {
            const formatted = formatSuggestion(suggestion);
            const isSelected = index === selectedIndex;
            
            return (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => handleSelectSuggestion(suggestion)}
                className={`
                  w-full px-4 py-3 text-left hover:bg-sky-50 transition-colors
                  border-b border-slate-100 last:border-b-0
                  ${isSelected ? 'bg-sky-50' : ''}
                `}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className="flex-shrink-0 mt-0.5">
                    {suggestion.place_type?.includes('address') ? (
                      <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    )}
                  </div>
                  
                  {/* Text */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      {formatted.main}
                    </div>
                    {formatted.context && (
                      <div className="text-sm text-slate-500 truncate mt-0.5">
                        {formatted.context}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* No results message */}
      {showSuggestions && !isLoading && suggestions.length === 0 && value.length >= 3 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg p-4">
          <p className="text-sm text-slate-500 text-center">
            Aucune adresse trouvée. Essayez d'inclure ville et province/état.
          </p>
        </div>
      )}
    </div>
  );
}
