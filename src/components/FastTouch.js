import React from "react";
import { Pressable } from "react-native";

export default function FastTouch({
  children,
  style,
  disabled = false,
  hitSlop = 20,
  pressedOpacity = 0.7,
  ...props
}) {
  const isDisabled = disabled === true;

  return (
    <Pressable
      hitSlop={hitSlop}
      disabled={isDisabled}
      style={({ pressed }) => [
        typeof style === "function" ? style({ pressed }) : style,
        pressed && !isDisabled && { opacity: pressedOpacity },
      ]}
      {...props}>
      {children}
    </Pressable>
  );
}
