import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { db } from "../services/database";
import { deleteMedia, getProject } from "../services/projects";
import { useAppStore } from "../store/useAppStore";
import { getTheme } from "../theme/palette";
import FastTouch from "../components/FastTouch";
import OptionMenu from "../components/OptionMenu";
import TopSpace from "../components/TopSpace";

const imageExtensions = new Set(["png", "jpg", "jpeg", "gif", "webp", "avif"]);
const menuOptions = [
  {
    value: "view",
    label: "View image",
    description: "Open a full-screen preview",
    icon: "eye-outline",
  },
  {
    value: "open",
    label: "Open project",
    description: "Continue editing this project",
    icon: "code-slash-outline",
  },
  {
    value: "remove",
    label: "Remove media",
    description: "Delete this file from the project",
    icon: "trash-outline",
  },
];

export default function MediaScreen() {
  const navigation = useNavigation();
  const { width: screenWidth } = useWindowDimensions();
  const themeMode = useAppStore((state) => state.themeMode);
  const theme = getTheme(themeMode);
  const openProject = useAppStore((state) => state.openProject);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [previewMedia, setPreviewMedia] = useState(null);

  const loadMedia = useCallback(async () => {
    const rows = await db().getAllAsync(
      "SELECT files.*, projects.name AS project_name FROM files JOIN projects ON files.project_id = projects.id WHERE files.kind = 'asset' ORDER BY project_name COLLATE NOCASE, files.path COLLATE NOCASE",
    );
    const byProject = new Map();
    rows.forEach((row) => {
      if (!byProject.has(row.project_id)) {
        byProject.set(row.project_id, {
          id: row.project_id,
          name: row.project_name,
          files: [],
        });
      }
      byProject.get(row.project_id).files.push(row);
    });
    setGroups([...byProject.values()]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      loadMedia()
        .catch((error) => Alert.alert("Could not load media", error.message))
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [loadMedia]),
  );

  const cellSize = useMemo(() => (screenWidth - 40 - 24) / 3, [screenWidth]);
  const mediaCount = groups.reduce(
    (total, group) => total + group.files.length,
    0,
  );

  const openSelectedProject = async () => {
    if (!selectedMedia) return;
    const project = await getProject(selectedMedia.project_id);
    if (!project) {
      Alert.alert(
        "Project unavailable",
        "This media no longer belongs to an available project.",
      );
      return;
    }
    openProject(project);
    setSelectedMedia(null);
    navigation.navigate("Editor");
  };

  const removeSelectedMedia = () => {
    if (!selectedMedia) return;
    const media = selectedMedia;
    setSelectedMedia(null);
    Alert.alert("Remove media?", media.path, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await deleteMedia(media.id);
          await loadMedia();
        },
      },
    ]);
  };

  const handleMenuSelect = (value) => {
    if (value === "view" && selectedMedia) {
      setPreviewMedia(selectedMedia);
    } else if (value === "open") {
      openSelectedProject();
    } else if (value === "remove") {
      removeSelectedMedia();
    }
  };

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <TopSpace />
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text style={[styles.title, { color: theme.text }]}>
              Media library
            </Text>
          </View>
          <View style={styles.countBadge} />
        </View>
        <Text style={[styles.subtitle, { color: theme.muted }]}>
          Images and media from all your projects, in one place.
        </Text>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color="#806cff" />
          </View>
        ) : groups.length === 0 ? (
          <View
            style={[
              styles.empty,
              { backgroundColor: theme.panel, borderColor: theme.line },
            ]}>
            <View
              style={[
                styles.emptyIcon,
                { backgroundColor: `${theme.primary}18` },
              ]}>
              <Ionicons name="images-outline" size={25} color="#806cff" />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No media yet
            </Text>
            <Text style={[styles.emptyBody, { color: theme.muted }]}>
              Add images or other media to a project and they’ll show up here.
            </Text>
          </View>
        ) : (
          groups.map((group) => (
            <View key={group.id} style={styles.projectSection}>
              <View style={styles.sectionHeader}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.projectName, { color: theme.text }]}
                    numberOfLines={1}>
                    {group.name}
                  </Text>
                  <Text style={[styles.projectCount, { color: theme.muted }]}>
                    {group.files.length}{" "}
                    {group.files.length === 1 ? "item" : "items"}
                  </Text>
                </View>
                <FastTouch
                  onPress={async () => {
                    const project = await getProject(group.id);
                    if (!project) return;
                    openProject(project);
                    navigation.navigate("Editor");
                  }}
                  style={[styles.openButton, { backgroundColor: theme.raised }]}
                  accessibilityLabel={`Open ${group.name}`}>
                  <Ionicons name="folder-open" size={16} color={theme.text} />
                </FastTouch>
              </View>

              <View style={styles.grid}>
                {group.files.map((media) => (
                  <MediaTile
                    key={media.id}
                    media={media}
                    size={cellSize}
                    theme={theme}
                    onPress={() => setSelectedMedia(media)}
                  />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <OptionMenu
        visible={!!selectedMedia}
        title={selectedMedia?.path.split("/").pop() || "Media options"}
        subtitle={selectedMedia?.project_name || "Choose an action"}
        options={menuOptions.filter(
          (option) => option.value !== "view" || isImage(selectedMedia),
        )}
        height={0.34}
        onSelect={handleMenuSelect}
        onClose={() => setSelectedMedia(null)}
        theme={theme}
      />

      <Modal
        visible={!!previewMedia}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewMedia(null)}>
        <View style={styles.previewBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPreviewMedia(null)}
          />
          <View style={styles.previewHeader}>
            <FastTouch
              onPress={() => setPreviewMedia(null)}
              style={styles.previewClose}
              accessibilityLabel="Close image preview">
              <Ionicons name="close" size={22} color="#fff" />
            </FastTouch>
            <View style={styles.previewTitleWrap}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {previewMedia?.path.split("/").pop()}
              </Text>
              <Text style={styles.previewSubtitle} numberOfLines={1}>
                {previewMedia?.project_name}
              </Text>
            </View>
            <View style={{ width: 42 }} />
          </View>
          {previewMedia ? (
            <Image
              source={{ uri: previewMedia.content }}
              style={styles.previewImage}
              contentFit="contain"
              transition={150}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function isImage(media) {
  if (!media?.path) return false;
  const extension = media.path.split(".").pop()?.toLowerCase();
  return imageExtensions.has(extension);
}

function MediaTile({ media, size, theme, onPress }) {
  const extension = media.path.split(".").pop()?.toLowerCase() || "file";
  const image = isImage(media);
  const icon = extension.match(/^(mp4|mov|webm)$/)
    ? "videocam-outline"
    : extension.match(/^(mp3|wav|m4a)$/)
      ? "musical-notes-outline"
      : extension === "svg"
        ? "shapes-outline"
        : "document-outline";
  const filename = media.path.split("/").pop();

  return (
    <FastTouch
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Options for ${filename}`}
      style={[styles.tile, { width: size }]}>
      <View
        style={[
          styles.thumbnailFrame,
          { width: size, height: size, backgroundColor: theme.raised },
        ]}>
        {image ? (
          <Image
            source={{ uri: media.content }}
            style={styles.thumbnail}
            contentFit="cover"
            transition={120}
          />
        ) : (
          <View style={styles.filePlaceholder}>
            <Ionicons name={icon} size={30} color="#806cff" />
            <Text style={[styles.extension, { color: theme.muted }]}>
              {extension.toUpperCase()}
            </Text>
          </View>
        )}
      </View>
      <Text style={[styles.filename, { color: theme.text }]} numberOfLines={1}>
        {filename}
      </Text>
    </FastTouch>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 28 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 17,
  },
  heading: { flex: 1 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 27, fontWeight: "800", letterSpacing: -0.6, marginTop: 5 },
  countBadge: {
    minWidth: 45,
    height: 34,
    borderRadius: 12,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  countText: { fontSize: 12, fontWeight: "750" },
  subtitle: { fontSize: 12, lineHeight: 18, marginTop: 6, marginBottom: 7 },
  loading: {
    flex: 1,
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    minHeight: 205,
    marginTop: 22,
    borderWidth: 1,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
  },
  emptyIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "750" },
  emptyBody: {
    maxWidth: 245,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 6,
  },
  projectSection: { marginTop: 22 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  projectName: { fontSize: 15, fontWeight: "750" },
  projectCount: { fontSize: 10, marginTop: 3 },
  openButton: {
    width: 33,
    height: 33,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { marginBottom: 2 },
  thumbnailFrame: {
    borderRadius: 14,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnail: { width: "100%", height: "100%" },
  filePlaceholder: { alignItems: "center", gap: 7 },
  extension: { fontSize: 9, fontWeight: "800", letterSpacing: 0.8 },
  filename: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 6,
    marginHorizontal: 2,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.96)",
    justifyContent: "center",
  },
  previewHeader: {
    position: "absolute",
    zIndex: 1,
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 54,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  previewClose: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(60,60,60,0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  previewTitleWrap: { flex: 1 },
  previewTitle: { color: "#fff", fontSize: 14, fontWeight: "700" },
  previewSubtitle: { color: "#bbb", fontSize: 11, marginTop: 3 },
  previewImage: { width: "100%", height: "100%" },
});
