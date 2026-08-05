import React, { useState, useEffect } from 'react';

const LocationDisplay = ({ latitude, longitude }) => {
  const [locationName, setLocationName] = useState('Loading location...');

  useEffect(() => {
    if (!latitude || !longitude) return;

    const fetchLocation = async () => {
      try {
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
        const data = await response.json();
        
        const city = data.city || data.locality || '';
        const state = data.principalSubdivision || '';
        
        if (city && state) {
          setLocationName(`${city}, ${state}`);
        } else if (city || state) {
          setLocationName(city || state);
        } else {
          setLocationName('Unknown location');
        }
      } catch (err) {
        console.error(err);
        setLocationName('');
      }
    };

    fetchLocation();
  }, [latitude, longitude]);

  return (
    <div className="flex items-center gap-3">
      <a 
        href={`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`} 
        target="_blank" 
        rel="noopener noreferrer" 
        className="inline-flex items-center gap-1.5 text-sm px-3 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-xl transition-colors border border-blue-200 dark:border-blue-800 font-medium"
      >
        📍 View on Google Maps
      </a>
      {locationName && (
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
          {locationName}
        </span>
      )}
    </div>
  );
};

export default LocationDisplay;
