import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const COMMON_KEYS = [
  "(",
  ")",
  "{",
  "}",
  "[",
  "]",
  "<",
  ">",
  "=",
  ":",
  ";",
  "'",
  '"',
  "`",
  ",",
  ".",
  "&",
  "|",
  "_",
  "%",
];

const LANGUAGE_KEYS = {
  c: ["#", "->", "::", "//", "/*", "*/", "~", "^"],
  css: ["#", ".", "@", "::", "!important"],
  go: [":=", "->", "=>", "//", "/*", "*/", "..."],
  html: [
    "<!",
    "</",
    "/>",
    "<div>",
    "</div>",
    "class=''",
    "</div>",
    "<!--",
    "-->",
    "&",
    "#",
  ],
  ini: ["[", "]", "#", ";", "="],
  java: ["->", "::", "@", "//", "/*", "*/", "..."],
  javascript: ["=>", "...", "//", "/*", "*/", "$", "??", "?."],
  json: ["{", "}", "[", "]", ":", ",", '"'],
  markdown: ["#", "##", "###", "**", "~~", "```", "---", ">", "[", "]"],
  php: ["$", "->", "=>", "::", "<?php", "?>", "#", "//", "/*", "*/"],
  php_only: ["$", "->", "=>", "::", "#", "//", "/*", "*/"],
  python: ["#", "@", "->", "**", "//", '"""', "'''", ":="],
  rust: ["->", "=>", "::", "//", "/*", "*/", "!", "&", "'"],
  sql: ["--", "/*", "*/", "!=", "<=", ">=", "<>", "||", "::"],
  tsx: ["=>", "...", "//", "/*", "*/", "$", "</", "/>"],
  typescript: ["=>", "...", "//", "/*", "*/", "$", "??", "?."],
  xml: ["</", "/>", "<!--", "-->", "<?", "?>", "&", "#"],
  dtd: ["<!", "<!--", "-->", "<?", "?>", "&", "#"],
  yaml: ["#", "---", "...", "|", ">", "&", "*", "!", "?"],
};

export default function EditorToolbar({ editor, language, theme }) {
  const keys = useMemo(() => {
    const languageKeys = LANGUAGE_KEYS[language] || [];
    return [...new Set([...COMMON_KEYS, ...languageKeys])];
  }, [language]);

  const insertKey = (value) => {
    // Use the editor's typing path so bracket completion and indentation keep working.
    editor.current?.typeText(value);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.panel, borderColor: theme.line },
      ]}>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Indent"
          onPress={() => editor.current?.indent()}
          style={({ pressed }) => [
            styles.key,
            { backgroundColor: pressed ? theme.line : theme.raised },
          ]}>
          <Text style={[styles.label, { color: theme.primary }]}>⇥</Text>
        </Pressable>
        {keys.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Insert ${key}`}
            onPress={() => insertKey(key)}
            style={({ pressed }) => [
              styles.key,
              { backgroundColor: pressed ? theme.line : theme.raised },
            ]}>
            <Text style={[styles.label, { color: theme.text }]}>{key}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  key: {
    minWidth: 36,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  label: {
    fontFamily: "monospace",
    fontSize: 15,
    fontWeight: "600",
  },
});
