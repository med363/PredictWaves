import { Injectable, ServiceUnavailableException } from '@nestjs/common';

const ELEVATED_WAVE_METRES = 2;

@Injectable()
export class ForecastService {
  async getForecast(latitude: number, longitude: number, name: string) {
    const url = new URL('https://marine-api.open-meteo.com/v1/marine');
    url.search = new URLSearchParams({
      latitude: String(latitude), longitude: String(longitude),
      hourly: 'wave_height,wave_period,wave_direction',
      timezone: 'auto', forecast_days: '7', timeformat: 'unixtime',
    }).toString();

    let data: any;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error(`Marine provider returned ${response.status}`);
      data = await response.json();
    } catch {
      throw new ServiceUnavailableException('Marine forecast is temporarily unavailable. Please try again shortly.');
    }

    const times: string[] = data.hourly?.time || [];
    const heights: (number | null)[] = data.hourly?.wave_height || [];
    const periods: (number | null)[] = data.hourly?.wave_period || [];
    const directions: (number | null)[] = data.hourly?.wave_direction || [];
    const hours = times.map((time, i) => ({
      time: new Date(Number(time) * 1000).toISOString(), waveHeight: heights[i] ?? null, wavePeriod: periods[i] ?? null, waveDirection: directions[i] ?? null,
      elevated: typeof heights[i] === 'number' && heights[i] >= ELEVATED_WAVE_METRES,
    })).filter((hour) => hour.waveHeight !== null);

    const riskWindows: { startsAt: string; endsAt: string; durationHours: number; peakHeight: number }[] = [];
    for (let i = 0; i < hours.length;) {
      if (!hours[i].elevated) { i++; continue; }
      const start = i;
      let peakHeight = hours[i].waveHeight as number;
      while (i < hours.length && hours[i].elevated) {
        peakHeight = Math.max(peakHeight, hours[i].waveHeight as number);
        i++;
      }
      riskWindows.push({ startsAt: hours[start].time, endsAt: hours[i - 1].time, durationHours: i - start, peakHeight });
    }

    return {
      location: { name, latitude, longitude }, timezone: data.timezone || 'UTC', updatedAt: new Date().toISOString(),
      thresholdMetres: ELEVATED_WAVE_METRES, source: 'Open-Meteo Marine', hours, riskWindows,
      guidance: 'Forecasts are estimates. Check local beach flags and official warnings before entering the water.',
    };
  }
}
