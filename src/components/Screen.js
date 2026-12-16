import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

export default function Screen({
  children,
  style = {},
  noBg = true,
  Bar = "dark",
  showBar = true,
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        {
          flex: 1,
          //paddingTop: insets.top + 8,
        },
        !noBg && { backgroundColor: "#F1F5FA" },
        style,
      ]}>
      {showBar && <StatusBar style={Bar} />}
      {children}
    </View>
  );
}
