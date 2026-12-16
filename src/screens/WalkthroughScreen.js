import React from "react";
import { Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppStore } from "../store/useAppStore";
import { colors, getTheme } from "../theme/palette";
import { Image } from "expo-image";

export default function WalkthroughScreen() {
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const finishWalkthrough = useAppStore((s) => s.finishWalkthrough);
  const inset = useSafeAreaInsets();
  return (
    <View
      style={[
        s.page,
        {
          backgroundColor: theme.bg,
          paddingTop: inset.top + 24,
          paddingBottom: inset.bottom + 20,
        },
      ]}>
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
      <View style={s.mark}>
        <View style={s.logo}>
          <Image
            source={require("../../assets/app-ico.png")}
            style={s.thumbnail}
          />
        </View>
        <Text style={[s.brand, { color: theme.text }]}>
          PLEXI<Text style={{ color: "#6248ff" }}> CODE</Text>
        </Text>
      </View>
      <View style={s.art}>
        <View
          style={[
            s.codeCard,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <Text style={{ color: "#8e8b9c", fontFamily: "monospace" }}>
            01 <Text style={{ color: "#c792ea" }}>const</Text> idea = {"{"}
          </Text>
          <Text style={{ color: "#8e8b9c", fontFamily: "monospace" }}>
            02 <Text style={{ color: "#82aaff" }}>build</Text>:{" "}
            <Text style={{ color: "#c3e88d" }}>"anywhere"</Text>
          </Text>
          <Text style={{ color: "#8e8b9c", fontFamily: "monospace" }}>
            03 {"}"}
          </Text>
          <View style={s.done}>
            <Ionicons name="checkmark" color="#fff" size={17} />
          </View>
        </View>
      </View>
      <View>
        <Text style={[s.head, { color: theme.text }]}>
          Your workspace,{"\n"}in your pocket.
        </Text>
        <Text style={[s.body, { color: theme.muted }]}>
          Create projects, edit code and keep everything on your device. A
          focused toolkit for ideas that don’t wait.
        </Text>
        <View style={s.features}>
          <Feature icon="folder-open-outline" title="Local projects" />
          <Feature icon="code-slash-outline" title="Native editor" />
          <Feature icon="git-branch-outline" title="Bring your code" />
        </View>
      </View>
      <Pressable onPress={finishWalkthrough} style={s.button}>
        <Text style={s.buttonText}>Get started</Text>
        <Ionicons name="arrow-forward" size={18} color="#fff" />
      </Pressable>
    </View>
  );
}
function Feature({ icon, title }) {
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  return (
    <View style={s.feature}>
      <Ionicons name={icon} size={18} color="#6248ff" />
      <Text style={{ color: theme.soft, fontSize: 13, fontWeight: "600" }}>
        {title}
      </Text>
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 26, justifyContent: "space-between" },
  mark: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnail: {
    width: 30,
    height: 30,
  },
  brand: { fontSize: 16, fontWeight: "900", letterSpacing: 1.8 },
  art: { height: 190, justifyContent: "center", alignItems: "center" },
  codeCard: {
    width: "88%",
    padding: 23,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    transform: [{ rotate: "-3deg" }],
  },
  done: {
    position: "absolute",
    right: -12,
    bottom: -12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#6248ff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#0d0d12",
  },
  head: {
    fontSize: 36,
    lineHeight: 43,
    fontWeight: "800",
    letterSpacing: -1.2,
  },
  body: { fontSize: 15, lineHeight: 23, marginTop: 12, maxWidth: 330 },
  features: { flexDirection: "row", gap: 10, marginTop: 22, flexWrap: "wrap" },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#6248ff12",
  },
  button: {
    height: 58,
    backgroundColor: "#6248ff",
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  buttonText: { fontSize: 16, fontWeight: "700", color: "#fff" },
});
