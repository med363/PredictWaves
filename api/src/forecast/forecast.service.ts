import { Injectable, ServiceUnavailableException } from '@nestjs/common';

const ELEVATED_WAVE_METRES = 2;

@Injectable()
export class ForecastService {
  async getForecast(latitude: number, longitude: number, name: string) {
    const url = new URL('https://marine-api.open-meteo.com/v1/marine');
    url.search = new URLSearchParams({
      latitude: String(latitude), longitude: String(longitude),
      hourly: 'wave_height,wave_period,wave_direction',
      timezone: 'auto', forecast_days: '10', timeformat: 'unixtime',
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

    const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: data.timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
    const hijriDate = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: data.timezone || 'UTC', day: 'numeric', month: 'long', year: 'numeric',
    });
    const dayBuckets = new Map<string, { peakWaveMetres: number; sumWaveMetres: number; hourCount: number }>();
    for (const hour of hours) {
      const dateParts = localDate.formatToParts(new Date(hour.time));
      const part = (type: string) => dateParts.find((entry) => entry.type === type)?.value || '';
      const dateKey = part('year') + '-' + part('month') + '-' + part('day');
      const bucket = dayBuckets.get(dateKey) || { peakWaveMetres: 0, sumWaveMetres: 0, hourCount: 0 };
      bucket.peakWaveMetres = Math.max(bucket.peakWaveMetres, hour.waveHeight as number);
      bucket.sumWaveMetres += hour.waveHeight as number;
      bucket.hourCount++;
      dayBuckets.set(dateKey, bucket);
    }
    const swimOutlook = Array.from(dayBuckets, ([date, bucket]) => {
      const parts = hijriDate.formatToParts(new Date(date + 'T12:00:00Z'));
      const hijriPart = (type: string) => parts.find((entry) => entry.type === type)?.value || '';
      const hijriDay = Number(hijriPart('day'));
      // The user's rule: Hijri day 1 is day 6 in a 10-good/5-not cycle.
      const cycleDay = ((hijriDay - 1 + 5) % 15) + 1;
      return {
        date, hijriDay, hijriMonth: hijriPart('month'), hijriYear: hijriPart('year'),
        cycleDay, calendarSwimDay: cycleDay <= 10,
        peakWaveMetres: bucket.peakWaveMetres,
        averageWaveMetres: bucket.sumWaveMetres / bucket.hourCount,
      };
    }).slice(0, 10);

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
      thresholdMetres: ELEVATED_WAVE_METRES, source: 'Open-Meteo Marine', hours, riskWindows, swimOutlook,
      guidance: 'Hijri swim labels follow your 10-good/5-not cycle rule and are not a safety assessment. Check wave forecasts, local beach flags and official warnings.',
    };
  }
}
