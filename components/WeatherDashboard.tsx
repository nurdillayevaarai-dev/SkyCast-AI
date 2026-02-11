
import React from 'react';
import { Thermometer, Droplets, Wind, Gauge, MapPin, CheckCircle, Clock, Sun, Eye, Cloud } from 'lucide-react';
import { WeatherData, ForecastPoint } from '../types.ts';
import { formatSunTime } from '../utils/weatherApi';

interface Props {
  weather: WeatherData | null;
  settings?: any;
  forecast?: ForecastPoint[];
}

const WeatherDashboard: React.FC<Props> = ({ weather, settings, forecast }) => {
  if (!weather) return null;

  // Use forecast for today if available
  let maxTemp = weather.tempMax;
  let minTemp = weather.tempMin;
  if (forecast && forecast.length > 0) {
    // Try to find forecast for today
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const todayForecast = forecast.find(f => f.day === today);
    if (todayForecast) {
      maxTemp = todayForecast.tempMax;
      minTemp = todayForecast.tempMin;
    }
  }

  return (
    <div className="bg-white rounded-[2rem] border shadow-xl shadow-slate-200/50 overflow-hidden flex flex-col transition-all hover:shadow-2xl hover:shadow-blue-100/50">
      {/* Header Section */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-10 flex flex-col sm:flex-row items-center justify-between text-white relative">
        <div className="absolute top-4 left-4 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1">
          <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-bold uppercase tracking-wider">Live</span>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <img
            src={`https://openweathermap.org/img/wn/${weather.icon}@4x.png`}
            alt={weather.description}
            className="w-24 h-24 drop-shadow-2xl filter brightness-110"
          />
          <div>
            <h2 className="text-5xl font-black">{weather.temperature}°</h2>
            <p className="text-lg text-blue-100 capitalize font-semibold">{weather.description}</p>
            <p className="text-sm text-blue-200 mt-1">Feels like {weather.feelsLike}°</p>
          </div>
        </div>

        <div>
          <h3 className="text-2xl font-black flex items-center gap-2 mb-2">
            <MapPin className="w-6 h-6" />
            {weather.city}
          </h3>
          <p className="text-sm text-blue-200 font-bold uppercase tracking-widest">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="p-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-10">
          <WeatherDetail icon={<Droplets className="w-5 h-5" />} label="Humidity" value={`${weather.humidity}%`} />
          <WeatherDetail icon={<Wind className="w-5 h-5" />} label="Wind" value={`${weather.windSpeed} m/s`} />
          <WeatherDetail icon={<Gauge className="w-5 h-5" />} label="Pressure" value={`${weather.pressure} hPa`} />
          <WeatherDetail icon={<Eye className="w-5 h-5" />} label="Visibility" value={`${(weather.visibility || 0) / 1000} km`} />
        </div>

        {/* Min/Max Temps */}
        {/* Min/Max Temp removed by user request */}

        {/* Extra Features: render nothing if none enabled */}
        {(settings?.enable_sun_times || settings?.enable_uv || settings?.enable_aqi) ? (
          <>
            {settings?.enable_sun_times && ((weather.sunrise ?? 0) > 0 || (weather.sunset ?? 0) > 0) && (
              <div className="grid grid-cols-2 gap-4 mb-10 pb-10 border-b border-slate-100">
                {(weather.sunrise ?? 0) > 0 && (
                  <div className="flex items-center gap-3">
                    <Sun className="w-5 h-5 text-yellow-500" />
                    <div>
                      <p className="text-xs text-slate-600 font-semibold uppercase">Sunrise</p>
                      <p className="text-lg font-bold text-slate-900">{formatSunTime(weather.sunrise!, weather.timezone)}</p>
                    </div>
                  </div>
                )}
                {(weather.sunset ?? 0) > 0 && (
                  <div className="flex items-center gap-3">
                    <Sun className="w-5 h-5 text-orange-500" />
                    <div>
                      <p className="text-xs text-slate-600 font-semibold uppercase">Sunset</p>
                      <p className="text-lg font-bold text-slate-900">{formatSunTime(weather.sunset!, weather.timezone)}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
            {(settings?.enable_uv && (weather.uvIndex ?? 0) > 0) || (settings?.enable_aqi && (weather.aqi ?? 0) > 0) ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 pb-10 border-b border-slate-100">
                {settings?.enable_uv && (weather.uvIndex ?? 0) > 0 && (
                  <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                    <p className="text-xs text-slate-600 font-semibold uppercase">UV Index</p>
                    <p className="text-2xl font-black text-yellow-600">{weather.uvIndex}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {(weather.uvIndex ?? 0) > 8 ? '⚠️ Very High' : (weather.uvIndex ?? 0) > 6 ? '🔴 High' : (weather.uvIndex ?? 0) > 3 ? '🟡 Moderate' : '🟢 Low'}
                    </p>
                  </div>
                )}
                {settings?.enable_aqi && (weather.aqi ?? 0) > 0 && (
                  <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                    <p className="text-xs text-slate-600 font-semibold uppercase">Air Quality</p>
                    <p className="text-2xl font-black text-purple-600">{weather.aqiLevel || 'Good'}</p>
                    <p className="text-xs text-slate-500 mt-1">AQI: {weather.aqi}</p>
                  </div>
                )}
              </div>
            ) : null}
          </>
        ) : null}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-slate-500">
            <div className="bg-slate-100 p-2 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Update</p>
              <p className="text-xs font-bold text-slate-700">
                {new Date(weather.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border border-emerald-100">
            <CheckCircle className="w-4 h-4" />
            Verified Data
          </div>
        </div>
      </div>
    </div>
  );
};

const WeatherDetail: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="flex flex-col gap-3 group">
    <div className="text-blue-600 p-2 bg-blue-50 w-fit rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-all">{icon}</div>
    <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{label}</span>
    <span className="text-xl font-black text-slate-900">{value}</span>
  </div>
);

export default WeatherDashboard;
