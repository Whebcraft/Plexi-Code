import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { EncodingType, readAsStringAsync } from "expo-file-system/legacy";
import { listFiles } from "../services/projects";
import { useAppStore } from "../store/useAppStore";
import { getTheme } from "../theme/palette";
import TopSpace from "../components/TopSpace";
const mimeTypes = {
  avif: "image/avif",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
  wav: "audio/wav",
};

function normalizePath(path, fromFile = "") {
  const decoded = (() => {
    try {
      return decodeURIComponent(path);
    } catch {
      return path;
    }
  })();
  const relative = decoded.startsWith("/")
    ? decoded.slice(1)
    : `${fromFile.split("/").slice(0, -1).join("/")}/${decoded}`;
  const parts = [];

  relative.split("/").forEach((part) => {
    if (!part || part === ".") return;
    if (part === "..") parts.pop();
    else parts.push(part);
  });

  return parts.join("/");
}

function createAssetLookup(files) {
  return Promise.all(
    files
      .filter((file) => file.kind === "asset")
      .map(async (file) => {
        try {
          const base64 = await readAsStringAsync(file.content, {
            encoding: EncodingType.Base64,
          });
          const extension = file.path.split(".").pop()?.toLowerCase();
          const dataUrl = `data:${mimeTypes[extension] || "application/octet-stream"};base64,${base64}`;
          return [file.path, dataUrl];
        } catch {
          // A missing or unreadable asset should not prevent the page preview.
          return null;
        }
      }),
  ).then((entries) => {
    const byPath = new Map();
    const byName = new Map();

    entries.filter(Boolean).forEach(([path, dataUrl]) => {
      byPath.set(path, dataUrl);
      const name = path.split("/").pop();
      const originalName = name.replace(/^\d+-/, "");
      [...new Set([name, originalName])].forEach((alias) => {
        if (byName.has(alias)) byName.set(alias, null);
        else byName.set(alias, dataUrl);
      });
    });

    return (reference, sourcePath) => {
      const value = reference.trim();
      if (!value || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) {
        return reference;
      }

      const localPath = normalizePath(value.split(/[?#]/, 1)[0], sourcePath);
      return (
        byPath.get(localPath) ||
        byPath.get(value.replace(/^\.\//, "")) ||
        byName.get(localPath.split("/").pop()) ||
        reference
      );
    };
  });
}

function rewriteAssetReferences(source, sourcePath, resolveAsset) {
  const html = source.replace(
    /\b(src|href|poster)\s*=\s*(["'])(.*?)\2/gi,
    (match, attribute, quote, value) =>
      `${attribute}=${quote}${resolveAsset(value, sourcePath)}${quote}`,
  );

  return html.replace(
    /url\(\s*(["']?)(.*?)\1\s*\)/gi,
    (match, quote, value) => {
      return `url(${quote}${resolveAsset(value, sourcePath)}${quote})`;
    },
  );
}

function buildDocument(files, resolveAsset) {
  const htmlFile =
    files.find(
      (file) =>
        file.kind === "file" && file.path.toLowerCase() === "index.html",
    ) ||
    files.find(
      (file) =>
        file.kind === "file" && file.path.toLowerCase().endsWith(".html"),
    );
  let html =
    htmlFile?.content ||
    "<main><h1>No HTML file found</h1><p>Create an index.html file to preview this project.</p></main>";
  html = rewriteAssetReferences(
    html,
    htmlFile?.path || "index.html",
    resolveAsset,
  );
  const css = files
    .filter(
      (file) =>
        file.kind === "file" && file.path.toLowerCase().endsWith(".css"),
    )
    .map((file) =>
      rewriteAssetReferences(file.content, file.path, resolveAsset),
    )
    .join("\n");
  const js = files
    .filter(
      (file) => file.kind === "file" && file.path.toLowerCase().endsWith(".js"),
    )
    .map((file) => file.content)
    .join("\n");
  const styleTag = `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>`;
  const withStyles = html
    .replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, "")
    .replace(/<\/head>/i, `${styleTag}</head>`);
  const documentWithStyles = /<\/head>/i.test(withStyles)
    ? withStyles
    : `${styleTag}${withStyles}`;
  return documentWithStyles
    .replace(/<script\b[^>]*src=["'][^"']+["'][^>]*>\s*<\/script>/gi, "")
    .replace(
      /<\/body>/i,
      `<script>${js.replace(/<\/script/gi, "<\\/script")}</script></body>`,
    );
}
export default function PreviewScreen() {
  const navigation = useNavigation();
  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const project = useAppStore((s) => s.activeProject);

  const [html, setHtml] = useState(""),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let live = true;
      (async () => {
        setLoading(true);
        setError("");
        try {
          const files = await listFiles(project.id);
          const resolveAsset = await createAssetLookup(files);
          if (live) setHtml(buildDocument(files, resolveAsset));
        } catch (e) {
          if (live) setError(e.message);
        } finally {
          if (live) setLoading(false);
        }
      })();
      return () => {
        live = false;
      };
    }, [project?.id]),
  );

  return (
    <View style={[s.page, { backgroundColor: theme.bg }]}>
      <TopSpace />
      <View style={[s.header, { borderColor: theme.line }]}>
        <Pressable onPress={() => navigation.goBack()} style={s.back}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "750" }}>
            Preview
          </Text>
          <Text style={{ color: theme.muted, fontSize: 10, marginTop: 3 }}>
            {project?.name}
          </Text>
        </View>
        <View style={s.host} />
      </View>
      {loading ? (
        <View style={s.center}>
          <ActivityIndicator color="#6248ff" />
        </View>
      ) : error ? (
        <View style={s.center}>
          <Text style={{ color: theme.text }}>{error}</Text>
        </View>
      ) : (
        <WebView
          key={html}
          source={{ html, baseUrl: "https://plexi.local/" }}
          originWhitelist={["https://plexi.local", "about:blank"]}
          javaScriptEnabled
          domStorageEnabled={false}
          allowFileAccess={false}
          allowUniversalAccessFromFileURLs={false}
          mixedContentMode="never"
          onShouldStartLoadWithRequest={(request) =>
            request.url === "about:blank" ||
            request.url.startsWith("https://plexi.local/")
          }
          style={{ flex: 1, backgroundColor: "#fff" }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  header: {
    height: 60,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  host: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#69c38e" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
