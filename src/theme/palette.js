export const colors = {
  primary: "#6248ff",
  secondary: "#211653",
  dark: {
    bg: "#0d0d12",
    panel: "#15151d",
    raised: "#1c1c26",
    line: "#292934",
    text: "#f4f3fa",
    muted: "#9694a5",
    soft: "#c6c3d3",
  },
  light: {
    bg: "#f6f5fa",
    panel: "#ffffff",
    raised: "#efedf5",
    line: "#e5e2ed",
    text: "#181622",
    muted: "#777384",
    soft: "#4b4858",
  },
  white: "#FFFFFF",
};
export const getTheme = (mode) => {
  const dark = mode === "dark";
  const p = dark ? colors.dark : colors.light;
  return { ...p, primary: colors.primary, secondary: colors.secondary, dark };
};
