These are Capacitor source assets for app icons and splash screens.

Replace the source images in this folder, then generate the platform-specific assets:

```sh
npx @capacitor/assets generate --ios --android
```

Source files:

- `icon.png` — app icon (at least 1024×1024 px)
- `splash.png` — splash screen (at least 2732×2732 px)

`@capacitor/assets` looks for an `assets` or `resources` folder by default and writes the generated icons and splash screens into the native `ios/` and `android/` projects.

Capacitor reference documentation:

- Splash Screens and Icons: https://capacitorjs.com/docs/guides/splash-screens-and-icons
- Splash Screen plugin: https://capacitorjs.com/docs/apis/splash-screen
