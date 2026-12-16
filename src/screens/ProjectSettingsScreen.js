import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAppStore } from "../store/useAppStore";
import { getTheme } from "../theme/palette";
import {
  deleteProject,
  listProjects,
  renameProject,
  togglePin,
} from "../services/projects";
import ModalInput from "../components/ModalInput";
import TopSpace from "../components/TopSpace";
export default function ProjectSettingsScreen() {
  const navigation = useNavigation();
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const project = useAppStore((s) => s.activeProject),
    openProject = useAppStore((s) => s.openProject),
    setProjects = useAppStore((s) => s.setProjects);
  const [modal, setModal] = useState(false);
  if (!project) return null;
  const rename = async (name) => {
    await renameProject(project.id, name);
    const p = await listProjects();
    setProjects(p);
    const updated = p.find((x) => x.id === project.id);
    openProject(updated);
    setModal(false);
  };
  const remove = () =>
    Alert.alert(
      "Delete project?",
      `This permanently removes ${project.name} and all of its files from this device.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteProject(project.id);
            setProjects(await listProjects());
            openProject(null);
            navigation.popToTop();
          },
        },
      ],
    );
  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={s.page}
    >
      <TopSpace />
      <Pressable onPress={() => navigation.goBack()} style={s.back}>
        <Ionicons name="arrow-back" size={20} color={theme.text} />
        <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
          Project settings
        </Text>
      </Pressable>
      <View
        style={[
          s.hero,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}
      >
        <View style={s.projectIcon}>
          <Ionicons name="code-slash" size={24} color="#806cff" />
        </View>
        <Text style={[s.name, { color: theme.text }]}>{project.name}</Text>
        <Text style={{ color: theme.muted, fontSize: 12, marginTop: 5 }}>
          {project.language.toUpperCase()} · Created{" "}
          {new Date(project.created_at).toLocaleDateString()}
        </Text>
      </View>
      <Text style={[s.section, { color: theme.muted }]}>PROJECT</Text>
      <Action
        icon="create-outline"
        title="Rename project"
        theme={theme}
        onPress={() => setModal(true)}
      />
      <Action
        icon={project.pinned ? "pin-outline" : "pin"}
        title={project.pinned ? "Unpin project" : "Pin project"}
        theme={theme}
        onPress={async () => {
          await togglePin(project.id, !project.pinned);
          const p = await listProjects();
          setProjects(p);
          openProject(p.find((x) => x.id === project.id));
        }}
      />
      <Text style={[s.section, { color: theme.muted, marginTop: 25 }]}>
        DANGER ZONE
      </Text>
      <Action
        icon="trash-outline"
        title="Delete project"
        destructive
        theme={theme}
        onPress={remove}
      />
      <ModalInput
        visible={modal}
        title="Rename project"
        hint="Project name"
        value={project.name}
        theme={theme}
        onCancel={() => setModal(false)}
        onSubmit={rename}
      />
    </ScrollView>
  );
}
function Action({ icon, title, theme, onPress, destructive }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        s.action,
        { backgroundColor: theme.panel, borderColor: theme.line },
      ]}
    >
      <Ionicons
        name={icon}
        size={19}
        color={destructive ? "#e56b73" : "#806cff"}
      />
      <Text
        style={{
          color: destructive ? "#e56b73" : theme.text,
          flex: 1,
          fontSize: 14,
          fontWeight: "650",
        }}
      >
        {title}
      </Text>
      <Ionicons name="chevron-forward" size={17} color={theme.muted} />
    </Pressable>
  );
}
const s = StyleSheet.create({
  page: { padding: 20, paddingTop: 22 },
  back: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 15,
  },
  hero: {
    height: 155,
    borderWidth: 1,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 27,
  },
  projectIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: "#6248ff1a",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  name: { fontSize: 19, fontWeight: "800" },
  section: {
    fontSize: 10,
    letterSpacing: 1.3,
    fontWeight: "800",
    marginBottom: 10,
  },
  action: {
    height: 58,
    borderWidth: 1,
    borderRadius: 13,
    marginBottom: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
