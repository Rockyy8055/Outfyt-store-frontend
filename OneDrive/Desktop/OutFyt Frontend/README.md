# Outfyt - Fashion Delivery App

A React Native mobile application for customers to discover nearby fashion stores, browse products, place orders, and track deliveries.

## Tech Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **State Management**: Zustand
- **Navigation**: React Navigation
- **Backend**: Supabase
- **Authentication**: Supabase Auth
- **Payments**: Razorpay (India)
- **Maps & Location**: Google Maps
- **Push Notifications**: Expo Notifications

## Features

1. **Splash Screen** - Premium Outfyt branding
2. **Authentication** - Phone OTP and Email login
3. **Location Permission** - Access to nearby stores
4. **Home Screen** - List of nearby fashion stores
5. **Store Detail** - Browse products by category
6. **Product Detail** - View product information and add to cart
7. **Cart** - Manage selected items
8. **Checkout** - Address selection and payment
9. **Order Tracking** - Real-time order status updates
10. **Order History** - Past orders list
11. **Profile** - User information and settings

## Prerequisites

- Node.js (v14 or higher)
- Expo CLI
- Android Studio or Xcode for emulator/simulator
- Physical device for testing (optional)

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd outfyt
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory with your configuration:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   EXPO_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key_id
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
   ```

4. Start the development server:
   ```bash
   npx expo start
   ```

## Running the App

### On Emulator/Simulator
- Press `a` to run on Android emulator
- Press `i` to run on iOS simulator

### On Physical Device
1. Install the Expo Go app on your device
2. Scan the QR code displayed in the terminal
3. Or use the development build:
   ```bash
   npx expo run:android
   npx expo run:ios
   ```

## Project Structure

```
src/
├── components/     # Reusable UI components
├── screens/        # Screen components
├── navigation/     # Navigation setup
├── services/       # API and external services
├── store/          # Zustand stores
├── utils/          # Utility functions and helpers
└── hooks/          # Custom hooks
```

## State Management

The app uses Zustand for state management with the following stores:

- `authStore` - Authentication state and user data
- `cartStore` - Shopping cart items and operations
- `orderStore` - Order history and tracking

## Supabase Integration

- Authentication with phone OTP and email
- Real-time order status updates
- User profile management
- Order history storage

## Payments

Integrated with Razorpay for secure payment processing in India.

## Maps & Location

Uses Google Maps for location services and store discovery.

## Push Notifications

Implements Expo Notifications for order updates and alerts.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a pull request

## License

This project is licensed under the MIT License.

## Support

For support, email support@outfyt.com or open an issue in the repository.