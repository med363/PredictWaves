import { Injectable, ServiceUnavailableException } from '@nestjs/common';

@Injectable()
export class LocationsService {
  async search(query: string) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.search = new URLSearchParams({ name: query, count: '8', language: 'en', format: 'json' }).toString();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('Geocoding provider error');
      const data: any = await response.json();
      return (data.results || []).map((item: any) => ({
        id: `${item.id}`, name: item.name, admin1: item.admin1 || '', country: item.country || '',
        latitude: item.latitude, longitude: item.longitude,
      }));
    } catch {
      throw new ServiceUnavailableException('Location search is temporarily unavailable.');
    }
  }
}
