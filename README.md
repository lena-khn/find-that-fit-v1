# FindThatFit

Mobile app that finds the clothes in a photo. Scan or upload an outfit, let the app detect each item, and browse matching products.

## What's in it

- **App** (`src/`): Expo, React Native and TypeScript with Expo Router. Covers scanning, photo adjustment, detection, matches, collections, price alerts and account screens
- **Photo and vision service** (`server/`): Node.js service for photo rendering and clothing detection and matching, with tests. See [server/README.md](server/README.md)
- **Backend** (`supabase/`): database schema plus functions for vision and product search
- **20 languages**, in `src/i18n/locales`

## Run the app

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your own Supabase project values
3. Start Expo: `npm start`

## Run the photo service

```bash
cd server
npm install
npm test
npm start
```
