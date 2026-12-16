import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CodeEditor, githubDark, githubLight } from "react-native-codepad";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import {
  createFile,
  createFolder,
  deleteFile,
  deleteMedia,
  getProject,
  importMedia,
  listFiles,
  renameFile,
  saveFile,
} from "../services/projects";
import { useAppStore } from "../store/useAppStore";
import { languageForPath } from "../constants/languages";
import ModalInput from "../components/ModalInput";
import TopSpace from "../components/TopSpace";
import { getTheme } from "../theme/palette";

const EDITOR_INSETS = { top: 10, bottom: 10 };

// Build only the rows for the folder currently being viewed.
function getExplorerItems(files, currentPath) {
  const items = new Map();
  const prefix = currentPath ? `${currentPath}/` : "";

  files.forEach((record) => {
    if (!record.path.startsWith(prefix)) return;

    const relativePath = record.path.slice(prefix.length);
    if (!relativePath) return;

    const [name, ...remaining] = relativePath.split("/");
    const path = prefix ? `${prefix}${name}` : name;

    if (remaining.length || record.kind === "folder") {
      const existing = items.get(path);
      items.set(path, {
        name,
        path,
        kind: "folder",
        record:
          record.kind === "folder" && !remaining.length
            ? record
            : existing?.record,
      });
      return;
    }

    if (!items.has(path)) {
      items.set(path, {
        name,
        path,
        kind: record.kind,
        record,
      });
    }
  });

  return [...items.values()].sort((a, b) => {
    if (a.kind === "folder" && b.kind !== "folder") return -1;
    if (a.kind !== "folder" && b.kind === "folder") return 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}

export default function EditorScreen() {
  const navigation = useNavigation();

  const themeMode = useAppStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const editor = useRef(null),
    timer = useRef(null);
  const project = useAppStore((s) => s.activeProject),
    file = useAppStore((s) => s.activeFile),
    openFile = useAppStore((s) => s.openFile),
    openProject = useAppStore((s) => s.openProject);
  const [files, setFiles] = useState([]),
    [cursor, setCursor] = useState({ line: 1, column: 1 }),
    [modal, setModal] = useState(null),
    [saving, setSaving] = useState(false),
    [treeOpen, setTreeOpen] = useState(false),
    [explorerPath, setExplorerPath] = useState(""),
    [searchOpen, setSearchOpen] = useState(false),
    [searchText, setSearchText] = useState("");
  const explorerItems = getExplorerItems(files, explorerPath);

  useEffect(() => {
    setExplorerPath("");
  }, [project?.id]);
  const reload = useCallback(async () => {
    if (!project) return;
    const [p, f] = await Promise.all([
      getProject(project.id),
      listFiles(project.id),
    ]);
    const codeFiles = f.filter((x) => x.kind === "file");
    const mostRecentlyEdited = [...codeFiles].sort(
      (a, b) => b.updated_at - a.updated_at,
    )[0];
    const selected =
      codeFiles.find((x) => x.id === file?.id) || mostRecentlyEdited || null;
    if (p) openProject(p, selected);
    setFiles(f);
    openFile(selected);
  }, [project?.id, file?.id]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  useEffect(() => {
    setCursor({ line: 1, column: 1 });
  }, [file?.id]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const changed = () => {
    if (!file) return;
    const fileId = file.id;
    clearTimeout(timer.current);
    setSaving(true);
    timer.current = setTimeout(async () => {
      const text = editor.current?.getText();
      if (text == null) {
        setSaving(false);
        return;
      }

      try {
        await saveFile(fileId, text);
        const currentFile = useAppStore.getState().activeFile;
        if (currentFile?.id === fileId) {
          openFile({ ...currentFile, content: text });
        }
      } catch (error) {
        Alert.alert("Could not save file", error.message, [
          { text: "Cancel", style: "cancel" },
        ]);
      } finally {
        setSaving(false);
      }
    }, 500);
  };
  const saveNow = async () => {
    clearTimeout(timer.current);
    if (file) {
      const text = editor.current?.getText() ?? file.content ?? "";
      await saveFile(file.id, text);
      const currentFile = useAppStore.getState().activeFile;
      if (currentFile?.id === file.id) {
        openFile({ ...currentFile, content: text });
      }
      setSaving(false);
    }
  };
  if (!project)
    return (
      <View style={[s.center, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.muted }}>
          Choose a project to open the editor.
        </Text>
      </View>
    );
  const create = async (path) => {
    try {
      const basePath = modal?.basePath || "";
      const enteredPath = path.trim().replace(/\\/g, "/");
      const scopedPath =
        basePath &&
        enteredPath !== basePath &&
        !enteredPath.startsWith(`${basePath}/`)
          ? `${basePath}/${enteredPath}`
          : enteredPath;

      if (modal?.kind === "folder") {
        await createFolder(project.id, scopedPath);
      } else {
        await createFile(project.id, scopedPath, "");
      }
      await reload();
      const f = (await listFiles(project.id)).find(
        (x) => x.path === scopedPath && x.kind === "file",
      );
      if (f) openFile(f);
      setModal(null);
    } catch (e) {
      Alert.alert("Could not create item", e.message, [
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (!treeOpen) return false;
        if (explorerPath) {
          const parentPath = explorerPath.split("/").slice(0, -1).join("/");
          setExplorerPath(parentPath);
          return true;
        }
        setTreeOpen(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [explorerPath, treeOpen]);
  const showAdditionalProjectActions = () =>
    Alert.alert("More project actions", "Choose an item", [
      {
        text: "Create folder",
        onPress: () =>
          setModal({
            kind: "folder",
            title: "Create folder",
            hint: explorerPath
              ? `Folder name inside ${explorerPath}`
              : "src/components",
            basePath: explorerPath,
            confirm: "Create",
          }),
      },
      { text: "Import media", onPress: chooseMedia },
      { text: "Cancel", style: "cancel" },
    ]);
  const addMenu = () =>
    Alert.alert("Add to project", "Choose an item", [
      {
        text: "Create file",
        onPress: () =>
          setModal({
            kind: "file",
            title: "Create file",
            hint: explorerPath
              ? `File name inside ${explorerPath}`
              : "src/file.js",
            basePath: explorerPath,
            confirm: "Create",
          }),
      },
      { text: "More", onPress: showAdditionalProjectActions },
      { text: "Cancel", style: "cancel" },
    ]);
  const changeSearch = async (text) => {
    setSearchText(text);
    if (!text) return editor.current?.clearSearch();
    try {
      await editor.current?.setSearch({ text });
    } catch {
      // The search input is plain text, so invalid regexes are not expected.
    }
  };
  const updateCursor = ({ head }) => {
    const position = editor.current?.offsetToPosition(head);
    if (position) {
      setCursor({ line: position.line + 1, column: position.column + 1 });
    }
  };
  const switchFile = (x) => {
    saveNow();
    openFile(x);
    setTreeOpen(false);
  };
  const openExplorerItem = (item) => {
    if (item.kind === "folder") {
      setExplorerPath(item.path);
      return;
    }
    if (item.kind === "file") switchFile(item.record);
  };
  const goToParentFolder = () => {
    setExplorerPath(explorerPath.split("/").slice(0, -1).join("/"));
  };
  const chooseMedia = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "video/*", "audio/*"],
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      for (const asset of result.assets) {
        await importMedia(project.id, asset, explorerPath);
      }
      await reload();
      Alert.alert(
        "Media added",
        "Selected media is stored with this project on your device.",
        [{ text: "Cancel", style: "cancel" }],
      );
    } catch (e) {
      Alert.alert("Could not add media", e.message, [
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };
  const showAdditionalFileActions = () =>
    Alert.alert("More file actions", file.path, [
      { text: "Import media", onPress: chooseMedia },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          Alert.alert("Delete file?", file.path, [
            { text: "Cancel", style: "cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: async () => {
                await deleteFile(file.id);
                await reload();
                const rest = (await listFiles(project.id)).filter(
                  (item) => item.kind === "file",
                );
                openFile(rest[0] || null);
              },
            },
          ]),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  const fileMenu = () =>
    Alert.alert(file.path, "File actions", [
      {
        text: "Rename",
        onPress: () =>
          setModal({
            kind: "rename",
            title: "Rename file",
            hint: "folder/file.js",
            value: file.path,
            confirm: "Rename",
          }),
      },
      { text: "More", onPress: showAdditionalFileActions },
      { text: "Cancel", style: "cancel" },
    ]);
  if (!file)
    return (
      <View
        style={[
          s.page,
          {
            backgroundColor: theme.bg,
            justifyContent: "center",
            alignItems: "center",
            padding: 28,
          },
        ]}>
        <TopSpace />
        <View style={s.emptyIcon}>
          <Ionicons name="document-outline" size={24} color="#806cff" />
        </View>
        <Text style={{ color: theme.text, fontSize: 18, fontWeight: "750" }}>
          {project.name}
        </Text>
        <Text
          style={{
            color: theme.muted,
            fontSize: 13,
            marginTop: 7,
            marginBottom: 20,
          }}>
          This project has no code files yet.
        </Text>
        <Pressable
          onPress={() =>
            setModal({
              kind: "file",
              title: "Create file",
              hint: explorerPath
                ? `File name inside ${explorerPath}`
                : "src/file.js",
              basePath: explorerPath,
              confirm: "Create",
            })
          }
          style={s.emptyButton}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "700" }}>
            Create a file
          </Text>
        </Pressable>
        <Pressable
          onPress={() =>
            setModal({
              kind: "folder",
              title: "Create folder",
              hint: explorerPath
                ? `Folder name inside ${explorerPath}`
                : "src/components",
              basePath: explorerPath,
              confirm: "Create",
            })
          }
          style={[
            s.emptyButton,
            { marginTop: 10, backgroundColor: theme.panel },
          ]}>
          <Ionicons name="folder-outline" size={17} color="#806cff" />
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            Create a folder
          </Text>
        </Pressable>
        <Pressable
          onPress={chooseMedia}
          style={[
            s.emptyButton,
            { marginTop: 10, backgroundColor: theme.panel },
          ]}>
          <Ionicons name="image-outline" size={17} color="#806cff" />
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            Import media
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTreeOpen((open) => !open)}
          style={[
            s.emptyButton,
            { marginTop: 10, backgroundColor: theme.panel },
          ]}>
          <Ionicons name="list-outline" size={17} color="#806cff" />
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            {treeOpen ? "Hide explorer" : "Open explorer"}
          </Text>
        </Pressable>
        {treeOpen && (
          <>
            {explorerPath ? (
              <Pressable
                onPress={goToParentFolder}
                style={[s.fileRow, { width: "100%", marginTop: 12 }]}>
                <Ionicons name="arrow-back" size={16} color={theme.muted} />
                <Text style={{ color: theme.soft, flex: 1 }}>
                  {explorerPath}
                </Text>
              </Pressable>
            ) : null}
            <FlatList
              style={{ width: "100%", maxHeight: 220, marginTop: 12 }}
              data={explorerItems}
              keyExtractor={(item) => item.path}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => openExplorerItem(item)}
                  style={[s.fileRow, { width: "100%" }]}>
                  <Ionicons
                    name={
                      item.kind === "asset"
                        ? "image-outline"
                        : item.kind === "folder"
                          ? "folder-outline"
                          : "document-text-outline"
                    }
                    size={16}
                    color={theme.muted}
                  />
                  <Text
                    numberOfLines={1}
                    style={{ color: theme.soft, flex: 1 }}>
                    {item.name}
                  </Text>
                  {item.kind === "folder" && (
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={theme.muted}
                    />
                  )}
                </Pressable>
              )}
            />
          </>
        )}
        <ModalInput
          visible={!!modal}
          title={modal?.title}
          hint={modal?.hint}
          confirm={modal?.confirm}
          theme={theme}
          onCancel={() => setModal(null)}
          onSubmit={create}
        />
      </View>
    );
  return (
    <KeyboardAvoidingView
      style={[s.page, { backgroundColor: theme.bg }]}
      behavior="padding">
      <TopSpace />
      <View style={[s.header, { borderColor: theme.line }]}>
        <Pressable
          onPress={async () => {
            if (treeOpen) {
              if (explorerPath) goToParentFolder();
              else setTreeOpen(false);
              return;
            }
            await saveNow();
            navigation.goBack();
          }}
          style={s.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={() => setTreeOpen(!treeOpen)}>
          <Text
            style={[s.projectTitle, { color: theme.text }]}
            numberOfLines={1}>
            {project.name}
          </Text>
          <Text style={[s.subTitle, { color: theme.muted }]}>
            {files.filter((item) => item.kind === "file").length} FILES ·{" "}
            {files.filter((item) => item.kind === "folder").length} FOLDERS ·{" "}
            {files.filter((item) => item.kind === "asset").length} MEDIA
          </Text>
        </Pressable>
        <Pressable onPress={addMenu} style={s.iconBtn}>
          <Ionicons name="add" size={23} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate("ProjectSettings")}
          style={s.iconBtn}>
          <Ionicons name="ellipsis-horizontal" size={20} color={theme.text} />
        </Pressable>
      </View>
      <View
        style={[
          s.editorTools,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <Pressable
          onPress={() => setTreeOpen((open) => !open)}
          style={s.editorTool}
          accessibilityLabel="Open file explorer">
          <Ionicons name="folder-open-outline" size={18} color="#806cff" />
        </Pressable>
        <Pressable
          onPress={() => editor.current?.undo()}
          style={s.editorTool}
          accessibilityLabel="Undo">
          <Ionicons name="arrow-undo" size={17} color={theme.muted} />
        </Pressable>
        <Pressable
          onPress={() => editor.current?.redo()}
          style={s.editorTool}
          accessibilityLabel="Redo">
          <Ionicons name="arrow-redo" size={17} color={theme.muted} />
        </Pressable>
        <Pressable
          onPress={() => setSearchOpen((open) => !open)}
          style={s.editorTool}
          accessibilityLabel="Find in file">
          <Ionicons
            name="search"
            size={18}
            color={searchOpen ? "#806cff" : theme.muted}
          />
        </Pressable>
        <Pressable
          onPress={() => editor.current?.indent()}
          style={s.editorTool}
          accessibilityLabel="Indent selection">
          <Ionicons
            name="return-down-forward-outline"
            size={17}
            color={theme.muted}
          />
        </Pressable>
        <View style={s.toolSpacer} />
        <Pressable
          onPress={() => navigation.navigate("AIChat")}
          style={s.editorTool}
          accessibilityLabel="Open assistant">
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={18}
            color={theme.muted}
          />
        </Pressable>
      </View>
      <View style={[s.modeTabs, { borderBottomColor: theme.line }]}>
        <View style={[s.modeTab, s.modeTabActive]}>
          <Ionicons name="code-slash" size={15} color={theme.text} />
          <Text style={[s.modeLabel, { color: theme.text }]}>Code</Text>
        </View>
        {file.path.toLowerCase().endsWith(".html") && (
          <Pressable
            onPress={async () => {
              await saveNow();
              navigation.navigate("Preview");
            }}
            style={s.modeTab}>
            <Ionicons name="rocket-outline" size={15} color={theme.muted} />
            <Text style={[s.modeLabel, { color: theme.muted }]}>Preview</Text>
          </Pressable>
        )}
      </View>
      {treeOpen && (
        <View
          style={[
            s.drawer,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <View style={s.drawerTop}>
            <View style={s.drawerHeading}>
              {explorerPath ? (
                <Pressable onPress={goToParentFolder} style={s.folderBack}>
                  <Ionicons name="arrow-back" size={17} color={theme.text} />
                </Pressable>
              ) : null}
              <Text
                style={[s.drawerTitle, { color: theme.text }]}
                numberOfLines={1}>
                {explorerPath || "Explorer"}
              </Text>
            </View>
            <Pressable onPress={() => setTreeOpen(false)}>
              <Ionicons name="close" size={20} color={theme.muted} />
            </Pressable>
          </View>
          <View style={s.drawerActions}>
            <Pressable
              onPress={() =>
                setModal({
                  kind: "file",
                  title: "Create file",
                  hint: explorerPath
                    ? `File name inside ${explorerPath}`
                    : "src/file.js",
                  basePath: explorerPath,
                  confirm: "Create",
                })
              }
              style={s.drawerAction}>
              <Ionicons name="document-outline" size={16} color="#806cff" />
              <Text style={{ color: theme.soft, fontSize: 12 }}>File</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                setModal({
                  kind: "folder",
                  title: "Create folder",
                  hint: explorerPath
                    ? `Folder name inside ${explorerPath}`
                    : "src/components",
                  basePath: explorerPath,
                  confirm: "Create",
                })
              }
              style={s.drawerAction}>
              <Ionicons name="folder-outline" size={16} color="#806cff" />
              <Text style={{ color: theme.soft, fontSize: 12 }}>Folder</Text>
            </Pressable>
          </View>
          <FlatList
            data={explorerItems}
            keyExtractor={(item) => item.path}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => openExplorerItem(item)}
                onLongPress={
                  item.record
                    ? () =>
                        Alert.alert(item.path, "File actions", [
                          {
                            text: "Rename",
                            onPress: () =>
                              setModal({
                                kind: "rename",
                                title:
                                  item.kind === "folder"
                                    ? "Rename folder"
                                    : item.kind === "asset"
                                      ? "Rename media"
                                      : "Rename file",
                                hint: "path/file.js",
                                value: item.path,
                                fileId: item.record.id,
                                confirm: "Rename",
                              }),
                          },
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: async () => {
                              if (item.kind === "asset") {
                                await deleteMedia(item.record.id);
                              } else {
                                await deleteFile(item.record.id);
                              }
                              await reload();
                            },
                          },
                          { text: "Cancel", style: "cancel" },
                        ])
                    : undefined
                }
                style={[
                  s.fileRow,
                  item.record?.id === file?.id && {
                    backgroundColor: "#6248ff19",
                  },
                ]}>
                <Ionicons
                  name={
                    item.kind === "asset"
                      ? "image-outline"
                      : item.kind === "folder"
                        ? "folder-outline"
                        : "document-text-outline"
                  }
                  size={16}
                  color={item.record?.id === file?.id ? "#806cff" : theme.muted}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    color:
                      item.record?.id === file?.id ? "#806cff" : theme.soft,
                    fontSize: 13,
                    flex: 1,
                  }}>
                  {item.name}
                </Text>
                {item.kind === "folder" && (
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={theme.muted}
                  />
                )}
              </Pressable>
            )}
          />
        </View>
      )}
      <View
        style={[
          s.fileBar,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <Ionicons name="document-text-outline" size={15} color={theme.muted} />
        <Text numberOfLines={1} style={[s.fileName, { color: theme.soft }]}>
          {file.path}
        </Text>
        <View style={[s.languageBadge, { backgroundColor: theme.raised }]}>
          <Text style={[s.languageText, { color: theme.muted }]}>
            {(languageForPath(file.path) || "text").toUpperCase()}
          </Text>
        </View>
        <Pressable onPress={fileMenu} style={s.smallIcon}>
          <Ionicons name="ellipsis-vertical" size={16} color={theme.muted} />
        </Pressable>
      </View>
      {searchOpen && (
        <View
          style={[
            s.searchRow,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <Ionicons name="search" size={17} color={theme.muted} />
          <TextInput
            value={searchText}
            onChangeText={changeSearch}
            placeholder="Find in file"
            placeholderTextColor={theme.muted}
            autoCapitalize="none"
            style={[s.searchInput, { color: theme.text }]}
          />
          <Pressable
            onPress={() => editor.current?.findPrevious()}
            style={s.smallIcon}>
            <Ionicons name="chevron-up" size={17} color={theme.muted} />
          </Pressable>
          <Pressable
            onPress={() => editor.current?.findNext()}
            style={s.smallIcon}>
            <Ionicons name="chevron-down" size={17} color={theme.muted} />
          </Pressable>
          <Pressable
            onPress={() => {
              editor.current?.clearSearch();
              setSearchText("");
              setSearchOpen(false);
            }}
            style={s.smallIcon}>
            <Ionicons name="close" size={17} color={theme.muted} />
          </Pressable>
        </View>
      )}
      <CodeEditor
        key={file.id}
        ref={editor}
        style={s.editor}
        initialValue={file.content}
        language={languageForPath(file.path)}
        theme={theme.dark ? githubDark : githubLight}
        fontSize={14}
        lineHeight={1.55}
        contentInsets={EDITOR_INSETS}
        textPadding={12}
        lineNumbers
        autoIndent
        autoCloseBrackets
        avoidKeyboard
        suggestions="off"
        highlightActiveLine
        matchBrackets
        softWrap
        scrollEnabled
        insertSpaces
        tabSize={2}
        placeholder="Start writing…"
        onChange={changed}
        onSelectionChange={updateCursor}
        onBlur={saveNow}
      />
      <View style={[s.toolbar]}>
        <Text style={[s.cursorStatus, { color: theme.muted }]}>
          Ln {cursor.line}, Col {cursor.column}
        </Text>
        <View style={s.toolSpacer} />
        <View style={s.saveStatus}>
          <View style={[s.statusDot, saving && s.statusDotSaving]} />
          <Text
            style={{
              color: saving ? "#d2a86c" : "#75c69a",
              fontSize: 11,
              fontWeight: "600",
            }}>
            {saving ? "Saving…" : "Saved"}
          </Text>
        </View>
      </View>
      <ModalInput
        visible={!!modal}
        title={modal?.title}
        hint={modal?.hint}
        value={modal?.value}
        confirm={modal?.confirm}
        theme={theme}
        onCancel={() => setModal(null)}
        onSubmit={(val) => {
          if (!val.trim()) return;
          if (modal.kind === "rename") {
            const targetId = modal.fileId || file?.id;
            renameFile(targetId, val)
              .then(async () => {
                await reload();
                if (file?.id === targetId) {
                  openFile({ ...file, path: val });
                }
              })
              .then(() => {
                setModal(null);
              })
              .catch((e) =>
                Alert.alert("Could not rename file", e.message, [
                  { text: "Cancel", style: "cancel" },
                ]),
              );
          } else create(val.trim());
        }}
      />
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#6248ff18",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  emptyButton: {
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#6248ff",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  header: {
    minHeight: 63,
    borderBottomWidth: 1,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  iconBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  projectTitle: { fontSize: 16, fontWeight: "750" },
  subTitle: { fontSize: 9, letterSpacing: 1.1, marginTop: 3 },
  fileBar: {
    minHeight: 44,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 9,
  },
  fileExplorer: { width: 24, alignItems: "center" },
  fileName: { fontSize: 12, flex: 1 },
  languageBadge: {
    minHeight: 23,
    borderRadius: 7,
    paddingHorizontal: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  languageText: { fontSize: 9, fontWeight: "700", letterSpacing: 0.4 },
  smallIcon: { padding: 7 },
  editor: { flex: 1 },
  toolbar: {
    minHeight: 25,
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 14,
    marginTop: 6,
    marginBottom: 8,
    paddingHorizontal: 14,
  },
  editorTools: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 15,
    marginHorizontal: 12,
    marginTop: 7,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  editorTool: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  toolSpacer: { flex: 1 },
  modeTabs: {
    minHeight: 42,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
    marginBottom: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modeTab: {
    minHeight: 31,
    borderRadius: 10,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  modeTabActive: { backgroundColor: "#6248ff16" },
  modeLabel: { fontSize: 12, fontWeight: "600" },
  cursorStatus: { fontSize: 10, fontVariant: ["tabular-nums"] },
  saveStatus: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#75c69a",
  },
  statusDotSaving: { backgroundColor: "#d2a86c" },
  drawer: {
    position: "absolute",
    zIndex: 5,
    top: 210,
    bottom: 48,
    left: 8,
    width: "78%",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    elevation: 9,
  },
  drawerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  drawerHeading: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  folderBack: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerTitle: { fontSize: 14, fontWeight: "700" },
  drawerActions: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 6,
    paddingBottom: 8,
  },
  drawerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: "#6248ff12",
  },
  fileRow: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 9,
    borderRadius: 9,
  },
  searchRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderBottomWidth: 1,
    paddingHorizontal: 10,
  },
  searchInput: { flex: 1, minHeight: 40, fontSize: 13 },
});
