import React, { useEffect, useMemo, useState } from "react";
import { Star, Bell, Settings, Download, Plus, Trash2, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import LoginPanel from "./LoginPanel";

const API_BASE = (import.meta as any).env?.VITE_API_BASE || "http://127.0.0.1:5000";

type UserSettings = {
  default_city: string;
  units_temp: "c" | "f";
  units_wind: "mps" | "kmh";
  units_precip: "mm" | "inch";
  theme: "light" | "dark";
  language: "en" | "ru";
  // Feature toggles / prefs
  enable_sun_times?: number; // 0/1
  enable_uv?: number;
  enable_aqi?: number;
  enable_severe_alerts?: number;
  // compare_city?: string; // removed
  thermal_velocity_enabled?: number;
  thermal_velocity_param?: number;
};

type SavedLocation = {
  id: number;
  label: string;
  city: string;
  lat?: number | null;
  lon?: number | null;
  sort_order: number;
  created_at: string;
};

type AlertRule = {
  id: number;
  label: string;
  city: string;
  rule_type: "wind_gt" | "temp_lt" | "temp_gt" | "precip_gt" | "risk_high";
  threshold?: number | null;
  is_enabled: number;
  created_at: string;
};

const defaultSettings: UserSettings = {
  default_city: "London",
  units_temp: "c",
  units_wind: "mps",
  units_precip: "mm",
  theme: "light",
  language: "en",
  enable_sun_times: 0,
  enable_uv: 0,
  enable_aqi: 0,
  enable_severe_alerts: 0,
  // compare_city: "", // removed
  thermal_velocity_enabled: 0,
  thermal_velocity_param: 0,
};

export default function AccountPanel({ onSettingsSaved }: { onSettingsSaved?: () => void } = {}) {
  const { token, isLoggedIn, email } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [locations, setLocations] = useState<SavedLocation[]>([]);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string>("");
  const [userData, setUserData] = useState<any>(null);

  const plotUrl = useMemo(() => `${API_BASE}/api/analytics/plot/my_week?ts=${Date.now()}`, []);

  const authHeaders = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const fetchAll = async () => {
    setLoading(true);
    setMsg("");
    try {
      console.log("Fetching account data...");
      
      // Get user info
      const uRes = await fetch(`${API_BASE}/api/auth/me`, {
        headers: authHeaders,
      });
      console.log("User info response:", uRes.status);
      if (uRes.ok) {
        const u = await uRes.json();
        console.log("User data:", u);
        setUserData(u.user);
      }

      const sRes = await fetch(`${API_BASE}/api/user/settings`, {
        headers: authHeaders,
      });
      console.log("Settings response:", sRes.status);
      if (sRes.ok) {
        const s = await sRes.json();
        console.log("Settings data:", s);
        setSettings({ ...defaultSettings, ...(s || {}) });
      }

      const locRes = await fetch(`${API_BASE}/api/user/locations`, {
        headers: authHeaders,
      });
      console.log("Locations response:", locRes.status);
      if (locRes.ok) {
        const loc = await locRes.json();
        console.log("Locations data:", loc);
        setLocations(loc || []);
      }

      const alRes = await fetch(`${API_BASE}/api/user/alerts`, {
        headers: authHeaders,
      });
      console.log("Alerts response:", alRes.status);
      if (alRes.ok) {
        const al = await alRes.json();
        console.log("Alerts data:", al);
        setAlerts(al || []);
      }
      
      console.log("Account data loaded successfully");
    } catch (e: any) {
      console.error("Account fetch error:", e);
      setMsg(e?.message || "Failed to load account data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, [token]);

  const saveSettings = async () => {
    setMsg("");
    console.log("Saving settings:", settings);
    try {
      const saveData: any = {
        default_city: settings.default_city || "Moscow",
        units_wind: settings.units_wind || "mps",
        units_precip: settings.units_precip || "mm",
        theme: settings.theme || "light",
        language: settings.language || "en",
            enable_sun_times: settings.enable_sun_times ? 1 : 0,
            enable_uv: settings.enable_uv ? 1 : 0,
            enable_aqi: settings.enable_aqi ? 1 : 0,
            enable_severe_alerts: settings.enable_severe_alerts ? 1 : 0,
            // compare_city removed
            thermal_velocity_enabled: settings.thermal_velocity_enabled ? 1 : 0,
            thermal_velocity_param: settings.thermal_velocity_param || 0,
          };
      
      console.log("Sending to /api/user/settings:", saveData);
      const res = await fetch(`${API_BASE}/api/user/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(saveData),
      });
      
      console.log("Save response status:", res.status);
      const resData = await res.json();
      console.log("Save response data:", resData);
      
      if (!res.ok) {
        throw new Error(resData?.error || "Save failed");
      }
      
      setMsg("✅ Settings saved!");
      
      // Notify App.tsx to reload weather with new settings
      if (onSettingsSaved) {
        setTimeout(() => onSettingsSaved(), 500);
      }
    } catch (e: any) {
      console.error("Save settings error:", e);
      setMsg(`❌ ${e?.message || "Save failed"}`);
    }
  };

  const addLocation = async () => {
    const city = prompt("City name?");
    if (!city) return;
    const label = prompt("Label (optional, e.g., Home/Uni)?") || "";
    const res = await fetch(`${API_BASE}/api/user/locations`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ city, label }),
    });
    if (res.ok) fetchAll();
  };

  const deleteLocation = async (id: number) => {
    const res = await fetch(`${API_BASE}/api/user/locations/${id}`, { 
      method: "DELETE",
      headers: authHeaders,
    });
    if (res.ok) fetchAll();
  };

  const addAlert = async () => {
    const rule_type = prompt("Rule type: wind_gt | temp_lt | temp_gt | precip_gt | risk_high", "wind_gt") as any;
    if (!rule_type) return;
    const city = prompt("City (optional, empty = any)", "") || "";
    const label = prompt("Label (optional)", "") || "";
    const thresholdStr = prompt("Threshold (number, optional)", "");
    const threshold = thresholdStr ? Number(thresholdStr) : null;

    const res = await fetch(`${API_BASE}/api/user/alerts`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ rule_type, city, label, threshold, is_enabled: true }),
    });
    if (res.ok) fetchAll();
  };

  const toggleAlert = async (a: AlertRule) => {
    const res = await fetch(`${API_BASE}/api/user/alerts/${a.id}`, {
      method: "PUT",
      headers: authHeaders,
      body: JSON.stringify({ is_enabled: a.is_enabled ? 0 : 1 }),
    });
    if (res.ok) fetchAll();
  };

  const deleteAlert = async (id: number) => {
    const res = await fetch(`${API_BASE}/api/user/alerts/${id}`, { 
      method: "DELETE",
      headers: authHeaders,
    });
    if (res.ok) fetchAll();
  };

  return (
    <>
      {!isLoggedIn && (
        <div className="space-y-6">
          <LoginPanel />
        </div>
      )}

      {isLoggedIn && (
    <div className="rounded-2xl shadow-lg p-6 space-y-6" style={{
      backgroundColor: settings?.theme === 'dark' ? '#1e293b' : '#ffffff',
      color: settings?.theme === 'dark' ? '#f1f5f9' : '#1e293b'
    }}>
      <div className="flex items-center gap-2">
        <Settings className="text-blue-600" />
        <h2 className="text-xl font-bold">My Account</h2>
        {loading && <span className="text-sm" style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#9ca3af'}}>Loading...</span>}
      </div>

      {msg && <div className="text-sm p-3 rounded-lg" style={{backgroundColor: settings?.theme === 'dark' ? '#334155' : '#f1f5f9'}}>{msg}</div>}

      {userData && (
        <section style={{borderBottom: `1px solid ${settings?.theme === 'dark' ? '#475569' : '#e2e8f0'}`}} className="pb-4">
          <h3 className="font-semibold mb-3">Account Information</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <User size={16} style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#64748b'}} />
              <span className="text-sm"><strong>Name:</strong> {userData.name || 'Not set'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail size={16} style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#64748b'}} />
              <span className="text-sm"><strong>Email:</strong> {userData.email}</span>
            </div>
            <div className="text-xs" style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#64748b'}}>
              <strong>Created:</strong> {new Date(userData.created_at).toLocaleDateString()}
            </div>
          </div>
        </section>
      )}
      {/* Search city input and recent queries removed from AccountPanel. Only in Dashboard now. */}

      <section className="space-y-3">
        <h3 className="font-semibold">Profile & preferences</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-sm">
            Home City
            <input className="mt-1 w-full border rounded-lg p-2" style={{
              backgroundColor: settings?.theme === 'dark' ? '#334155' : '#ffffff',
              color: settings?.theme === 'dark' ? '#f1f5f9' : '#1e293b',
              borderColor: settings?.theme === 'dark' ? '#475569' : '#cbd5e1'
            }}
              value={settings.default_city}
              onChange={e => setSettings(s => ({ ...s, default_city: e.target.value }))}
            />
          </label>

          {/* Temperature units removed per user request */}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3">
          <div className="text-sm font-semibold">Extra features</div>
          <label className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">Sunrise & Sunset Times</div>
              <div className="text-xs text-slate-500">Show sunrise and sunset times for default city</div>
            </div>
            <input type="checkbox" checked={!!settings.enable_sun_times} onChange={e => setSettings(s => ({ ...s, enable_sun_times: e.target.checked ? 1 : 0 }))} />
          </label>

          <label className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">UV Index</div>
              <div className="text-xs text-slate-500">Show UV index and risk level</div>
            </div>
            <input type="checkbox" checked={!!settings.enable_uv} onChange={e => setSettings(s => ({ ...s, enable_uv: e.target.checked ? 1 : 0 }))} />
          </label>

          <label className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">Air Quality (AQI)</div>
              <div className="text-xs text-slate-500">Show current AQI for default city</div>
            </div>
            <input type="checkbox" checked={!!settings.enable_aqi} onChange={e => setSettings(s => ({ ...s, enable_aqi: e.target.checked ? 1 : 0 }))} />
          </label>

          <label className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">Severe Weather Alerts</div>
              <div className="text-xs text-slate-500">Enable receiving severe weather notifications</div>
            </div>
            <input type="checkbox" checked={!!settings.enable_severe_alerts} onChange={e => setSettings(s => ({ ...s, enable_severe_alerts: e.target.checked ? 1 : 0 }))} />
          </label>

          {/* Compare city removed */}
        </div>

        <button onClick={saveSettings} className="mt-3 px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700">
          💾 Save settings
        </button>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2"><Star className="text-yellow-500" size={18}/> Saved cities</h3>
        </div>

        <SavedCitiesForm 
          settings={settings}
          authHeaders={authHeaders}
          onLocationAdded={fetchAll}
        />

        <div className="space-y-2">
          {locations.length === 0 && <div className="text-sm" style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#64748b'}}>No saved cities yet. Add one above!</div>}
          {locations.map(l => (
            <div key={l.id} className="flex items-center justify-between border rounded-lg p-3" style={{borderColor: settings?.theme === 'dark' ? '#475569' : '#cbd5e1', backgroundColor: settings?.theme === 'dark' ? '#0f172a' : '#f8fafc'}}>
              <div>
                <div className="font-semibold">{l.label ? `${l.label}` : ''}</div>
                <div className="text-sm" style={{color: settings?.theme === 'dark' ? '#cbd5e1' : '#475569'}}>{l.city}</div>
                {l.lat && l.lon && <div className="text-xs" style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#64748b'}}>📍 {l.lat.toFixed(2)}, {l.lon.toFixed(2)}</div>}
              </div>
              <button onClick={() => deleteLocation(l.id)} className="hover:text-rose-500 transition" style={{color: settings?.theme === 'dark' ? '#94a3b8' : '#64748b'}}>
                <Trash2 size={18}/>
              </button>
            </div>
          ))}
        </div>
      </section>


    </div>
      )}
    </>
  );
}

// Component for saving cities
function SavedCitiesForm({ settings, authHeaders, onLocationAdded }: { settings: UserSettings; authHeaders: any; onLocationAdded: () => void }) {
  const [cityInput, setCityInput] = React.useState("");
  const [labelInput, setLabelInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState("");

  const handleAddCity = async () => {
    if (!cityInput.trim()) {
      setMessage("❌ Please enter city name");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      console.log("Adding city:", cityInput);
      
      // Get coordinates from OpenWeather API
      const geoRes = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${cityInput}&limit=1&appid=${(import.meta as any).env.VITE_OPENWEATHER_KEY}`);
      const geoData = await geoRes.json();
      console.log("Geo data:", geoData);

      if (!geoData || !geoData.length) {
        setMessage("❌ City not found");
        setLoading(false);
        return;
      }

      const { lat, lon, name } = geoData[0];
      console.log("Saving:", name, lat, lon);

      // Save location to backend
      const API_BASE = (import.meta as any).env?.VITE_API_BASE || "http://127.0.0.1:5000";
      const res = await fetch(`${API_BASE}/api/user/locations`, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({
          city: name,
          label: labelInput || name,
          lat,
          lon,
        }),
      });

      console.log("Response status:", res.status);
      const resData = await res.json();
      console.log("Response data:", resData);

      if (res.ok) {
        setMessage(`✅ ${name} saved!`);
        setCityInput("");
        setLabelInput("");
        onLocationAdded();
      } else {
        setMessage(`❌ ${resData?.error || "Save failed"}`);
      }
    } catch (e: any) {
      console.error("Error adding city:", e);
      setMessage(`❌ ${e?.message || "Error"}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-3" style={{borderColor: settings?.theme === 'dark' ? '#475569' : '#cbd5e1', backgroundColor: settings?.theme === 'dark' ? '#0f172a' : '#f8fafc'}}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          type="text"
          placeholder="City name (e.g., London)"
          value={cityInput}
          onChange={(e) => setCityInput(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleAddCity()}
          disabled={loading}
          className="border rounded-lg p-2 text-sm"
          style={{
            backgroundColor: settings?.theme === 'dark' ? '#1e293b' : '#ffffff',
            color: settings?.theme === 'dark' ? '#f1f5f9' : '#1e293b',
            borderColor: settings?.theme === 'dark' ? '#334155' : '#cbd5e1'
          }}
        />
        <input
          type="text"
          placeholder="Label (optional, e.g., work)"
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleAddCity()}
          disabled={loading}
          className="border rounded-lg p-2 text-sm"
          style={{
            backgroundColor: settings?.theme === 'dark' ? '#1e293b' : '#ffffff',
            color: settings?.theme === 'dark' ? '#f1f5f9' : '#1e293b',
            borderColor: settings?.theme === 'dark' ? '#334155' : '#cbd5e1'
          }}
        />
        <button
          onClick={handleAddCity}
          disabled={loading}
          className="font-semibold rounded-lg flex items-center justify-center gap-2 transition hover:opacity-90"
          style={{backgroundColor: loading ? '#64748b' : '#2563eb', color: 'white'}}
        >
          <Plus size={16}/> {loading ? "Saving..." : "Save City"}
        </button>
      </div>
      {message && <div className="text-sm p-2 rounded" style={{backgroundColor: settings?.theme === 'dark' ? '#334155' : '#f1f5f9'}}>{message}</div>}
    </div>
  );
}
