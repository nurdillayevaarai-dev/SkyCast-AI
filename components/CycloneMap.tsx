
import React from 'react';
import { ShieldAlert, Maximize2 } from 'lucide-react';

interface Props {
  city: string;
  lat?: number;
  lon?: number;
}

const CycloneMap: React.FC<Props> = ({ city, lat, lon }) => {
  // Windy embed URL format: https://embed.windy.com/embed2.html?lat={lat}&lon={lon}&zoom=5&level=surface&overlay=wind&menu=&message=&marker=&calendar=&pressure=&type=map&location=coordinates&detail=&detailLat={lat}&detailLon={lon}&metricWind=default&metricTemp=default&radarRange=1
  // If lat/lon are not provided, we fall back to a search query which isn't always supported by Windy Embed as well as direct coordinates.
  const latitude = lat || 0;
  const longitude = lon || 0;
  const zoom = lat && lon ? 5 : 2;

  const embedUrl = `https://embed.windy.com/embed2.html?lat=${latitude}&lon=${longitude}&detailLat=${latitude}&detailLon=${longitude}&width=650&height=450&zoom=${zoom}&level=surface&overlay=pressure&product=ecmwf&menu=&message=&marker=&calendar=now&pressure=true&type=map&location=coordinates&detail=&metricWind=default&metricTemp=default&radarRange=1`;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Cyclone & Satellite Watch</h2>
          <p className="text-slate-500 font-medium">Live atmospheric monitoring for {city}.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl text-xs font-bold uppercase tracking-widest">
          <ShieldAlert className="w-4 h-4" />
          Live Satellite Feed
        </div>
      </div>

      <div className="relative aspect-video w-full rounded-[2.5rem] overflow-hidden border-8 border-white shadow-2xl bg-slate-900">
        <iframe
          width="100%"
          height="100%"
          src={embedUrl}
          frameBorder="0"
          title="Cyclone Tracking Map"
          className="grayscale-[10%] brightness-95 hover:grayscale-0 hover:brightness-100 transition-all duration-700"
          allowFullScreen
        ></iframe>

        <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between pointer-events-none">
          <div className="bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl text-white text-[10px] font-bold uppercase tracking-[0.2em] border border-white/10 shadow-2xl">
            Overlay: Isobar Pressure & Wind
          </div>
          <a
            href={`https://www.windy.com/${latitude}/${longitude}?pressure,${latitude},${longitude},5`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-slate-900 p-3 rounded-2xl shadow-xl pointer-events-auto hover:scale-110 transition-all"
          >
            <Maximize2 className="w-5 h-5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MapLegend title="Isobars" desc="Pressure gradient visualization" color="bg-blue-500" />
        <MapLegend title="Satellite" desc="Infrared cloud mass mapping" color="bg-purple-500" />
        <MapLegend title="Vorticity" desc="Cyclone rotation intensity" color="bg-rose-500" />
      </div>

      {!lat && (
        <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700 leading-relaxed font-medium">
            Note: Map may show a global view if coordinates for the searched city were not verified by the AI Grounding system.
          </p>
        </div>
      )}
    </div>
  );
};

const MapLegend: React.FC<{ title: string, desc: string, color: string }> = ({ title, desc, color }) => (
  <div className="bg-white p-5 rounded-2xl border flex items-center gap-4 hover:shadow-md transition-all">
    <div className={`w-3 h-3 rounded-full ${color} shadow-lg shadow-current/40 animate-pulse`}></div>
    <div>
      <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">{title}</h4>
      <p className="text-[11px] text-slate-500 mt-0.5 font-medium">{desc}</p>
    </div>
  </div>
);

// Local Info icon for the notice
const Info: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
);

export default CycloneMap;
