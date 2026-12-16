import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { useNavigation } from "@react-navigation/native";
import { useAppStore } from "../store/useAppStore";
import { getTheme } from "../theme/palette";
import TopSpace from "../components/TopSpace";

export default function AIChatScreen() {
  const navigation = useNavigation();
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const project = useAppStore((s) => s.activeProject),
    file = useAppStore((s) => s.activeFile);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "I can help explain code, debug an issue or plan your next change. Your project files stay on this device.",
    },
  ]);
  const [input, setInput] = useState(""),
    [loading, setLoading] = useState(false);
  const send = async () => {
    const prompt = input.trim();
    if (!prompt || loading) return;
    setInput("");
    const next = [...messages, { role: "user", content: prompt }];
    setMessages(next);
    setLoading(true);
    try {
      const [key, base, model] = await Promise.all([
        SecureStore.getItemAsync("ai_api_key"),
        SecureStore.getItemAsync("ai_base_url"),
        SecureStore.getItemAsync("ai_model"),
      ]);
      if (!key)
        throw new Error("Add an API key in Settings to use the assistant.");
      const source = file
        ? `\n\nCurrent file: ${file.path}\n\n\`${file.path}\`\n${file.content.slice(0, 12000)}`
        : "";
      const response = await fetch(
        `${(base || "https://api.openai.com/v1").replace(/\/$/, "")}/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model: model || "gpt-4.1-mini",
            messages: [
              {
                role: "system",
                content: `You are the coding assistant inside Plexi Code. Be concise and practical. Project: ${project?.name || "none"}.${source}`,
              },
              ...next.map((m) => ({ role: m.role, content: m.content })),
            ],
          }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          data.error?.message || "The provider returned an error.",
        );
      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            data.choices?.[0]?.message?.content || "No response received.",
        },
      ]);
    } catch (e) {
      setMessages([...next, { role: "assistant", content: e.message }]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <KeyboardAvoidingView
      style={[s.page, { backgroundColor: theme.bg }]}
      behavior="padding"
    >
      <TopSpace />
      <View style={[s.header, { borderColor: theme.line }]}>
        <Pressable onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={21} color={theme.text} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color: theme.text, fontSize: 15, fontWeight: "750" }}>
            Code assistant
          </Text>
          <Text style={{ color: theme.muted, fontSize: 10, marginTop: 3 }}>
            {project?.name || "Plexi Code"}
          </Text>
        </View>
        <View style={s.online} />
      </View>
      <FlatList
        data={messages}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item }) => (
          <View
            style={[
              s.bubble,
              {
                alignSelf: item.role === "user" ? "flex-end" : "flex-start",
                backgroundColor: item.role === "user" ? "#6248ff" : theme.panel,
                borderColor: item.role === "user" ? "#6248ff" : theme.line,
              },
            ]}
          >
            <Text
              selectable
              style={{
                color: item.role === "user" ? "#fff" : theme.text,
                fontSize: 13,
                lineHeight: 20,
              }}
            >
              {item.content}
            </Text>
          </View>
        )}
      />
      {loading && (
        <ActivityIndicator color="#6248ff" style={{ marginBottom: 10 }} />
      )}
      <View
        style={[
          s.composer,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask about your code…"
          placeholderTextColor={theme.muted}
          multiline
          style={{
            flex: 1,
            color: theme.text,
            maxHeight: 120,
            fontSize: 14,
            paddingVertical: 10,
          }}
        />
        <Pressable onPress={send} style={s.send}>
          <Ionicons name="arrow-up" size={19} color="#fff" />
        </Pressable>
      </View>
      <Text
        style={{
          color: theme.muted,
          fontSize: 9,
          textAlign: "center",
          paddingVertical: 7,
        }}
      >
        Code context is sent to your configured AI provider when you ask.
      </Text>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1 },
  header: {
    height: 60,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
  },
  online: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#63bb85" },
  bubble: { maxWidth: "88%", padding: 13, borderRadius: 16, borderWidth: 1 },
  composer: {
    minHeight: 51,
    maxHeight: 140,
    borderWidth: 1,
    borderRadius: 16,
    marginHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 8,
  },
  send: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#6248ff",
    alignItems: "center",
    justifyContent: "center",
  },
});
