

import { ForecastPoint, WeatherAnalysis } from '../types';

export const calculateAnalysis = (data: ForecastPoint[]): WeatherAnalysis => {
  if (data.length === 0) return { meanTemp: 0, maxTemp: 0, minTemp: 0, stdDev: 0, trend: 'stable' };

  const temps = data.map(d => d.temp);
  const sum = temps.reduce((a, b) => a + b, 0);
  const mean = sum / temps.length;

  const max = Math.max(...temps);
  const min = Math.min(...temps);

  // Standard Deviation Calculation
  const squareDiffs = temps.map(t => Math.pow(t - mean, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / temps.length;
  const stdDev = Math.sqrt(avgSquareDiff);

  // Simple Trend Analysis (Last point vs First point)
  const first = temps[0];
  const last = temps[temps.length - 1];
  let trend: 'rising' | 'falling' | 'stable' = 'stable';
  if (last > first + 1) trend = 'rising';
  else if (last < first - 1) trend = 'falling';

  return {
    meanTemp: Number(mean.toFixed(1)),
    maxTemp: Number(max.toFixed(1)),
    minTemp: Number(min.toFixed(1)),
    stdDev: Number(stdDev.toFixed(2)),
    trend
  };
};
