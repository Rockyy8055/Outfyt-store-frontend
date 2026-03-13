# Outfyt Store Owner App

React Native app (Expo) enabling fashion store partners to manage their Outfyt storefronts, products, and orders with Supabase backend integration.

## Features

- **Phone OTP auth** (Supabase + Twilio) with forced store onboarding
- **Store onboarding** with Google Maps picker, delivery options, activation guardrails
- **Dashboard**: revenue stats, orders, realtime revenue trend
- **Orders**: status workflow (accept → deliver), rejection reasons, realtime updates, payment tracking
- **Inventory**: product CRUD, stock/status toggles, image uploads to Supabase Storage
- **Wallet**: payout history, wallet balance, pending amounts
- **Profile**: store metadata, location refresher, activation toggle, sign-out

## Getting started

1. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

2. **Environment configuration**
   Create an `.env` (or configure via EAS secrets) with:
   ```bash
   SUPABASE_URL="https://<your-project>.supabase.co"
   SUPABASE_ANON_KEY="<anon-key>"
   GOOGLE_MAPS_API_KEY="<maps-api-key>"
   ```

   Ensure these values are exposed in `app.config.ts` via `extra` (already wired).

3. **Supabase setup**
   - Enable **Phone OTP** auth (Twilio configured in Supabase dashboard)
   - Create / migrate tables per schema assumptions: `stores`, `products`, `orders`, `order_items`, `store_wallets`, `payouts`, etc.
   - Add RPC function `store_dashboard_stats` and PostGIS/geography support or Haversine SQL helper for location queries
   - Configure RLS to scope data to store owners

4. **Run the app**
   ```bash
   npx expo start
   ```

   Use `expo run:android` / `expo run:ios` for device builds. Configure EAS for production builds when ready.

## Folder highlights

- `app/`: Expo Router routes (`(auth)`, `(onboarding)`, `(store)` stacks)
- `src/providers`: Auth context for Supabase session persistence
- `src/hooks`: React Query hooks for stores, orders, products, wallet
- `src/services`: Supabase data access and realtime listeners
- `src/store`: Zustand shared state (onboarding location)
- `src/utils`: Formatting helpers, location conversions
- `src/constants`: Reusable enums / option sets

## Testing checklist

- Onboarding flow blocks activation without location & mandatory fields
- Orders list updates in realtime on status changes and handles rejection reasons
- Product add/edit enforces at least one image and updates Supabase Storage
- Wallet tab reflects Supabase wallet totals and payouts
- Profile tab toggles store active status and handles sign-out

## Notes

- TypeScript may flag missing module declarations until dependencies are installed locally
- Replace mock payout/wallet data with production payment integrations when available
- Ensure Google Maps key has Places + Maps SDK enabled for iOS/Android
