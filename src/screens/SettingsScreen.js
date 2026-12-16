import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { getTheme } from "../theme/palette";
import { useAppStore } from "../store/useAppStore";
import TopSpace from "../components/TopSpace";
const PROVIDERS = [
  {
    id: "openai",
    label: "OpenAI",
    base: "https://api.openai.com/v1",
    model: "gpt-4.1-mini",
  },
];
export default function SettingsScreen() {
  const themeMode = useAppStore((s) => s.themeMode);
  const setTheme = useAppStore((s) => s.setTheme);
  const theme = getTheme(themeMode);
  const [provider, setProvider] = useState("openai"),
    [key, setKey] = useState(""),
    [model, setModel] = useState("gpt-4.1-mini"),
    [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1"),
    [show, setShow] = useState(false);
  useEffect(() => {
    (async () => {
      const [k, p, m, b] = await Promise.all([
        SecureStore.getItemAsync("ai_api_key"),
        SecureStore.getItemAsync("ai_provider"),
        SecureStore.getItemAsync("ai_model"),
        SecureStore.getItemAsync("ai_base_url"),
      ]);
      setKey(k || "");
      setProvider(p || "openai");
      setModel(m || "gpt-4.1-mini");
      setBaseUrl(b || "https://api.openai.com/v1");
    })();
  }, []);
  const save = async () => {
    await Promise.all([
      SecureStore.setItemAsync("ai_api_key", key),
      SecureStore.setItemAsync("ai_provider", provider),
      SecureStore.setItemAsync("ai_model", model),
      SecureStore.setItemAsync("ai_base_url", baseUrl),
    ]);
    Alert.alert("Saved", "AI settings are stored securely on this device.", [
      { text: "Cancel", style: "cancel" },
    ]);
  };
  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={s.page}>
      <TopSpace />
      <View style={s.head}>
        <Text style={[s.kicker, { color: theme.muted }]}>PREFERENCES</Text>
        <Text style={[s.title, { color: theme.text }]}>Settings</Text>
      </View>
      <Section title="Appearance" theme={theme}>
        <View style={s.row}>
          <View style={[s.icon, { backgroundColor: "#6248ff18" }]}>
            <Ionicons
              name={theme.dark ? "moon-outline" : "sunny-outline"}
              size={18}
              color="#806cff"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.rowTitle, { color: theme.text }]}>
              Dark appearance
            </Text>
            <Text style={[s.rowSub, { color: theme.muted }]}>
              Applies across Plexi Code
            </Text>
          </View>
          <Switch
            value={themeMode === "dark"}
            onValueChange={(v) => setTheme(v ? "dark" : "light")}
            trackColor={{ false: theme.line, true: "#6248ff" }}
            thumbColor="#fff"
          />
        </View>
      </Section>
      <Section title="AI assistant" theme={theme}>
        <Text style={[s.info, { color: theme.muted }]}>
          Use your own API key. Requests go directly from this device to your
          provider.
        </Text>
        <Text style={[s.label, { color: theme.soft }]}>Provider</Text>
        <View style={s.providerRow}>
          {PROVIDERS.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => {
                setProvider(p.id);
                setModel(p.model);
              }}
              style={[
                s.provider,
                {
                  borderColor: provider === p.id ? "#6248ff" : theme.line,
                  backgroundColor: provider === p.id ? "#6248ff12" : theme.bg,
                },
              ]}>
              <Text
                style={{
                  color: provider === p.id ? "#806cff" : theme.soft,
                  fontWeight: "700",
                  fontSize: 12,
                }}>
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={[s.label, { color: theme.soft }]}>API key</Text>
        <View
          style={[
            s.keyInput,
            { backgroundColor: theme.bg, borderColor: theme.line },
          ]}>
          <TextInput
            value={key}
            onChangeText={setKey}
            secureTextEntry={!show}
            placeholder="Paste your API key"
            placeholderTextColor={theme.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={{ color: theme.text, flex: 1, fontSize: 13 }}
          />
          <Pressable onPress={() => setShow(!show)}>
            <Ionicons
              name={show ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={theme.muted}
            />
          </Pressable>
        </View>
        <Text style={[s.label, { color: theme.soft }]}>API base URL</Text>
        <TextInput
          value={baseUrl}
          onChangeText={setBaseUrl}
          placeholder="https://api.openai.com/v1"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          style={[
            s.model,
            {
              color: theme.text,
              borderColor: theme.line,
              backgroundColor: theme.bg,
            },
          ]}
        />
        <Text style={[s.label, { color: theme.soft }]}>Model</Text>
        <TextInput
          value={model}
          onChangeText={setModel}
          placeholder="Model ID"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          style={[
            s.model,
            {
              color: theme.text,
              borderColor: theme.line,
              backgroundColor: theme.bg,
            },
          ]}
        />
        <Pressable onPress={save} style={s.save}>
          <Text style={s.saveText}>Save AI settings</Text>
        </Pressable>
      </Section>
      <Section title="About" theme={theme}>
        <SettingRow
          icon="person-outline"
          label="Developer"
          detail="Lucky Onagite"
          theme={theme}
          onPress={() => Linking.openURL("https://fb.com/Whebcraft")}
        />
        <SettingRow
          icon="logo-github"
          label="GitHub profile"
          detail="github.com/Whebcraft"
          theme={theme}
          onPress={() => Linking.openURL("https://github.com/Whebcraft")}
        />
        <SettingRow
          icon="share-social-outline"
          label="Share Plexi Code"
          detail="Tell someone about your workspace"
          theme={theme}
          onPress={() =>
            Share.share({
              message: "Plexi Code — a local code workspace for Android.",
            })
          }
        />
        <SettingRow
          icon="information-circle-outline"
          label="Version"
          detail="1.0.0 · Built for Android"
          theme={theme}
        />
      </Section>
      <Text style={[s.footer, { color: theme.muted }]}>
        Your projects stay on this device.{"\n"}AI requests use the provider you
        configure.
      </Text>
    </ScrollView>
  );
}
function Section({ title, theme, children }) {
  return (
    <View style={{ marginBottom: 23 }}>
      <Text style={[s.sectionTitle, { color: theme.text }]}>{title}</Text>
      <View
        style={[
          s.card,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        {children}
      </View>
    </View>
  );
}
function SettingRow({ icon, label, detail, theme, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.setting, { borderBottomColor: theme.line }]}>
      <Ionicons name={icon} size={19} color="#806cff" />
      <View style={{ flex: 1 }}>
        <Text style={[s.rowTitle, { color: theme.text }]}>{label}</Text>
        <Text style={[s.rowSub, { color: theme.muted }]}>{detail}</Text>
      </View>
      {onPress && (
        <Ionicons name="open-outline" size={15} color={theme.muted} />
      )}
    </Pressable>
  );
}
const s = StyleSheet.create({
  page: { padding: 20, paddingTop: 24, paddingBottom: 38 },
  head: { marginBottom: 23 },
  kicker: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { fontSize: 27, fontWeight: "800", marginTop: 5 },
  sectionTitle: { fontSize: 16, fontWeight: "750", marginBottom: 10 },
  card: { borderRadius: 17, borderWidth: 1, paddingHorizontal: 15 },
  row: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12 },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 13, fontWeight: "700" },
  rowSub: { fontSize: 11, marginTop: 4 },
  info: { fontSize: 12, lineHeight: 18, marginTop: 14, marginBottom: 15 },
  label: { fontSize: 11, fontWeight: "700", marginBottom: 7, marginTop: 13 },
  providerRow: { flexDirection: "row", gap: 8 },
  provider: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  keyInput: {
    height: 46,
    borderWidth: 1,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  model: {
    height: 45,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  save: {
    backgroundColor: "#6248ff",
    height: 45,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    marginBottom: 15,
  },
  saveText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  setting: {
    minHeight: 65,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  footer: { fontSize: 11, lineHeight: 18, textAlign: "center", marginTop: 2 },
});
