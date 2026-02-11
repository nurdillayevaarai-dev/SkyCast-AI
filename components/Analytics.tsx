
import React, { useMemo } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, TrendingUp, Activity } from 'lucide-react';
import { ForecastPoint } from '../types.ts';
import { calculateAnalysis } from '../utils/analyticsEngine.ts';

interface Props {
  forecast: ForecastPoint[];
  city: string;
}

const Analytics: React.FC<Props> = ({ forecast, city }) => {
  const analysis = useMemo(() => calculateAnalysis(forecast), [forecast]);

  const downloadReport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ city, analysis, forecast }));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", `skycast_report_${city}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">Climate Lab</h2>
          <p className="text-slate-500 font-medium">Mathematical modeling and visualization for {city}</p>
        </div>
        <button
          onClick={downloadReport}
          className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
        >
          <Download className="w-4 h-4" />
          Export Dataset
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard label="Mean Temperature" value={`${analysis.meanTemp}°C`} sub="Statistical Center" trend={analysis.trend} />
        <SummaryCard label="Volatility (Std Dev)" value={`${analysis.stdDev}`} sub="Variation Coefficient" />
        <SummaryCard label="Peak Thresholds" value={`${analysis.maxTemp}°C`} sub={`Min: ${analysis.minTemp}°C`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">

        <div className="bg-white p-8 rounded-[2rem] border shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-black text-slate-800 flex items-center gap-3">
              <TrendingUp className="text-blue-600 w-5 h-5" />
              Thermal Velocity
            </h3>
            <span className="text-[10px] bg-blue-50 text-blue-600 px-3 py-1 rounded-full uppercase font-black tracking-widest">Temporal Analysis</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecast}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 'bold'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 'bold'}} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: '800' }}
                />
                <Line type="monotone" dataKey="temp" stroke="#2563eb" strokeWidth={4} dot={{ r: 5, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2rem] border shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-black text-slate-800 flex items-center gap-3">
              <Activity className="text-indigo-600 w-5 h-5" />
              Humidity Saturations
            </h3>
            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full uppercase font-black tracking-widest">Saturation (%)</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecast}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 'bold'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 'bold'}} />
                <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="humidity" fill="#6366f1" radius={[8, 8, 8, 8]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: string; sub: string; trend?: string }> = ({ label, value, sub, trend }) => (
  <div className="bg-white p-8 rounded-[2rem] border shadow-sm transition-all hover:-translate-y-1">
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">{label}</p>
    <div className="flex items-end gap-2 mb-2">
      <h4 className="text-3xl font-black text-slate-900">{value}</h4>
      {trend && (
        <span className={`text-sm font-black mb-1.5 ${trend === 'rising' ? 'text-emerald-500' : trend === 'falling' ? 'text-rose-500' : 'text-blue-500'}`}>
          {trend === 'rising' ? '▲' : trend === 'falling' ? '▼' : '●'}
        </span>
      )}
    </div>
    <p className="text-xs font-bold text-slate-500">{sub}</p>
  </div>
);

export default Analytics;
