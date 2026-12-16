import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
} from "@react-navigation/native";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { initDatabase } from "./src/services/database";
import { useAppStore } from "./src/store/useAppStore";
import { getTheme } from "./src/theme/palette";
import WalkthroughScreen from "./src/screens/WalkthroughScreen";
import ProjectsScreen from "./src/screens/ProjectsScreen";
import MediaScreen from "./src/screens/MediaScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import EditorScreen from "./src/screens/EditorScreen";
import ProjectSettingsScreen from "./src/screens/ProjectSettingsScreen";
import AIChatScreen from "./src/screens/AIChatScreen";
import PreviewScreen from "./src/screens/PreviewScreen";
const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
function MainTabs({ theme }) {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#806cff",
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          height: 61,
          paddingTop: 7,
          paddingBottom: 8,
          backgroundColor: theme.panel,
          borderTopColor: theme.line,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "650" },
        tabBarIcon: ({ color, size, focused }) => {
          const names = {
            Projects: focused ? "grid" : "grid-outline",
            Media: focused ? "images" : "images-outline",
            Settings: focused ? "settings" : "settings-outline",
          };
          return (
            <Ionicons name={names[route.name]} size={size} color={color} />
          );
        },
      })}>
      <Tabs.Screen name="Projects">
        {(props) => <ProjectsScreen {...props} theme={theme} />}
      </Tabs.Screen>
      <Tabs.Screen name="Media">
        {(props) => <MediaScreen {...props} theme={theme} />}
      </Tabs.Screen>
      <Tabs.Screen name="Settings">
        {(props) => <SettingsScreen {...props} theme={theme} />}
      </Tabs.Screen>
    </Tabs.Navigator>
  );
}
function Root() {
  const [dbReady, setDbReady] = useState(false);
  const ready = useAppStore((s) => s.ready),
    boot = useAppStore((s) => s.boot),
    showWalkthrough = useAppStore((s) => s.showWalkthrough),
    finish = useAppStore((s) => s.finishWalkthrough),
    themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  useEffect(() => {
    (async () => {
      await initDatabase();
      await boot();
      setDbReady(true);
    })();
  }, []);
  if (!dbReady || !ready)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.bg,
          alignItems: "center",
          justifyContent: "center",
        }}>
        <ActivityIndicator size="small" color="#6248ff" />
      </View>
    );
  if (showWalkthrough)
    return (
      <>
        <StatusBar style={theme.dark ? "light" : "dark"} />
        <WalkthroughScreen theme={theme} onDone={finish} />
      </>
    );
  const navTheme = {
    ...(theme.dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.dark ? DarkTheme : DefaultTheme).colors,
      background: theme.bg,
      card: theme.panel,
      text: theme.text,
      border: theme.line,
      primary: "#6248ff",
    },
  };
  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
          animation: "slide_from_right",
        }}>
        <Stack.Screen name="Home">
          {() => <MainTabs theme={theme} />}
        </Stack.Screen>
        <Stack.Screen name="Editor">
          {(props) => <EditorScreen {...props} theme={theme} />}
        </Stack.Screen>
        <Stack.Screen name="ProjectSettings">
          {(props) => <ProjectSettingsScreen {...props} theme={theme} />}
        </Stack.Screen>
        <Stack.Screen name="AIChat">
          {(props) => <AIChatScreen {...props} theme={theme} />}
        </Stack.Screen>
        <Stack.Screen name="Preview">
          {(props) => <PreviewScreen {...props} theme={theme} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
export default function App() {
  return (
    <GestureHandlerRootView>
      <SafeAreaProvider>
        <KeyboardProvider
          statusBarTranslucent
          navigationBarTranslucent
          preserveEdgeToEdge>
          <Root />
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
