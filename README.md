# SeaSafe

SeaSafe is a coastal wave-awareness app. Choose a beach by name to see a 10-day marine forecast, hourly wave conditions, elevated-wave timing, and a 10-day Hijri-cycle swim calendar.

The swim calendar applies the requested cycle: Hijri day 1 is cycle day 6; cycle days 1–10 are labeled “Perfect,” and days 11–15 “Not perfect,” repeating every 15 cycle days. Hijri dates are estimates and may differ from locally observed month starts. This calendar label is not a safety assessment; review wave conditions and local beach warnings.

## Projects

- `api/`: NestJS REST API; location search and marine forecast aggregation.
- `mobile/`: Expo React Native app for iOS and Android.

## Run locally

1. Install Node.js 20 or newer.
2. In `api/`, run `npm install`, then `npm run start:dev`.
3. In `mobile/`, run `npm install`, set `EXPO_PUBLIC_API_URL` to the API address reachable from your device (for an emulator, often `http://10.0.2.2:3000`; on a phone, use your computer's LAN IP), then run `npx expo start`.

The API uses Open-Meteo Geocoding and Marine endpoints and requires no API key. Marine forecasts are model guidance, not official warnings. The Hijri swim labels follow the requested calendar rule and are not a safety assessment. The app's elevated-wave threshold is a configurable starting point and should be tuned for local beach conditions before real-world safety use. Always follow local authorities and posted beach flags.

## API


- `GET /locations/search?q=Hammamet`
- `GET /forecast?latitude=36.4&longitude=10.6&name=Hammamet`

