# SeaSafe

SeaSafe is a coastal wave-awareness app. Choose a beach by name or enter coordinates to see an hourly marine forecast, when elevated waves are expected to start, and an estimate of how long that period lasts.

## Projects

- `api/`: NestJS REST API; location search and marine forecast aggregation.
- `mobile/`: Expo React Native app for iOS and Android.

## Run locally

1. Install Node.js 20 or newer.
2. In `api/`, run `npm install`, then `npm run start:dev`.
3. In `mobile/`, run `npm install`, set `EXPO_PUBLIC_API_URL` to the API address reachable from your device (for an emulator, often `http://10.0.2.2:3000`; on a phone, use your computer's LAN IP), then run `npx expo start`.

The API uses Open-Meteo Geocoding and Marine endpoints and requires no API key. Marine forecasts are model guidance, not official warnings. The app's elevated-wave threshold is a configurable starting point and should be tuned for local beach conditions before real-world safety use. Always follow local authorities and posted beach flags.

## API

- `GET /locations/search?q=Hammamet`
- `GET /forecast?latitude=36.4&longitude=10.6&name=Hammamet`

