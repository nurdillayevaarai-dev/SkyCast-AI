import React, { useState, useEffect, useCallback } from 'react';
import { Cloud, Search, AlertCircle, Star, Trash2, LogOut, Moon, Sun } from 'lucide-react';
import WeatherDashboard from './components/WeatherDashboard';
import Analytics from './components/Analytics';
import WeatherAssistant from './components/WeatherAssistant';
import SearchHistory from './components/SearchHistory';
import AccountPanel from './components/AccountPanel';
import AlertPanel from './components/AlertPanel';
import CycloneMap from './components/CycloneMap';
import GeminiInsights from './components/GeminiInsights';
import { WeatherData, ForecastPoint } from './types';
import { useAuth } from './context/AuthContext';
import { fetchWeatherData, getForecast } from './utils/weatherApi';

const App: React.FC = () => {
  const { token, email, logout, isLoggedIn } = useAuth();
  const [city, setCity] = useState('London');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<ForecastPoint[]>([]);
  const [history, setHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem('skycast_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('skycast_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'map' | 'account'>('dashboard');
  const [userSettings, setUserSettings] = useState<any>(null);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => { localStorage.setItem('skycast_history', JSON.stringify(history)); }, [history]);
  useEffect(() => { localStorage.setItem('skycast_favorites', JSON.stringify(favorites)); }, [favorites]);

  const API_BASE = (import.meta as any).env.VITE_API_BASE || 'http://127.0.0.1:5000';

  // Apply theme to document
  useEffect(() => {
    if (userSettings?.theme) {
      localStorage.setItem('skycast_theme', userSettings.theme);
    }
    
    if (userSettings?.theme === 'dark') {
      document.documentElement.style.backgroundColor = '#0f172a';
      document.body.style.backgroundColor = '#0f172a';
    } else {
      document.documentElement.style.backgroundColor = '#f8fafc';
      document.body.style.backgroundColor = '#f8fafc';
    }
  }, [userSettings?.theme]);

  const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const handleSearch = useCallback(async (searchCity: string) => {
    if (!searchCity.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const units = (userSettings?.units_temp || 'c') === 'f' ? 'imperial' : 'metric';
      
      const weatherData = await fetchWeatherData(searchCity, units);
      const forecastData = await getForecast(searchCity, units);

      setWeather(weatherData);
      setForecast(forecastData.slice(0, 7));
      setCity(weatherData.city);
      setSearchInput('');
      setHistory(prev => Array.from(new Set([weatherData.city, ...prev])).slice(0, 10));

      try {
        await fetch(`${API_BASE}/api/log_search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({
            city: weatherData.city,
            temp: weatherData.temperature,
            desc: weatherData.description,
            humidity: weatherData.humidity,
            wind_speed: weatherData.windSpeed,
          })
        });
      } catch (e) {
        // ignore logging errors
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error fetching weather data');
    } finally {
      setLoading(false);
    }
  }, [API_BASE, authHeaders]);

  // Load user settings on mount
  useEffect(() => {
    (async () => {
      try {
        const savedTheme = localStorage.getItem('skycast_theme');
        const defaultSettings = {
          default_city: 'London',
          units_temp: 'c' as const,
          units_wind: 'mps' as const,
          units_precip: 'mm' as const,
          theme: savedTheme || 'light',
          language: 'en',
          enable_sun_times: 0,
          enable_uv: 0,
          enable_aqi: 0,
          enable_severe_alerts: 0,
          compare_city: '',
          thermal_velocity_enabled: 0,
          thermal_velocity_param: 0,
        };
        
        setUserSettings(defaultSettings);
        
        if (token) {
          try {
            const s = await fetch(`${API_BASE}/api/user/settings`, {
              headers: authHeaders,
            }).then(r => r.json());
            
            if (s) {
              setUserSettings(s);
            }
          } catch (e) {
            console.error("Failed to load settings from backend:", e);
          }
        }
      } catch (e) {
        console.error("Failed to load settings:", e);
      }
    })();
  }, []);

  // Load default city when settings are ready
  useEffect(() => {
    if (userSettings?.default_city) {
      handleSearch(userSettings.default_city);
    }
  }, []);

  // When settings saved in AccountPanel, reload them
  const handleSettingsUpdate = useCallback(() => {
    const reloadSettings = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay for backend
        
        const s = await fetch(`${API_BASE}/api/user/settings`, {
          headers: authHeaders,
        }).then(r => r.json());
        
        if (s) {
          console.log("✅ Settings updated in App:", s);
          setUserSettings(s);
          setActiveTab('dashboard');
        }
      } catch (e) {
        console.error("Failed to reload settings:", e);
      }
    };
    
    reloadSettings();
  }, [API_BASE, authHeaders]);

  const toggleFavorite = (cityName: string) => {
    setFavorites(prev =>
      prev.includes(cityName) ? prev.filter(c => c !== cityName) : [...prev, cityName]
    );
  };

  const bgClass = userSettings?.theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900';
  const headerBgClass = userSettings?.theme === 'dark' ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-b';
  const cardBgClass = userSettings?.theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200';
  const textSecondaryClass = userSettings?.theme === 'dark' ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className={`min-h-screen flex flex-col ${bgClass}`} style={{ minHeight: '100vh' }}>
      <header className={`${headerBgClass} backdrop-blur-md sticky top-0 z-50`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg shadow-lg">
              <Cloud className="text-white w-6 h-6" />
            </div>
            <h1 className={`text-xl font-bold tracking-tight ${userSettings?.theme === 'dark' ? 'text-white' : 'bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent'}`}>
              SkyCast Llama AI
            </h1>
          </div>
          <nav className="hidden md:flex items-center space-x-6">
            <button onClick={() => setActiveTab('dashboard')} className={`text-sm font-semibold ${activeTab === 'dashboard' ? 'text-blue-600' : textSecondaryClass}`}>Dashboard</button>
            <button onClick={() => setActiveTab('analytics')} className={`text-sm font-semibold ${activeTab === 'analytics' ? 'text-blue-600' : textSecondaryClass}`}>Analytics</button>
            <button onClick={() => setActiveTab('account')} className={`text-sm font-semibold ${activeTab === 'account' ? 'text-blue-600' : textSecondaryClass}`}>Account</button>
            <button onClick={() => setActiveTab('map')} className={`text-sm font-semibold ${activeTab === 'map' ? 'text-blue-600' : textSecondaryClass}`}>Cyclone Map</button>
            
            <button
              onClick={() => {
                const newTheme = userSettings?.theme === 'dark' ? 'light' : 'dark';
                setUserSettings({ ...userSettings, theme: newTheme });
                localStorage.setItem('skycast_theme', newTheme);
              }}
              className={`p-2 rounded-lg transition ${userSettings?.theme === 'dark' ? 'bg-yellow-500 hover:bg-yellow-600 text-slate-900' : 'bg-slate-700 hover:bg-slate-800 text-yellow-300'}`}
              title={userSettings?.theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            >
              {userSettings?.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3 space-y-6">
            {isLoggedIn && (
              <div className={`rounded-2xl shadow-sm border p-5 ${cardBgClass}`}>
                <div className={`text-[10px] font-bold uppercase tracking-widest mb-3 block ${userSettings?.theme === 'dark' ? 'text-slate-300' : 'text-slate-400'}`}>
                  User Profile
                </div>
                <div className={`${userSettings?.theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}`}>
                  <p className="font-semibold text-sm">{email}</p>
                </div>
                <button
                  onClick={logout}
                  className={`w-full mt-3 flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-semibold transition ${userSettings?.theme === 'dark' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-red-500 hover:bg-red-600 text-white'}`}
                >
                  <LogOut size={16} /> Logout
                </button>
              </div>
            )}

            <div className={`rounded-2xl shadow-sm border p-5 ${cardBgClass}`}>
              <label className={`text-[10px] font-bold uppercase tracking-widest mb-3 block ${userSettings?.theme === 'dark' ? 'text-slate-300' : 'text-slate-400'}`}>Search City</label>
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${textSecondaryClass}`} />
                <input
                  type="text"
                  placeholder="Enter city..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm transition-all ${userSettings?.theme === 'dark' ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch(searchInput)}
                />
              </div>
              {error && <p className="mt-2 text-rose-500 text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3"/> {error}</p>}
            </div>

            {favorites.length > 0 && (
              <div className={`rounded-2xl shadow-sm border p-5 ${cardBgClass}`}>
                <h3 className={`text-[10px] font-bold uppercase tracking-widest mb-4 flex items-center gap-2 ${userSettings?.theme === 'dark' ? 'text-slate-300' : 'text-slate-400'}`}>
                  <Star className="w-3 h-3 text-amber-500 fill-current" /> Favorites
                </h3>
                <div className="space-y-2">
                  {favorites.map(fav => (
                    <div key={fav} className="flex items-center justify-between group">
                      <button onClick={() => handleSearch(fav)} className={`text-xs font-bold ${userSettings?.theme === 'dark' ? 'text-slate-200 hover:text-blue-400' : 'text-slate-700 hover:text-blue-600'}`}>{fav}</button>
                      <button onClick={() => toggleFavorite(fav)} className={`opacity-0 group-hover:opacity-100 ${userSettings?.theme === 'dark' ? 'text-slate-500 hover:text-rose-400' : 'text-slate-300 hover:text-rose-500'}`}><Trash2 className="w-3 h-3"/></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <SearchHistory items={history} onSelect={handleSearch} />
          </aside>

          <div className="lg:col-span-9 space-y-8">
            {activeTab === 'dashboard' && (
              <>
                {loading ? (
                  <div className={`h-64 rounded-3xl animate-pulse flex items-center justify-center border ${cardBgClass}`}>
                    <p className={`font-bold uppercase tracking-widest text-xs ${textSecondaryClass}`}>Loading weather data...</p>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <WeatherDashboard weather={weather} settings={userSettings} forecast={forecast} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <GeminiInsights weather={weather} forecast={forecast} />
                      <WeatherAssistant weather={weather} forecast={forecast} />
                    </div>
                  </>
                )}
              </>
            )}
            {activeTab === 'analytics' && <Analytics forecast={forecast} city={city} />}
            {activeTab === 'account' && <AccountPanel onSettingsSaved={handleSettingsUpdate} />}
            {activeTab === 'map' && <CycloneMap city={city} lat={weather?.lat} lon={weather?.lon} />}
          </div>
        </div>
      </main>

      <AlertPanel weather={weather} settings={userSettings} />
    </div>
  );
};

export default App;
