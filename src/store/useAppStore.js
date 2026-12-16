import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
export const useAppStore = create((set, get) => ({
  ready: false,
  themeMode: "dark",
  projects: [],
  activeProject: null,
  activeFile: null,
  boot: async () => {
    const [seen, savedTheme] = await Promise.all([
      AsyncStorage.getItem("walkthroughSeen"),
      AsyncStorage.getItem("themeMode"),
    ]);
    set({
      ready: true,
      showWalkthrough: seen !== "yes",
      themeMode: savedTheme || "dark",
    });
  },
  finishWalkthrough: async () => {
    await AsyncStorage.setItem("walkthroughSeen", "yes");
    set({ showWalkthrough: false });
  },
  setTheme: async (mode) => {
    await AsyncStorage.setItem("themeMode", mode);
    set({ themeMode: mode });
  },
  setProjects: (projects) => set({ projects }),
  openProject: (project, file = null) =>
    set({ activeProject: project, activeFile: file }),
  openFile: (file) => set({ activeFile: file }),
}));
