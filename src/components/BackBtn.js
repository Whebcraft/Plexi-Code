import React, { useCallback } from "react";
import { StyleSheet, BackHandler } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import FastTouch from "./FastTouch";

const BackBtn = ({ customStyle, iconColor = null, OnPress = false, theme }) => {
  const navigation = useNavigation();

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return true; // Handled
    }
    return false; // Let the OS handle it (e.g., exit app if at home)
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        handleBack,
      );

      return () => subscription.remove();
    }, [handleBack]),
  );

  return (
    <FastTouch
      activeOpacity={1}
      onPress={OnPress ? () => OnPress() : handleBack}
      style={[
        ui.iconCircle,
        {
          backgroundColor: theme.raised,
          borderColor: theme.line,
        },
        customStyle,
      ]}
      hitSlop={30}>
      <FontAwesome5
        name="chevron-left"
        size={18}
        color={iconColor || theme.soft}
      />
    </FastTouch>
  );
};

const ui = StyleSheet.create({
  iconCircle: {
    width: 35,
    height: 35,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    zIndex: 1000,
  },
});

export default React.memo(BackBtn);
