import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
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
import FastTouch from "../components/FastTouch";
import ModalInput from "../components/ModalInput";
import TopSpace from "../components/TopSpace";
import BackBtn from "../components/BackBtn";

const accent = "#806cff";
const danger = "#e56b73";

export default function ProjectSettingsScreen() {
  const navigation = useNavigation();
  const themeMode = useAppStore((state) => state.themeMode);
  const theme = getTheme(themeMode);
  const project = useAppStore((state) => state.activeProject);
  const openProject = useAppStore((state) => state.openProject);
  const setProjects = useAppStore((state) => state.setProjects);
  const [renameVisible, setRenameVisible] = useState(false);

  if (!project) return null;

  const projectDate = project.created_at
    ? new Date(project.created_at).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "—";
  const language = project.language || "text";

  const rename = async (name) => {
    if (!name.trim()) return;
    await renameProject(project.id, name.trim());
    const projects = await listProjects();
    setProjects(projects);
    const updatedProject = projects.find((item) => item.id === project.id);
    if (updatedProject) openProject(updatedProject);
    setRenameVisible(false);
  };

  const pinProject = async () => {
    await togglePin(project.id, !project.pinned);
    const projects = await listProjects();
    setProjects(projects);
    const updatedProject = projects.find((item) => item.id === project.id);
    if (updatedProject) openProject(updatedProject);
  };

  const removeProject = () =>
    Alert.alert(
      "Delete project?",
      `This permanently removes ${project.name} and all of its files from this device.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete project",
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
      contentContainerStyle={styles.page}
      showsVerticalScrollIndicator={false}>
      <TopSpace />

      <View style={styles.header}>
        <BackBtn theme={theme} />

        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Project settings
        </Text>

        <View style={styles.backButton} />
      </View>

      <View
        style={[
          styles.projectCard,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <View style={styles.projectCardTop}>
          <View
            style={[styles.projectIcon, { backgroundColor: `${accent}20` }]}>
            <Ionicons name="code-slash" size={25} color={accent} />
          </View>
          <View style={styles.projectSummary}>
            <Text
              style={[styles.projectName, { color: theme.text }]}
              numberOfLines={2}>
              {project.name}
            </Text>
            <Text style={[styles.projectCaption, { color: theme.muted }]}>
              Local project
            </Text>
          </View>
          {project.pinned ? (
            <View style={[styles.pinBadge, { backgroundColor: theme.raised }]}>
              <Ionicons name="pin" size={14} color={accent} />
              <Text style={[styles.pinLabel, { color: theme.soft }]}>
                Pinned
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.projectMeta, { borderTopColor: theme.line }]}>
          <MetaItem
            label="LANGUAGE"
            value={language.toUpperCase()}
            theme={theme}
          />
          <View style={[styles.metaDivider, { backgroundColor: theme.line }]} />
          <MetaItem label="CREATED" value={projectDate} theme={theme} />
        </View>
      </View>

      <SectionLabel theme={theme} title="PROJECT" />
      <View
        style={[
          styles.actionGroup,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <SettingRow
          icon="return-down-back"
          title="Rename project"
          subtitle="Change the name shown in your workspace"
          theme={theme}
          onPress={() => setRenameVisible(true)}
        />
        <View style={[styles.rowDivider, { backgroundColor: theme.line }]} />
        <SettingRow
          icon={project.pinned ? "pin-outline" : "pin"}
          title={project.pinned ? "Unpin project" : "Pin project"}
          subtitle={
            project.pinned
              ? "Remove from pinned projects"
              : "Keep this project easy to find"
          }
          theme={theme}
          onPress={pinProject}
        />
      </View>

      <SectionLabel theme={theme} title="More Settings" />
      <View
        style={[
          styles.actionGroup,
          styles.dangerGroup,
          { backgroundColor: theme.panel, borderColor: `${danger}55` },
        ]}>
        <SettingRow
          icon="trash-outline"
          title="Delete project"
          subtitle="Remove this project and all its files"
          theme={theme}
          destructive
          onPress={removeProject}
        />
      </View>

      <ModalInput
        visible={renameVisible}
        title="Rename project"
        hint="Project name"
        value={project.name}
        theme={theme}
        onCancel={() => setRenameVisible(false)}
        onSubmit={rename}
      />
    </ScrollView>
  );
}

function SectionLabel({ theme, title }) {
  return (
    <Text style={[styles.sectionLabel, { color: theme.muted }]}>{title}</Text>
  );
}

function MetaItem({ label, value, theme }) {
  return (
    <View style={styles.metaItem}>
      <View style={styles.metaHeading}>
        <Text style={[styles.metaLabel, { color: theme.muted }]}>{label}</Text>
      </View>
      <Text style={[styles.metaValue, { color: theme.text }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  theme,
  onPress,
  destructive = false,
}) {
  const color = destructive ? danger : accent;
  return (
    <FastTouch
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={styles.settingRow}>
      <View style={[styles.rowIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={19} color={color} />
      </View>
      <View style={styles.rowCopy}>
        <Text
          style={[
            styles.rowTitle,
            { color: destructive ? danger : theme.text },
          ]}>
          {title}
        </Text>
        <Text
          style={[styles.rowSubtitle, { color: theme.muted }]}
          numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={theme.muted} />
    </FastTouch>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 36 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginTop: 8,
    marginBottom: 22,
    justifyContent: "space-between",
    alignContent: "center",
  },
  backButton: {
    width: 42,
    height: 42,
  },
  headerCopy: { flex: 1 },
  eyebrow: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 3,
  },
  headerTitle: { fontSize: 21, fontWeight: "800", letterSpacing: -0.4 },
  projectCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 17,
    marginBottom: 26,
  },
  projectCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 16,
  },
  projectIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  projectSummary: { flex: 1 },
  projectName: { fontSize: 17, fontWeight: "750", letterSpacing: -0.2 },
  projectCaption: { fontSize: 11, marginTop: 4 },
  pinBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
  },
  pinLabel: { fontSize: 10, fontWeight: "700" },
  projectMeta: {
    minHeight: 62,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
  },
  metaItem: { flex: 1, gap: 5 },
  metaHeading: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 0.8 },
  metaValue: { fontSize: 11, fontWeight: "650" },
  metaDivider: { width: 1, height: 29, marginHorizontal: 12 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.35,
    marginBottom: 10,
  },
  actionGroup: {
    borderWidth: 1,
    borderRadius: 17,
    overflow: "hidden",
    marginBottom: 25,
  },
  dangerGroup: { marginBottom: 10 },
  settingRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 11,
  },
  rowIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: { flex: 1, gap: 4 },
  rowTitle: { fontSize: 13, fontWeight: "700" },
  rowSubtitle: { fontSize: 10.5, lineHeight: 15 },
  rowDivider: { height: StyleSheet.hairlineWidth, marginLeft: 63 },
});
