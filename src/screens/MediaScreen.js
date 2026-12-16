import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { db } from "../services/database";
import { deleteMedia } from "../services/projects";
import TopSpace from "../components/TopSpace";
import { useAppStore } from "../store/useAppStore";
import { getTheme } from "../theme/palette";
const exts = {
  image: ["png", "jpg", "jpeg", "gif", "webp", "svg"],
  video: ["mp4", "mov", "webm"],
  audio: ["mp3", "wav", "m4a"],
  other: ["ico", "icns"],
};
export default function MediaScreen() {
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const [groups, setGroups] = useState([]);
  useFocusEffect(
    useCallback(() => {
      (async () => {
        const rows = await db().getAllAsync(
          "SELECT files.*, projects.name AS project_name FROM files JOIN projects ON files.project_id=projects.id WHERE files.kind = 'asset' ORDER BY project_name, files.path",
        );
        const map = {};
        rows.forEach((r) => (map[r.project_name] ??= []).push(r));
        setGroups(Object.entries(map));
      })();
    }, []),
  );
  return (
    <View style={[s.page, { backgroundColor: theme.bg }]}>
      <TopSpace />
      <Text style={[s.kicker, { color: theme.muted }]}>PROJECT ASSETS</Text>
      <Text style={[s.title, { color: theme.text }]}>Media</Text>
      <Text style={[s.sub, { color: theme.muted }]}>
        Images, video and assets inside your projects.
      </Text>
      {groups.length === 0 ? (
        <View
          style={[
            s.empty,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}
        >
          <Ionicons name="images-outline" size={28} color="#806cff" />
          <Text style={[s.emptyTitle, { color: theme.text }]}>
            No media yet
          </Text>
          <Text style={[s.sub, { color: theme.muted, textAlign: "center" }]}>
            Add image or media files to a project to see them here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(x) => x[0]}
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 35 }}
          renderItem={({ item: [name, files] }) => (
            <View style={{ marginBottom: 23 }}>
              <Text style={[s.groupTitle, { color: theme.text }]}>
                {name}
                <Text style={{ color: theme.muted, fontWeight: "500" }}>
                  {" "}
                  · {files.length}
                </Text>
              </Text>
              {files.map((f) => (
                <Pressable
                  key={f.id}
                  onLongPress={() =>
                    Alert.alert("Remove media?", f.path, [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Remove",
                        style: "destructive",
                        onPress: async () => {
                          await deleteMedia(f.id);
                          const rows = await db().getAllAsync(
                            "SELECT files.*, projects.name AS project_name FROM files JOIN projects ON files.project_id=projects.id WHERE files.kind = 'asset' ORDER BY project_name, files.path",
                          );
                          const map = {};
                          rows.forEach((r) =>
                            (map[r.project_name] ??= []).push(r),
                          );
                          setGroups(Object.entries(map));
                        },
                      },
                    ])
                  }
                  style={[
                    s.item,
                    { backgroundColor: theme.panel, borderColor: theme.line },
                  ]}
                >
                  {/\.(png|jpe?g|gif|webp)$/i.test(f.path) ? (
                    <Image source={{ uri: f.content }} style={s.thumbnail} />
                  ) : (
                    <View style={s.assetIcon}>
                      <Ionicons
                        name={
                          /mp4|mov|webm/.test(f.path)
                            ? "videocam-outline"
                            : "image-outline"
                        }
                        size={19}
                        color="#806cff"
                      />
                    </View>
                  )}
                  <Text
                    numberOfLines={1}
                    style={{ color: theme.soft, fontSize: 12, flex: 1 }}
                  >
                    {f.path}
                  </Text>
                  <Text style={{ color: theme.muted, fontSize: 10 }}>
                    {f.path.split(".").pop().toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        />
      )}
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, padding: 20, paddingTop: 24 },
  kicker: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { fontSize: 27, fontWeight: "800", marginTop: 5 },
  sub: { fontSize: 12, lineHeight: 18, marginTop: 6 },
  empty: {
    flex: 1,
    maxHeight: 230,
    borderWidth: 1,
    borderRadius: 18,
    marginTop: 24,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: "750" },
  groupTitle: { fontSize: 14, fontWeight: "750", marginBottom: 10 },
  item: {
    height: 58,
    borderWidth: 1,
    borderRadius: 13,
    marginBottom: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 11,
  },
  assetIcon: {
    width: 35,
    height: 35,
    borderRadius: 10,
    backgroundColor: "#6248ff16",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnail: {
    width: 35,
    height: 35,
    borderRadius: 8,
    backgroundColor: "#6248ff16",
  },
});
