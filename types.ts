
export interface WeatherData {
  city: string;
  temperature: number;
  description: string;
  humidity: number;
  windSpeed: number;
  pressure: number;
  timestamp: string;
  icon: string;
  lat?: number;
  lon?: number;
  sunrise?: number;
  sunset?: number;
  timezone?: number;
  uvIndex?: number;
  aqi?: number;
  aqiLevel?: string;
  feelsLike?: number;
  tempMax?: number;
  tempMin?: number;
  visibility?: number;
  cloudiness?: number;
}

export interface ForecastPoint {
  day: string;
  temp: number;
  humidity: number;
  precipitation: number;
  tempMax?: number;
  tempMin?: number;
}

export interface WeatherAnalysis {
  meanTemp: number;
  maxTemp: number;
  minTemp: number;
  stdDev: number;
  trend: 'rising' | 'falling' | 'stable';
}

export interface AIInsight {
  summary: string;
  healthImpact: string;
  recommendations: string[];
  climateTrend: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface WeatherAlert {
  id: string;
  type: 'cold' | 'hot' | 'wind' | 'rain' | 'uv' | 'aqi';
  city: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: number;
  dismissed: boolean;
}
