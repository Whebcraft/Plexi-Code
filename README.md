# Plexi Code

Android-first local coding workspace built with Expo SDK 58, React Native and JavaScript.

## Start the app

```sh
npm install
npx expo start --dev-client
```

Plexi Code uses React Native CodePad and its tree-sitter language modules, so it does not run in Expo Go. Create an Android development build:

```sh
npx eas-cli login
npx eas-cli build --profile development --platform android
```

Or run the native app locally with Android Studio and an Android SDK installed:

```sh
npx expo prebuild --platform android
npx expo run:android
```

The EAS development profile is configured in `eas.json` and produces an internal APK. Once the build is installed, run `npx expo start --dev-client` to connect it to Metro.

## Included

- First-run walkthrough, project home, native code editor and file explorer
- Local SQLite projects, UTF-8 text files, autosave and prior-content revisions
- Create, rename, move by changing a file's project-relative path, and delete files
- Public GitHub import for small text repositories
- Local HTML preview with project CSS/JavaScript bundled into the page
- Dark and light themes, per-project media import/gallery/removal, AI chat and secure local API settings
- All 19 CodePad language packages, including the additional standalone IDs `dtd`, `php_only`, and `markdown_inline`

Projects are stored inside the app's private database. Arbitrary shell commands are not supported in this app version. See `docs/ARCHITECTURE.md` for data boundaries and the implementation roadmap.
