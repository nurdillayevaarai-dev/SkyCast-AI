import { WeatherData, ForecastPoint } from '../types';

const OPENWEATHER_KEY = (import.meta as any).env.VITE_OPENWEATHER_KEY || '';

export const fetchWeatherData = async (
  city: string,
  units: 'metric' | 'imperial' = 'metric'
): Promise<WeatherData> => {
  try {
    // Current weather
    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${OPENWEATHER_KEY}&units=${units}`
    );
    if (!weatherRes.ok) throw new Error(`Weather API error: ${weatherRes.status}`);
    const weatherData = await weatherRes.json();

    // UV Index
    let uvIndex = 0;
    if (weatherData.coord) {
      try {
        const uvRes = await fetch(
          `https://api.openweathermap.org/data/2.5/uvi?lat=${weatherData.coord.lat}&lon=${weatherData.coord.lon}&appid=${OPENWEATHER_KEY}`
        );
        if (uvRes.ok) {
          const uvData = await uvRes.json();
          uvIndex = uvData.value || 0;
        }
      } catch (e) {
        console.warn('UV Index fetch failed:', e);
      }
    }

    // Air Quality (AQI)
    let aqi = 0;
    let aqiLevel = 'Good';
    if (weatherData.coord) {
      try {
        const aqiRes = await fetch(
          `https://api.openweathermap.org/data/2.5/air_pollution?lat=${weatherData.coord.lat}&lon=${weatherData.coord.lon}&appid=${OPENWEATHER_KEY}`
        );
        if (aqiRes.ok) {
          const aqiData = await aqiRes.json();
          aqi = aqiData.list[0]?.main?.aqi || 0;
          const aqiLevels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
          aqiLevel = aqiLevels[aqi - 1] || 'Good';
        }
      } catch (e) {
        console.warn('AQI fetch failed:', e);
      }
    }

    return {
      city: weatherData.name || city,
      temperature: Math.round(weatherData.main.temp),
      description: weatherData.weather[0].main,
      humidity: weatherData.main.humidity,
      windSpeed: Math.round(weatherData.wind.speed * 10) / 10,
      pressure: weatherData.main.pressure,
      timestamp: new Date().toISOString(),
      icon: weatherData.weather[0].icon,
      lat: weatherData.coord.lat,
      lon: weatherData.coord.lon,
      sunrise: weatherData.sys.sunrise,
      sunset: weatherData.sys.sunset,
      timezone: weatherData.timezone,
      uvIndex,
      aqi,
      aqiLevel,
      feelsLike: Math.round(weatherData.main.feels_like),
      tempMax: Math.round(weatherData.main.temp_max),
      tempMin: Math.round(weatherData.main.temp_min),
      visibility: weatherData.visibility,
      cloudiness: weatherData.clouds.all,
    };
  } catch (error) {
    console.error('fetchWeatherData error:', error);
    throw error;
  }
};

export const getForecast = async (
  city: string,
  units: 'metric' | 'imperial' = 'metric'
): Promise<ForecastPoint[]> => {
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${OPENWEATHER_KEY}&units=${units}`
    );
    if (!res.ok) throw new Error(`Forecast API error: ${res.status}`);
    const data = await res.json();

    // Группируем все точки по дате
    const grouped: { [key: string]: any[] } = {};
    data.list.forEach((f: any) => {
      const date = new Date(f.dt * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(f);
    });

    // Для каждого дня ищем экстремумы
    return Object.entries(grouped).map(([date, arr]: [string, any[]]) => {
      let tempMax = -Infinity;
      let tempMin = Infinity;
      let temp = 0;
      let humidity = 0;
      let precipitation = 0;
      arr.forEach(f => {
        if (f.main.temp_max > tempMax) tempMax = f.main.temp_max;
        if (f.main.temp_min < tempMin) tempMin = f.main.temp_min;
        temp += f.main.temp;
        humidity += f.main.humidity;
        precipitation += f.rain?.['3h'] || 0;
      });
      temp = temp / arr.length;
      humidity = humidity / arr.length;
      return {
        day: date,
        temp: Math.round(temp),
        humidity: Math.round(humidity),
        precipitation,
        tempMax: Math.round(tempMax),
        tempMin: Math.round(tempMin),
      };
    });
  } catch (error) {
    console.error('getForecast error:', error);
    throw error;
  }
};

// Thermal Velocity calculation
export const calculateThermalVelocity = (
  temperature: number,
  humidity: number,
  param: number = 1
): number => {
  // Formula: TV = temperature * humidity * param / 100
  const thermalVelocity = (temperature * humidity * param) / 100;
  return Math.round(thermalVelocity * 100) / 100;
};

// Get sunrise/sunset times - format in local timezone
export const formatSunTime = (timestamp: number | undefined, timezone?: number): string => {
  if (!timestamp) return 'N/A';
  // OpenWeatherMap gives UTC timestamp, timezone is offset in seconds from UTC
  // We want to show local time for the city, not user's browser
  const utc = timestamp * 1000;
  const local = timezone !== undefined ? utc + timezone * 1000 : utc;
  const date = new Date(local);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC', // force UTC so offset math is correct
  });
};
