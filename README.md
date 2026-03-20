# KISAN AI MVP

Offline-first Expo React Native MVP for a precision agriculture super app with:

- 5-tab farmer workflow: Home, Detect, Market, Farm, Community
- YOLOv8-ready disease detection flow with mock inference pipeline
- Multilingual language switching scaffold for 12 Indian languages
- Cached weather, market, field, forum, and diagnosis history data
- EAS build configuration for internal preview and production builds

## Run

1. Install dependencies with `yarn`
2. Start the app with `yarn start`
3. Build preview binaries with `eas build --profile preview --platform android` or `ios`

## Notes

- `App.tsx` currently contains the consolidated MVP shell because the sandbox session began from an empty workspace.
- Replace the mock detection and market polling logic with native YOLOv8 TFLite and live API adapters as dependencies are wired.
- Add Firebase Analytics and Crashlytics during the next integration pass.
