<div align="center">
  <img src="assets/app-ico.png" alt="Plexi Code logo" width="60" height="60" />
  <h1>Plexi Code</h1>
</div>

<div align="center">
  <img src="app-builds/app-banner.png" alt="Plexi Code banner" width="100%" />
</div>

Plexi Code is an Android coding workspace for creating and editing small software projects on a mobile device. It combines a native code editor, a local project and media library, and an HTML preview in one React Native app.

## Download

[Download Plexi Code 1.0.0 for Android](https://github.com/Whebcraft/Plexi-Code/releases/tag/v1.0.0)

## What it does

- Create and manage projects, files, and folders in the app.
- Edit text files with syntax highlighting for the supported languages, keyboard editing helpers, and autosave with prior-content revisions.
- Store project records and text file contents locally in SQLite. Imported media is kept in the app's private documents storage.
- Import public GitHub repositories into a local project. The importer handles small text repositories; binary files are skipped.
- Preview HTML projects in an embedded WebView with project CSS and JavaScript included in the page.
- Browse project media, switch between light and dark themes, and configure an OpenAI-compatible chat provider with device local credentials.

## Framework and main dependencies

Plexi Code is built with **React Native 0.88** and **Expo SDK 58**. It uses Expo's native development build workflow and React Navigation. The app is currently configured for Android.

| Area | Main packages | Purpose |
| --- | --- | --- |
| App framework | `expo`, `react`, `react-native` | Expo and React Native application runtime |
| Navigation | `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs` | Screen and tab navigation |
| Bottom sheets | `@gorhom/bottom-sheet` | Interactive bottom-sheet UI |
| Code editor | `react-native-codepad` and `react-native-codepad-lang-*` | Native editor and language grammars for syntax highlighting |
| Local data and preferences | `expo-sqlite`, `expo-file-system`, `@react-native-async-storage/async-storage` | Project database, app-private media files, and small persisted preferences |
| Secure settings | `expo-secure-store` | Store provider credentials on the device |
| Native device features | `expo-document-picker`, `expo-image-picker`, `expo-sharing`, `expo-audio`, `expo-notifications`, `expo-image` | File/media selection, sharing, audio, notifications, and image display |
| UI and input | `react-native-safe-area-context`, `react-native-screens`, `react-native-gesture-handler`, `react-native-keyboard-controller`, `react-native-reanimated`, `react-native-worklets`, `react-native-svg`, `expo-linear-gradient`, `@expo/vector-icons` | Layout, keyboard behavior, gestures, animation, and visual components |
| Embedded preview | `react-native-webview` | Render local HTML previews |
| State | `zustand` | In-memory application state |

The CodePad language packages currently cover C, CSS, Go, HTML, INI, Java, JavaScript, JSON, Markdown, PHP, Python, Rust, SQL, TSX, TypeScript, XML, and YAML. Some packages also provide extra grammar identifiers used for standalone formats.

## Development setup

### Requirements

- Node.js and npm
- Android Studio and Android SDK for local Android builds, or an Expo account for EAS builds
- An Android device or emulator with a Plexi Code development build installed

Plexi Code depends on native modules and **does not run in Expo Go**. Build and install the development client first.

### Get the source code

Clone the public repository and install its JavaScript dependencies:

```sh
git clone https://github.com/Whebcraft/Plexi-Code.git
cd Plexi-Code
npm install
```

To pull later changes into your local checkout:

```sh
git pull
npm install
```

If an update changes native dependencies or Expo configuration, rebuild and reinstall the Android development client before starting the app.

### Start the app

```sh
npx expo start --dev-client
```

### Build and run on Android

For a cloud development build that produces an internal APK:

```sh
npx eas-cli login
npx eas-cli build --profile development --platform android
```

Install the generated build on the device, then start Metro with `npx expo start --dev-client`.

For a local build, with Android Studio and the Android SDK configured:

```sh
npx expo prebuild --platform android
npx expo run:android
```

The package scripts provide shortcuts: `npm start` starts the dev-client server, `npm run android` runs the Android app, and `npm run eas:dev` starts the Android EAS development build.

## Data and privacy boundaries

- Project metadata, text files, and edit revisions are stored in the app's local SQLite database.
- Imported media is copied to app private storage and associated with the project.
- Small preferences use AsyncStorage. AI provider credentials and connection settings are stored on the device.
- GitHub import reads public repository contents and copies supported text files into local project storage.
- The AI chat sends the user's prompt and active file content to the configured OpenAI compatible provider.
- The HTML preview runs in a WebView. It is intended for previewing project pages, not as a general purpose browser.

## Current scope

Plexi Code is a mobile project editor and preview tool. It does not currently provide a general-purpose shell or terminal, execute arbitrary project commands, or bundle language runtimes/compilers. GitHub import is limited to small text repositories; binary assets and large repositories are outside the current importer scope.

## Project layout

```text
App.js                    App entry and navigation
src/screens/              Main, editor, preview, media, settings, and chat screens
src/components/           Shared UI components
src/services/             SQLite database and project operations
src/store/                Zustand application state
src/constants/            Language and editor configuration
src/theme/                Theme palette
```

## Contributing

Issues and pull requests are welcome through the [GitHub repository](https://github.com/Whebcraft/Plexi-Code). For changes involving project storage, editor behavior, or preview execution, consult the architecture notes before making assumptions about app capabilities.
