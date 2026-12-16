import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
export default function ModalInput({
  visible,
  title,
  hint,
  value = "",
  confirm = "Save",
  theme,
  onCancel,
  onSubmit,
}) {
  const [text, setText] = useState(value);
  React.useEffect(() => {
    setText(value);
  }, [value, visible]);
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}>
      <View style={s.overlay}>
        <View
          style={[
            s.card,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <Text style={[s.title, { color: theme.text }]}>{title}</Text>
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            placeholder={hint}
            placeholderTextColor={theme.muted}
            style={[
              s.input,
              {
                color: theme.text,
                borderColor: theme.line,
                backgroundColor: theme.bg,
              },
            ]}
            autoCapitalize="none"
          />
          <View style={s.actions}>
            <Pressable onPress={onCancel} style={s.cancel}>
              <Text style={{ color: theme.muted, fontWeight: "600" }}>
                Cancel
              </Text>
            </Pressable>
            <Pressable onPress={() => onSubmit(text)} style={s.submit}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>
                {confirm}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#0009",
    justifyContent: "center",
    padding: 24,
  },
  card: { borderWidth: 1, borderRadius: 20, padding: 20 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 16 },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 18,
    gap: 10,
  },
  cancel: { paddingHorizontal: 14, paddingVertical: 12 },
  submit: {
    backgroundColor: "#6248ff",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 11,
  },
});
