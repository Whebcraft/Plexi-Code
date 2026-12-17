import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  BackHandler,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import * as Updates from "expo-updates";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import {
  createProject,
  deleteProject,
  importGitHub,
  listProjects,
  togglePin,
} from "../services/projects";

import { useAppStore } from "../store/useAppStore";
import { colors, getTheme } from "../theme/palette";
import ModalInput from "../components/ModalInput";
import TopSpace from "../components/TopSpace";
import { Image } from "expo-image";
import FastTouch from "../components/FastTouch";
import FileIcon from "../components/FileIcon";

const starters = [
  {
    name: "Web page",
    language: "html",
    icon: "globe-outline",
    tint: "#fd9b63",
  },
  {
    name: "JavaScript",
    language: "javascript",
    icon: "logo-javascript",
    tint: "#e4c84b",
  },
  { name: "Python", language: "python", icon: "logo-python", tint: "#66a7d9" },
];

export default function MainScreen() {
  const navigation = useNavigation();
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const [modal, setModal] = useState(null),
    [refreshing, setRefreshing] = useState(false),
    [query, setQuery] = useState(""),
    [showAll, setShowAll] = useState(false);

  const projects = useAppStore((s) => s.projects),
    setProjects = useAppStore((s) => s.setProjects),
    openProject = useAppStore((s) => s.openProject);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setProjects(await listProjects());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const create = async (name) => {
    try {
      const id = await createProject(name || "Untitled project");
      const p = await listProjects();
      setProjects(p);
      const project = p.find((x) => x.id === id);
      openProject(project);
      navigation.navigate("Editor");
    } catch (e) {
      Alert.alert("Could not create project", e.message, [
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const importRepo = async (url) => {
    try {
      setModal(null);
      const id = await importGitHub(url);
      const p = await listProjects();
      setProjects(p);
      openProject(p.find((x) => x.id === id));
      navigation.navigate("Editor");
    } catch (e) {
      Alert.alert("Import failed", e.message, [
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const visible = projects.filter((p) =>
    `${p.name} ${p.language}`.toLowerCase().includes(normalizedQuery),
  );

  const displayedProjects =
    showAll || normalizedQuery ? visible : visible.slice(0, 4);

  // Prevent app from closing when back button is pressed in HomeScreen
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        return true;
      },
    );
    return () => backHandler.remove();
  }, []);

  const checkingUpdateRef = useRef(false);

  // Expo Updates
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;

    const syncUpdate = async () => {
      if (checkingUpdateRef.current) return;
      checkingUpdateRef.current = true;

      try {
        const check = await Updates.checkForUpdateAsync();
        if (check.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch (error) {
        // Silently ignore offline/network errors so the user isn't interrupted
      } finally {
        checkingUpdateRef.current = false;
      }
    };

    // 1. Check immediately when Home mounts
    syncUpdate();

    // 2. Re-check whenever the user returns to the app from the background
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        syncUpdate();
      }
    });

    return () => subscription.remove();
  }, []);

  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={s.page}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor="#6248ff"
        />
      }>
      <TopSpace />
      <View style={s.top}>
        <View style={s.brand}>
          <View
            style={[
              s.brandMark,
              {
                backgroundColor: theme.bg,
                borderRadius: 12,
              },
            ]}>
            <Image
              source={require("../../assets/app-ico.png")}
              style={s.thumbnail}
            />
          </View>
          <Text style={[s.brandName, { color: theme.text }]}>Plexi Code</Text>
        </View>
        <Pressable
          onPress={() =>
            setModal({
              kind: "new",
              title: "New project",
              hint: "Project name",
              confirm: "Create",
            })
          }
          style={[s.topAction, { backgroundColor: theme.raised }]}
          accessibilityLabel="Create project">
          <Ionicons name="add" size={23} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate("Settings")}
          style={[s.topAction, { backgroundColor: theme.raised }]}
          accessibilityLabel="Settings">
          <Ionicons name="settings-outline" size={18} color={theme.text} />
        </Pressable>
      </View>
      <View style={s.intro}>
        <Text style={[s.eyebrow, { color: theme.muted }]}>YOUR WORKSPACE</Text>
        <Text style={[s.greeting, { color: theme.text }]}>Start coding.</Text>
        <Text style={[s.introBody, { color: theme.muted }]}>
          Make room for a new idea.
        </Text>
      </View>
      <View
        style={[
          s.search,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <Ionicons name="search" size={18} color={theme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search projects"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search projects"
          style={[s.searchInput, { color: theme.text }]}
        />
        {query.length > 0 && (
          <Pressable
            onPress={() => setQuery("")}
            accessibilityLabel="Clear project search"
            hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={theme.muted} />
          </Pressable>
        )}
      </View>
      <View style={s.sectionHead}>
        <Text style={[s.sectionTitle, { color: theme.text }]}>Quick start</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.starters}>
        {starters.map((x) => (
          <Pressable
            key={x.language}
            onPress={async () => {
              try {
                const id = await createProject(`${x.name} project`, x.language);
                const updatedProjects = await listProjects();
                setProjects(updatedProjects);
                openProject(updatedProjects.find((item) => item.id === id));
                navigation.navigate("Editor");
              } catch (error) {
                Alert.alert("Could not create project", error.message, [
                  { text: "Cancel", style: "cancel" },
                ]);
              }
            }}
            style={[
              s.starter,
              { backgroundColor: theme.panel, borderColor: theme.line },
            ]}>
            <Ionicons name={x.icon} size={17} color={x.tint} />
            <Text style={[s.starterText, { color: theme.text }]}>
              {x.language === "html" ? "Web" : x.name}
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() =>
            setModal({
              kind: "import",
              title: "Import from GitHub",
              hint: "https://github.com/owner/repository",
              confirm: "Import",
            })
          }
          style={[
            s.starter,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <Ionicons name="cloud-download-outline" size={17} color="#806cff" />
          <Text style={[s.starterText, { color: theme.text }]}>Import</Text>
        </Pressable>
      </ScrollView>
      <View style={s.sectionHead}>
        <Text style={[s.sectionTitle, { color: theme.text }]}>
          Ongoing projects
        </Text>
        {normalizedQuery ? (
          <Text style={[s.resultCount, { color: theme.muted }]}>
            {visible.length} found
          </Text>
        ) : projects.length > 4 ? (
          <Pressable onPress={() => setShowAll((current) => !current)}>
            <Text style={s.link}>{showAll ? "Show less" : "See all"}</Text>
          </Pressable>
        ) : null}
      </View>
      {projects.length === 0 ? (
        <View
          style={[
            s.empty,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <View style={s.emptyIcon}>
            <Ionicons name="file-tray-outline" size={24} color="#6248ff" />
          </View>
          <Text style={[s.emptyTitle, { color: theme.text }]}>
            A clean slate.
          </Text>
          <Text style={[s.emptyBody, { color: theme.muted }]}>
            Your projects live here, saved on this device.
          </Text>
        </View>
      ) : visible.length === 0 ? (
        <View
          style={[
            s.empty,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <Text style={[s.emptyTitle, { color: theme.text }]}>No matches</Text>
          <Text style={[s.emptyBody, { color: theme.muted }]}>
            Try another project name or language.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {displayedProjects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              theme={theme}
              onPress={async () => {
                openProject(p);
                navigation.navigate("Editor");
              }}
              onPin={async () => {
                await togglePin(p.id, !p.pinned);
                refresh();
              }}
              onDelete={() =>
                Alert.alert(
                  "Delete project?",
                  `“${p.name}” and its files will be removed from this device.`,
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Delete",
                      style: "destructive",
                      onPress: async () => {
                        await deleteProject(p.id);
                        refresh();
                      },
                    },
                  ],
                )
              }
            />
          ))}
        </View>
      )}
      <View style={{ height: 30 }} />
      <ModalInput
        visible={!!modal}
        title={modal?.title}
        hint={modal?.hint}
        confirm={modal?.confirm}
        theme={theme}
        onCancel={() => setModal(null)}
        onSubmit={(val) => {
          if (!val.trim()) return;
          if (modal.kind === "import") importRepo(val.trim());
          else {
            setModal(null);
            create(val.trim());
          }
        }}
      />
    </ScrollView>
  );
}
function ProjectCard({ project, theme, onPress, onPin, onDelete }) {
  const date = new Date(project.updated_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return (
    <FastTouch
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${project.name}`}
      onLongPress={() =>
        Alert.alert(project.name, "Project actions", [
          { text: project.pinned ? "Unpin" : "Pin", onPress: onPin },
          { text: "Delete", style: "destructive", onPress: onDelete },
          { text: "Cancel", style: "cancel" },
        ])
      }
      style={[
        s.project,
        { backgroundColor: theme.panel, borderColor: theme.line },
      ]}>
      <View style={s.projectMain}>
        <View style={[s.projectGlyph, { backgroundColor: "#6248ff1a" }]}>
          <FileIcon filename={project.language} size={20} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={[s.projectName, { color: theme.text }]}
            numberOfLines={1}>
            {project.name}
          </Text>
          <Text style={[s.projectHint, { color: theme.muted }]}>
            Tap to continue working
          </Text>
        </View>
        <View style={[s.openProject, { backgroundColor: theme.raised }]}>
          <Ionicons name="code-slash" size={17} color={theme.text} />
        </View>
      </View>
      <View style={[s.projectFooter, { borderTopColor: theme.line }]}>
        <View style={s.projectMetaGroup}>
          <Text style={[s.projectMeta, { color: theme.muted }]}>
            Edited {date}
          </Text>
        </View>
        {project.pinned === 1 && (
          <Ionicons name="pin" size={14} color="#806cff" />
        )}
      </View>
    </FastTouch>
  );
}
const s = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 16 },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  brandMark: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnail: {
    width: 25,
    height: 25,
  },
  brandName: { fontSize: 20, fontWeight: "750", letterSpacing: -0.3 },
  topAction: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  intro: { alignItems: "center", marginTop: 25, marginBottom: 19 },
  eyebrow: { fontSize: 10, letterSpacing: 1.4, fontWeight: "800" },
  greeting: {
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginTop: 7,
  },
  introBody: { fontSize: 13, marginTop: 5 },
  search: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    marginTop: 16,
  },
  searchInput: { flex: 1, minHeight: 46, fontSize: 13 },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: "750" },
  link: { fontSize: 13, color: "#806cff", fontWeight: "700" },
  starters: { flexDirection: "row", gap: 9, paddingRight: 20 },
  starter: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  starterText: { fontSize: 12, fontWeight: "600" },
  resultCount: { fontSize: 11, fontWeight: "600" },
  empty: {
    minHeight: 175,
    borderWidth: 1,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#6248ff16",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 11,
  },
  emptyTitle: { fontSize: 16, fontWeight: "750" },
  emptyBody: { fontSize: 12, marginTop: 5 },
  project: {
    minHeight: 102,
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingTop: 13,
    overflow: "hidden",
  },
  projectMain: {
    minHeight: 47,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  projectGlyph: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  projectName: { fontSize: 14, fontWeight: "700" },
  projectHint: { fontSize: 10, marginTop: 4 },
  openProject: {
    width: 31,
    height: 31,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  projectFooter: {
    minHeight: 32,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  projectMetaGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaDivider: { width: 3, height: 3, borderRadius: 2, marginHorizontal: 2 },
  projectMeta: { fontSize: 10, letterSpacing: 0.25 },
});
