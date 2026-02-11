import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, MessageCircle, RefreshCw } from 'lucide-react';
import { Groq } from "groq-sdk";
import { WeatherData, ForecastPoint, AIInsight } from '../types';

interface Props {
  weather: WeatherData | null;
  forecast: ForecastPoint[];
}

const GeminiInsights: React.FC<Props> = ({ weather, forecast }) => {
  const [insight, setInsight] = useState<AIInsight | null>(null);
  const [loading, setLoading] = useState(false);
  const isRequesting = useRef(false);

  const generateInsight = async (force = false) => {
    if (!weather || isRequesting.current) return;

    // Кэширование, чтобы не тратить запросы при каждом переключении вкладок
    const cacheKey = `insight_${weather.city.toLowerCase()}`;
    const cached = sessionStorage.getItem(cacheKey);

    if (cached && !force) {
      setInsight(JSON.parse(cached));
      return;
    }

    setLoading(true);
    isRequesting.current = true;

    try {
      const groq = new Groq({
        apiKey: import.meta.env.VITE_GROQ_API_KEY,
        dangerouslyAllowBrowser: true
      });

      const prompt = `Analyze weather for ${weather.city}: ${weather.temperature}°C, ${weather.description}.
      Forecast for next hours: ${JSON.stringify(forecast.slice(0, 3))}.
      Return ONLY a JSON object with these fields:
      "summary" (climate summary),
      "healthImpact" (brief impact),
      "recommendations" (array of 3 strings),
      "climateTrend" (trend description).
      Everything in English.`;

      const response = await groq.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are a weather analyst. You must return only valid JSON."
          },
          { role: "user", content: prompt }
        ],
        model: "llama-3.3-70b-versatile", // Стабильная и быстрая модель
        response_format: { type: "json_object" } // Groq принудительно вернет JSON
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        const data = JSON.parse(content);
        sessionStorage.setItem(cacheKey, JSON.stringify(data));
        setInsight(data as AIInsight);
      }
    } catch (err: any) {
      console.error('Groq Insights Error:', err);
      // Обработка ошибки лимита
      if (err.message?.includes('429')) {
        setInsight({
          summary: "Groq API limit reached. Waiting for reset...",
          healthImpact: "N/A",
          recommendations: ["Check back in a minute", "Try manual refresh"],
          climateTrend: "N/A"
        });
      }
    } finally {
      setLoading(false);
      isRequesting.current = false;
    }
  };

  useEffect(() => {
    generateInsight();
  }, [weather?.city]);

  return (
    <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 rounded-[2rem] text-white shadow-2xl relative overflow-hidden h-full flex flex-col">
      <div className="absolute -top-12 -right-12 p-4 opacity-10">
        <Sparkles className="w-48 h-48 text-white" />
      </div>

      <div className="flex items-center justify-between mb-8 relative z-10">
        <h3 className="text-xl font-black flex items-center gap-3 tracking-tight">
          <div className="bg-white/20 p-2 rounded-xl">
            <MessageCircle className="w-5 h-5 text-white" />
          </div>
          Llama AI Insights
        </h3>
        <button onClick={() => generateInsight(true)} disabled={loading} className="p-2 hover:bg-white/20 rounded-xl transition-colors disabled:opacity-50">
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="flex-grow flex flex-col justify-center items-center text-center space-y-6">
          <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">Consulting Groq Llama...</p>
        </div>
      ) : insight ? (
        <div className="space-y-6 flex-grow relative z-10">
          <div className="bg-white/10 p-5 rounded-[1.5rem] border border-white/10 backdrop-blur-sm">
             <p className="text-sm text-blue-50 leading-loose font-medium">{insight.summary}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 backdrop-blur-sm">
              <span className="text-[9px] font-black text-blue-300 uppercase tracking-widest block mb-1">Health Impact</span>
              <p className="text-[11px] text-blue-50 leading-tight font-medium">{insight.healthImpact}</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 backdrop-blur-sm">
              <span className="text-[9px] font-black text-blue-300 uppercase tracking-widest block mb-1">Climate Trend</span>
              <p className="text-[11px] text-blue-50 leading-tight font-medium">{insight.climateTrend}</p>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-3 block">Recommendations</span>
            <ul className="space-y-3">
              {insight.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs text-blue-50 leading-relaxed font-medium">
                  <div className="w-1.5 h-1.5 bg-blue-300 rounded-full mt-1 shrink-0"></div>
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default GeminiInsights;