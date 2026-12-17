import React from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FastTouch from "./FastTouch";
import { colors } from "../theme/palette";

export default function OptionMenu({
  visible = false,
  title = "Select an option",
  subtitle = null,
  options = [],
  selectedValue = null,
  onSelect,
  onClose,
  height = 0.4,
  isSelect = false,
  theme,
}) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const sheetHeight = screenHeight * height;
  const palette = theme || colors.light;
  const primary = palette.primary || colors.primary;

  const handleSelect = (option) => {
    onSelect?.(option.value, option);
    onClose?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <FastTouch style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              paddingBottom: Math.max(insets.bottom, 16),
              backgroundColor: palette.panel || palette.bg || colors.white,
            },
          ]}>
          <FastTouch style={styles.handleArea} onPress={onClose}>
            <View style={styles.handle} />
          </FastTouch>

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text
                style={[styles.title, { color: palette.text }]}
                numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    styles.subtitle,
                    { color: palette.muted || palette.text },
                  ]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>

            <FastTouch
              onPress={onClose}
              style={[styles.closeButton, { backgroundColor: palette.raised }]}>
              <Ionicons name="close" size={20} color={primary} />
            </FastTouch>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.options}>
            {options.map((option, index) => {
              const selected = isSelect && selectedValue === option.value;

              return (
                <FastTouch
                  key={String(option.value)}
                  onPress={() => handleSelect(option)}
                  style={({ pressed }) => [
                    styles.option,
                    { borderBottomColor: palette.line },
                    selected && { backgroundColor: palette.raised },
                    pressed && styles.pressedOption,
                    index === options.length - 1 && styles.lastOption,
                  ]}>
                  {option.icon ? (
                    <View
                      style={[
                        styles.iconContainer,
                        { backgroundColor: palette.raised },
                        selected && styles.selectedIconContainer,
                        selected && { backgroundColor: `${primary}20` },
                      ]}>
                      <Ionicons
                        name={option.icon}
                        size={20}
                        color={
                          selected ? primary : palette.muted || palette.soft
                        }
                      />
                    </View>
                  ) : null}

                  <View style={styles.optionContent}>
                    <Text
                      style={[
                        styles.optionTitle,
                        { color: selected ? primary : palette.text },
                        selected && styles.selectedText,
                      ]}>
                      {option.label}
                    </Text>

                    {option.description ? (
                      <Text
                        style={[styles.description, { color: palette.muted }]}>
                        {option.description}
                      </Text>
                    ) : null}
                  </View>

                  {isSelect ? (
                    <View
                      style={[
                        styles.radio,
                        { borderColor: palette.line },
                        selected && {
                          borderColor: primary,
                          backgroundColor: primary,
                        },
                      ]}>
                      {selected ? (
                        <View
                          style={[
                            styles.radioInner,
                            { backgroundColor: palette.panel || colors.white },
                          ]}
                        />
                      ) : null}
                    </View>
                  ) : null}
                </FastTouch>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 13, 35, 0.42)",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    paddingHorizontal: 22,
  },
  handleArea: {
    alignItems: "center",
    paddingTop: 11,
    paddingBottom: 18,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontFamily: "bold",
    fontSize: 19,
    color: colors.secondary,
  },
  subtitle: {
    fontFamily: "regular",
    fontSize: 12.5,
    color: "#9292A2",
    marginTop: 5,
  },
  closeButton: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: "#F4F3F9",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  options: {
    paddingBottom: 12,
  },
  option: {
    minHeight: 65,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0EFF5",
    paddingVertical: 10,
    gap: 12,
  },
  lastOption: {
    borderBottomWidth: 0,
  },
  selectedOption: {
    backgroundColor: "#F8F6FF",
    borderRadius: 14,
    borderBottomWidth: 0,
    paddingHorizontal: 10,
    marginVertical: 3,
  },
  pressedOption: {
    opacity: 0.7,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#F4F3F8",
    justifyContent: "center",
    alignItems: "center",
  },
  selectedIconContainer: {
    backgroundColor: "#EAE5FF",
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: "sregular",
    fontSize: 14.5,
    color: colors.secondary,
  },
  selectedText: {
    fontFamily: "bold",
    color: colors.primary,
  },
  description: {
    fontFamily: "regular",
    fontSize: 11.5,
    color: "#9292A2",
    marginTop: 4,
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#D7D6E0",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedRadio: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
});
