import React, { useState, useEffect } from 'react';
import { AlertCircle, Wind, Thermometer, Cloud, Eye, X } from 'lucide-react';
import { WeatherAlert, WeatherData } from '../types';

interface Props {
  weather: WeatherData | null;
  settings: any;
}

const AlertPanel: React.FC<Props> = ({ weather, settings }) => {
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);

  useEffect(() => {
    if (!weather) return;
    if (!settings?.enable_severe_alerts) {
      setAlerts([]);
      return;
    }
    const newAlerts: WeatherAlert[] = [];
    const tempUnit = settings?.units_temp === 'f' ? '°F' : '°C';

    // Cold alert
    if (weather.temperature < 5) {
      newAlerts.push({
        id: 'cold-' + Date.now(),
        type: 'cold',
        city: weather.city,
        severity: weather.temperature < 0 ? 'high' : 'medium',
        message: `❄️ It's cold (${weather.temperature}${tempUnit})! Dress warmly and don't forget your hat!`,
        timestamp: Date.now(),
        dismissed: false,
      });
    }

    // Hot alert
    if (weather.temperature > 30) {
      newAlerts.push({
        id: 'hot-' + Date.now(),
        type: 'hot',
        city: weather.city,
        severity: weather.temperature > 35 ? 'high' : 'medium',
        message: `🔥 Very hot (${weather.temperature}${tempUnit})! Stay hydrated and use sunscreen!`,
        timestamp: Date.now(),
        dismissed: false,
      });
    }

    // Wind alert
    if (weather.windSpeed > 10) {
      newAlerts.push({
        id: 'wind-' + Date.now(),
        type: 'wind',
        city: weather.city,
        severity: weather.windSpeed > 15 ? 'high' : 'medium',
        message: `💨 Strong wind (${weather.windSpeed} m/s)! Be careful outdoors!`,
        timestamp: Date.now(),
        dismissed: false,
      });
    }

    // High UV alert
    if (settings?.enable_uv && weather.uvIndex && weather.uvIndex > 6) {
      newAlerts.push({
        id: 'uv-' + Date.now(),
        type: 'uv',
        city: weather.city,
        severity: weather.uvIndex > 8 ? 'high' : 'medium',
        message: `☀️ High UV index (${weather.uvIndex})! Use sun protection!`,
        timestamp: Date.now(),
        dismissed: false,
      });
    }

    // Poor AQI alert
    if (settings?.enable_aqi && weather.aqi && weather.aqi >= 3) {
      newAlerts.push({
        id: 'aqi-' + Date.now(),
        type: 'aqi',
        city: weather.city,
        severity: weather.aqi >= 4 ? 'high' : 'medium',
        message: `💨 Poor air quality (${weather.aqiLevel})! Limit outdoor activities!`,
        timestamp: Date.now(),
        dismissed: false,
      });
    }

    setAlerts(newAlerts);
  }, [weather, settings]);

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'cold':
        return <Thermometer className="w-5 h-5 text-blue-500" />;
      case 'hot':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'wind':
        return <Wind className="w-5 h-5 text-cyan-500" />;
      case 'uv':
        return <Eye className="w-5 h-5 text-yellow-500" />;
      case 'aqi':
        return <Cloud className="w-5 h-5 text-gray-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-slate-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-50 border-red-200';
      case 'medium':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const dismissAlert = (id: string) => {
    setAlerts(alerts.map(a => (a.id === id ? { ...a, dismissed: true } : a)));
  };

  // Auto-dismiss alerts after 7 seconds
  useEffect(() => {
    if (!alerts.length) return;
    const timers = alerts.filter(a => !a.dismissed).map(a =>
      setTimeout(() => dismissAlert(a.id), 7000)
    );
    return () => timers.forEach(clearTimeout);
  }, [alerts]);

  const visibleAlerts = alerts.filter(a => !a.dismissed);

  if (visibleAlerts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 max-w-md space-y-2 max-h-96 overflow-y-auto z-50">
      {visibleAlerts.map(alert => (
        <div
          key={alert.id}
          className={`rounded-lg border-l-4 p-4 shadow-lg backdrop-blur-sm ${getSeverityColor(alert.severity)}`}
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{getAlertIcon(alert.type)}</div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-900">{alert.message}</p>
            </div>
            <button
              onClick={() => dismissAlert(alert.id)}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AlertPanel;
