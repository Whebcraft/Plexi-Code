import React, { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import * as Application from "expo-application";

import { colors, getTheme } from "../theme/palette";
import { useAppStore } from "../store/useAppStore";
import FastTouch from "../components/FastTouch";
import TopSpace from "../components/TopSpace";
import { Image } from "expo-image";

const accent = "#806cff";

const PROVIDERS = [
  {
    id: "openai",
    label: "OpenAI",
    base: "https://api.openai.com/v1",
    model: "gpt-4.1-mini",
  },
];

export default function SettingsScreen() {
  const themeMode = useAppStore((state) => state.themeMode);
  const setTheme = useAppStore((state) => state.setTheme);
  const theme = getTheme(themeMode);
  const [provider, setProvider] = useState("openai");
  const [key, setKey] = useState("");
  const [model, setModel] = useState("gpt-4.1-mini");
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
  const [showKey, setShowKey] = useState(false);
  const [appVersion, setAppVersion] = useState("1.0.0");

  useEffect(() => {
    let active = true;

    try {
      const version = Application.nativeApplicationVersion;
      if (version) setAppVersion(version);
    } catch (e) {}

    Promise.all([
      SecureStore.getItemAsync("ai_api_key"),
      SecureStore.getItemAsync("ai_provider"),
      SecureStore.getItemAsync("ai_model"),
      SecureStore.getItemAsync("ai_base_url"),
    ]).then(([savedKey, savedProvider, savedModel, savedBaseUrl]) => {
      if (!active) return;
      setKey(savedKey || "");
      setProvider(savedProvider || "openai");
      setModel(savedModel || "gpt-4.1-mini");
      setBaseUrl(savedBaseUrl || "https://api.openai.com/v1");
    });
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    try {
      await Promise.all([
        SecureStore.setItemAsync("ai_api_key", key.trim()),
        SecureStore.setItemAsync("ai_provider", provider),
        SecureStore.setItemAsync("ai_model", model.trim()),
        SecureStore.setItemAsync("ai_base_url", baseUrl.trim()),
      ]);
      Alert.alert(
        "Settings saved",
        "Your AI settings are stored securely on this device.",
      );
    } catch (error) {
      Alert.alert("Could not save settings", error.message);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={styles.page}
      showsVerticalScrollIndicator={false}>
      <TopSpace />

      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
      </View>

      <View
        style={[
          styles.identityCard,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <View
          style={[
            styles.brandMark,
            {
              backgroundColor: colors.white,
            },
          ]}>
          <Image
            source={require("../../assets/app-ico.png")}
            style={styles.thumbnail}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.brandTitle, { color: theme.text }]}>
            Plexi Code
          </Text>
          <Text style={[styles.brandSubtitle, { color: theme.muted }]}>
            Your code workspace
          </Text>
        </View>
        <View style={[styles.versionPill, { backgroundColor: theme.raised }]}>
          <Text style={[styles.versionPillText, { color: theme.soft }]}>
            v{appVersion}
          </Text>
        </View>
      </View>

      <SectionHeader title="APPEARANCE" theme={theme} />
      <View
        style={[
          styles.group,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <View style={styles.settingRow}>
          <IconTile icon={theme.dark ? "moon" : "sunny"} tint="#8b72ff" />
          <View style={styles.rowCopy}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>
              Dark appearance
            </Text>
            <Text style={[styles.rowDetail, { color: theme.muted }]}>
              Use a darker workspace theme
            </Text>
          </View>
          <Switch
            value={themeMode === "dark"}
            onValueChange={(enabled) => setTheme(enabled ? "dark" : "light")}
            trackColor={{ false: theme.line, true: accent }}
            thumbColor="#fff"
            accessibilityLabel="Dark appearance"
          />
        </View>
      </View>

      <SectionHeader title="AI ASSISTANT" theme={theme} />
      <View
        style={[
          styles.group,
          styles.aiGroup,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <View style={styles.aiIntro}>
          <Text style={[styles.aiInfo, { color: theme.soft }]}>
            Connect your own API key.
          </Text>

          <Text style={[styles.aiInfo, { color: theme.soft }]}>
            Requests go directly from this device to your provider.
          </Text>
        </View>

        <Text style={[styles.fieldLabel, { color: theme.soft }]}>PROVIDER</Text>
        <View style={styles.providerList}>
          {PROVIDERS.map((item) => {
            const selected = provider === item.id;
            return (
              <FastTouch
                key={item.id}
                onPress={() => {
                  setProvider(item.id);
                  setModel(item.model);
                  setBaseUrl(item.base);
                }}
                style={[
                  styles.providerOption,
                  {
                    backgroundColor: selected ? theme.bg : theme.bg,
                    borderColor: selected ? theme.line : theme.line,
                  },
                ]}>
                <Text
                  style={[
                    styles.providerText,
                    { color: selected ? theme.soft : theme.soft },
                  ]}>
                  {item?.label || "Provider"}
                </Text>
                {selected && (
                  <Ionicons name="checkmark-circle" size={17} color={accent} />
                )}
              </FastTouch>
            );
          })}
        </View>

        <Text style={[styles.fieldLabel, { color: theme.soft }]}>API KEY</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.bg, borderColor: theme.line },
          ]}>
          <Ionicons name="key-outline" size={17} color={theme.muted} />
          <TextInput
            value={key}
            onChangeText={setKey}
            secureTextEntry={!showKey}
            placeholder="Paste your API key"
            placeholderTextColor={theme.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.input, { color: theme.text }]}
            accessibilityLabel="API key"
          />
          <Pressable
            onPress={() => setShowKey((shown) => !shown)}
            hitSlop={10}
            accessibilityLabel={showKey ? "Hide API key" : "Show API key"}>
            <Ionicons
              name={showKey ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={theme.muted}
            />
          </Pressable>
        </View>

        <Text style={[styles.fieldLabel, { color: theme.soft }]}>
          API BASE URL
        </Text>
        <TextInput
          value={baseUrl}
          onChangeText={setBaseUrl}
          placeholder="https://api.openai.com/v1"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          style={[
            styles.textField,
            {
              color: theme.text,
              borderColor: theme.line,
              backgroundColor: theme.bg,
            },
          ]}
          accessibilityLabel="API base URL"
        />

        <Text style={[styles.fieldLabel, { color: theme.soft }]}>MODEL</Text>
        <TextInput
          value={model}
          onChangeText={setModel}
          placeholder="Model ID"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.textField,
            {
              color: theme.text,
              borderColor: theme.line,
              backgroundColor: theme.bg,
            },
          ]}
          accessibilityLabel="AI model"
        />

        <FastTouch onPress={save} style={styles.saveButton}>
          <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
          <Text style={styles.saveText}>Save AI settings</Text>
        </FastTouch>
      </View>

      <SectionHeader title="ABOUT" theme={theme} />
      <View
        style={[
          styles.group,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <AboutRow
          icon="person-outline"
          tint="#5b9bea"
          label="Developer"
          detail="Lucky Onagite"
          theme={theme}
          onPress={() => Linking.openURL("https://fb.com/Whebcraft")}
        />
        <Divider theme={theme} />
        <AboutRow
          icon="logo-github"
          tint="#9292a2"
          label="GitHub profile"
          detail="github.com/Whebcraft"
          theme={theme}
          onPress={() => Linking.openURL("https://github.com/Whebcraft")}
        />
        <Divider theme={theme} />
        <AboutRow
          icon="share-social-outline"
          tint="#52b788"
          label="Share Plexi Code"
          detail="Tell someone about your workspace"
          theme={theme}
          onPress={() =>
            Share.share({
              message: "Plexi Code — a local code workspace for Android.",
            })
          }
        />
        <Divider theme={theme} />
        <AboutRow
          icon="information-circle-outline"
          tint="#e3a84c"
          label="Version"
          detail={`v${appVersion} · Built for Devs`}
          theme={theme}
        />
      </View>

      <Text style={[styles.footer, { color: theme.muted }]}>
        Your projects stay on this device.{"\n"}AI requests use the provider you
        configure.
      </Text>
    </ScrollView>
  );
}

function SectionHeader({ title, theme }) {
  return (
    <Text style={[styles.sectionHeader, { color: theme.muted }]}>{title}</Text>
  );
}

function IconTile({ icon, tint }) {
  return (
    <View style={[styles.iconTile, { backgroundColor: `${tint}18` }]}>
      <Ionicons name={icon} size={18} color={tint} />
    </View>
  );
}

function AboutRow({ icon, tint, label, detail, theme, onPress }) {
  const content = (
    <>
      <IconTile icon={icon} tint={tint} />
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.rowDetail, { color: theme.muted }]}>{detail}</Text>
      </View>
      {onPress ? (
        <Ionicons name="chevron-forward" size={17} color={theme.muted} />
      ) : null}
    </>
  );
  return onPress ? (
    <FastTouch
      onPress={onPress}
      accessibilityRole="button"
      style={styles.settingRow}>
      {content}
    </FastTouch>
  ) : (
    <View style={styles.settingRow}>{content}</View>
  );
}

function Divider({ theme }) {
  return <View style={[styles.divider, { backgroundColor: theme.line }]} />;
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 38 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 18,
    alignContent: "center",
    justifyContent: "space-between",
  },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.6, marginTop: 5 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  identityCard: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    gap: 12,
    marginBottom: 27,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnail: {
    width: 25,
    height: 25,
  },
  brandTitle: { fontSize: 14, fontWeight: "750" },
  brandSubtitle: { fontSize: 11, marginTop: 4 },
  versionPill: { borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 },
  versionPillText: { fontSize: 10, fontWeight: "700" },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
    marginBottom: 9,
    marginLeft: 3,
  },
  group: {
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 13,
    marginBottom: 24,
    overflow: "hidden",
  },
  settingRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: { flex: 1, gap: 4 },
  rowTitle: { fontSize: 13, fontWeight: "700" },
  rowDetail: { fontSize: 10.5, lineHeight: 15 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 50 },
  aiGroup: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 13 },
  aiIntro: {
    alignItems: "flex-start",
    gap: 11,
    marginBottom: 4,
  },
  aiInfo: { flex: 1, fontSize: 14, lineHeight: 16 },
  fieldLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 15,
    marginBottom: 7,
  },
  providerList: { flexDirection: "row", gap: 8 },
  providerOption: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  providerDot: { width: 7, height: 7, borderRadius: 4 },
  providerText: { fontSize: 12, fontWeight: "700", flex: 1 },
  inputWrap: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
  },
  input: { flex: 1, minHeight: 44, fontSize: 12 },
  textField: {
    minHeight: 45,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 12,
  },
  saveButton: {
    height: 46,
    borderRadius: 13,
    backgroundColor: accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
  },
  saveText: { color: "#fff", fontSize: 12, fontWeight: "750" },
  footer: {
    fontSize: 10.5,
    lineHeight: 16,
    textAlign: "center",
    paddingHorizontal: 12,
    marginTop: -4,
  },
});
