import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, User, Bot, Loader2 } from 'lucide-react';
import { Groq } from "groq-sdk"; // Импортируем Groq вместо Google
import { WeatherData, ForecastPoint, ChatMessage } from '../types';

interface Props {
  weather: WeatherData | null;
  forecast: ForecastPoint[];
}

const WeatherAssistant: React.FC<Props> = ({ weather, forecast }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Начальное сообщение при загрузке погоды
  useEffect(() => {
    if (weather) {
      setMessages([{
        role: 'model', // В UI оставляем 'model', но для API Groq будем менять на 'assistant'
        text: `Hello! I'm your SkyCast AI Assistant. Current weather in ${weather.city}: ${Math.round(weather.temperature)}°C, ${weather.description}. How can I help you today?`
      }]);
    }
  }, [weather?.city]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  const handleSend = async (customText?: string) => {
    const textToSend = customText || input;
    if (!textToSend.trim() || !weather || isTyping) return;

    const userMessage: ChatMessage = { role: 'user', text: textToSend };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const groq = new Groq({
        apiKey: (import.meta as any).env.VITE_GROQ_API_KEY,
        dangerouslyAllowBrowser: true
      });

      const response = await groq.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `You are a professional weather consultant for SkyCast AI.
            Current Context: City: ${weather.city}, Temp: ${weather.temperature}°C, Condition: ${weather.description},
            Humidity: ${weather.humidity}%, Wind: ${weather.windSpeed}m/s.
            Forecast: ${JSON.stringify(forecast.slice(0, 3))}.
            Instruction: Be concise, helpful, and scientific. Always respond in English.`
          },
          // Маппинг истории сообщений под формат Groq
          ...messages.slice(-6).map(m => ({
            role: m.role === 'user' ? 'user' as const : 'assistant' as const,
            content: m.text,
          })),
          { role: "user", content: textToSend }
        ],
        model: "llama-3.3-70b-versatile",
        temperature: 0.6,
      });

      const modelText = response.choices[0]?.message?.content || "I couldn't process that. Please try again.";

      setMessages(prev => [...prev, { role: 'model', text: modelText }]);
    } catch (err: any) {
      console.error('Groq Assistant Error:', err);

      let errorMsg = "⚠️ Sorry, I'm having trouble connecting to the AI service.";
      if (err.message?.includes('429')) {
        errorMsg = "😔 API limit reached. Please wait a minute before trying again.";
      }

      setMessages(prev => [...prev, { role: 'model', text: errorMsg }]);
    } finally {
      setIsTyping(false);
    }
  };

  const suggestions = [
    "What should I wear?",
    "Outdoor sports today?",
    "Explain the humidity",
    "Weekend forecast summary"
  ];

  return (
    <div className="bg-white rounded-[2rem] border shadow-xl flex flex-col h-[500px] overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 p-5 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-black tracking-tight">Weather AI Bot</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
               Llama 3 Powered • {weather?.city || 'Scanning...'}
            </p>
          </div>
        </div>
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
      </div>

      {/* Messages Window */}
      <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-4 bg-slate-50/30">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center shadow-sm ${
                m.role === 'user' ? 'bg-blue-600' : 'bg-white border text-blue-600'
              }`}>
                {m.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`p-4 rounded-[1.2rem] text-sm leading-relaxed shadow-sm ${
                m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-700 border rounded-tl-none'
              }`}>
                {m.text}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AI is thinking...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => handleSend(s)}
              className="whitespace-nowrap px-4 py-2 bg-slate-50 hover:bg-blue-50 hover:text-blue-600 border border-slate-200 rounded-full text-[10px] font-bold text-slate-500 transition-all"
            >
              {s}
            </button>
          ))}
        </div>
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about your plans..."
            className="w-full pl-5 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm transition-all"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isTyping}
            className="absolute right-2 top-2 p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-slate-300 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default WeatherAssistant;