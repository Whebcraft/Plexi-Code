import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BackHandler,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
  Keyboard,
} from "react-native";
import { CodeEditor, githubDark, githubLight } from "react-native-codepad";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import {
  KeyboardStickyView,
  useKeyboardState,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
import EditorToolbar from "../components/EditorToolbar";
import ModalInput from "../components/ModalInput";
import TopSpace from "../components/TopSpace";
import { colors, getTheme } from "../theme/palette";
import OptionMenu from "../components/OptionMenu";
import FastTouch from "../components/FastTouch";
import FileIcon from "../components/FileIcon";
import BackBtn from "../components/BackBtn";

const EDITOR_TOP_INSET = 10;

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

const options = [
  {
    label: "Rename",
    value: "rename",
    icon: "return-down-back",
  },
  {
    label: "Import media",
    value: "import",
    icon: "images-outline",
  },
  {
    label: "Delete",
    value: "delete",
    icon: "trash-outline",
  },
  {
    label: "Cancel",
    value: "cancel",
    icon: "close",
  },
];

const project_options = [
  {
    label: "Create File",
    value: "create-file",
    icon: "document-attach-outline",
  },
  {
    label: "Import media",
    value: "import",
    icon: "images-outline",
  },
  {
    label: "Create Folder",
    value: "create-folder",
    icon: "folder-open-outline",
  },
  {
    label: "Cancel",
    value: "cancel",
    icon: "close",
  },
];

export default function EditorScreen() {
  const navigation = useNavigation();

  const themeMode = useAppStore((x) => x.themeMode);
  const theme = getTheme(themeMode);

  const keyboardVisible = useKeyboardState((x) => x.isVisible);
  const safe = useSafeAreaInsets();

  const [menuVisible, setMenuVisible] = useState(false);
  const [othermenuVisible, setOthermenuVisible] = useState(false);

  const editor = useRef(null),
    timer = useRef(null);
  const project = useAppStore((x) => x.activeProject),
    file = useAppStore((x) => x.activeFile),
    openFile = useAppStore((x) => x.openFile),
    openProject = useAppStore((x) => x.openProject);
  const [files, setFiles] = useState([]),
    [toolbarHeight, setToolbarHeight] = useState(0),
    [cursor, setCursor] = useState({ line: 1, column: 1 }),
    [modal, setModal] = useState(null),
    [saving, setSaving] = useState(false),
    [treeOpen, setTreeOpen] = useState(false),
    [explorerPath, setExplorerPath] = useState(""),
    [searchOpen, setSearchOpen] = useState(false),
    [searchText, setSearchText] = useState("");
  const lift = keyboardVisible ? 0 : safe.bottom;
  const editorInsets = useMemo(
    () => ({ top: EDITOR_TOP_INSET, bottom: toolbarHeight + lift }),
    [toolbarHeight, lift],
  );
  const keyboardOffset = useMemo(
    () => ({ closed: -safe.bottom, opened: 0 }),
    [safe.bottom],
  );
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

  useEffect(() => {
    Keyboard.dismiss();
  }, [treeOpen]);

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
      Alert.alert("Media added", "Selected media is stored in this project.", [
        { text: "Okay", style: "cancel" },
      ]);
    } catch (e) {
      Alert.alert("Could not add media", e.message, [
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const handleOptions = (item) => {
    const action = item;

    if (action === "rename") {
      setModal({
        kind: "rename",
        title: "Rename file",
        hint: "folder/file.js",
        value: file.path,
        confirm: "Rename",
      });
    }

    if (action === "import") {
      chooseMedia();
    }

    if (action === "delete") {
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
      ]);
    }

    if (action === "cancel") {
      setMenuVisible(false);
    }
  };

  const handleOptionsNew = (item) => {
    const action = item;

    if (action === "create-file") {
      setModal({
        kind: "file",
        title: "Create file",
        hint: explorerPath ? `File name inside ${explorerPath}` : "src/file.js",
        basePath: explorerPath,
        confirm: "Create",
      });
    }

    if (action === "import") {
      chooseMedia();
    }

    if (action === "create-folder") {
      setModal({
        kind: "folder",
        title: "Create folder",
        hint: explorerPath
          ? `Folder name inside ${explorerPath}`
          : "src/components",
        basePath: explorerPath,
        confirm: "Create",
      });
    }

    if (action === "cancel") {
      setOthermenuVisible(false);
    }
  };

  const toolBariconSize = 25;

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
        <FastTouch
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
        </FastTouch>
        <FastTouch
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
        </FastTouch>
        <FastTouch
          onPress={chooseMedia}
          style={[
            s.emptyButton,
            { marginTop: 10, backgroundColor: theme.panel },
          ]}>
          <Ionicons name="image-outline" size={17} color="#806cff" />
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            Import media
          </Text>
        </FastTouch>
        <FastTouch
          onPress={() => setTreeOpen((open) => !open)}
          style={[
            s.emptyButton,
            { marginTop: 10, backgroundColor: theme.panel },
          ]}>
          <Ionicons name="list-outline" size={17} color="#806cff" />
          <Text style={{ color: theme.text, fontWeight: "700" }}>
            {treeOpen ? "Hide explorer" : "Open explorer"}
          </Text>
        </FastTouch>
        {treeOpen && (
          <>
            {explorerPath ? (
              <FastTouch
                onPress={goToParentFolder}
                style={[s.fileRow, { width: "100%", marginTop: 12 }]}>
                <Ionicons name="arrow-back" size={16} color={theme.muted} />
                <Text style={{ color: theme.soft, flex: 1 }}>
                  {explorerPath}
                </Text>
              </FastTouch>
            ) : null}
            <FlatList
              style={{ width: "100%", maxHeight: 220, marginTop: 12 }}
              data={explorerItems}
              keyExtractor={(item) => item.path}
              renderItem={({ item }) => (
                <FastTouch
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
                      size={20}
                      color={theme.soft}
                    />
                  )}
                </FastTouch>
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
    <View style={[s.page, { backgroundColor: theme.bg }]}>
      <TopSpace />
      <View style={[s.header, { borderColor: theme.line }]}>
        <BackBtn
          onPress={async () => {
            if (treeOpen) {
              if (explorerPath) goToParentFolder();
              else setTreeOpen(false);
              return;
            }
            await saveNow();
            navigation.goBack();
          }}
          theme={theme}
        />
        <FastTouch style={{ flex: 1 }} onPress={() => setTreeOpen(!treeOpen)}>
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
        </FastTouch>
        <FastTouch
          onPress={() => setOthermenuVisible(true)}
          style={[
            s.iconBtn,
            {
              backgroundColor: theme.raised,
              borderColor: theme.line,
            },
          ]}>
          <Ionicons name="add-outline" size={20} color={theme.text} />
        </FastTouch>
        <FastTouch
          onPress={() => navigation.navigate("ProjectSettings")}
          style={[
            s.iconBtn,
            {
              backgroundColor: theme.raised,
              borderColor: theme.line,
            },
          ]}>
          <Ionicons name="settings-outline" size={20} color={theme.text} />
        </FastTouch>
      </View>
      <View
        style={[
          s.editorTools,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <FastTouch
          onPress={() => setTreeOpen((open) => !open)}
          style={s.editorTool}
          accessibilityLabel="Open file explorer">
          <Ionicons
            name={treeOpen ? "folder-open" : "folder-outline"}
            size={toolBariconSize}
            color="#806cff"
          />
        </FastTouch>

        <View
          style={[
            s.editorToolsSpacer,
            {
              backgroundColor: theme.muted,
            },
          ]}
        />

        <FastTouch
          onPress={() => editor.current?.undo()}
          style={s.editorTool}
          accessibilityLabel="Undo">
          <Ionicons
            name="arrow-undo"
            size={toolBariconSize}
            color={theme.muted}
          />
        </FastTouch>
        <FastTouch
          onPress={() => editor.current?.redo()}
          style={s.editorTool}
          accessibilityLabel="Redo">
          <Ionicons
            name="arrow-redo"
            size={toolBariconSize}
            color={theme.muted}
          />
        </FastTouch>

        <View
          style={[
            s.editorToolsSpacer,
            {
              backgroundColor: theme.muted,
            },
          ]}
        />

        <FastTouch
          onPress={() => setSearchOpen((open) => !open)}
          style={s.editorTool}
          accessibilityLabel="Find in file">
          <Ionicons
            name="search"
            size={toolBariconSize}
            color={searchOpen ? "#806cff" : theme.muted}
          />
        </FastTouch>

        <View
          style={[
            s.editorToolsSpacer,
            {
              backgroundColor: theme.muted,
            },
          ]}
        />

        {file.path.toLowerCase().endsWith(".html") && (
          <FastTouch
            onPress={async () => {
              await saveNow();
              navigation.navigate("Preview");
            }}
            style={[
              s.editorToolRun,
              {
                backgroundColor: theme.bg,
              },
            ]}>
            <Ionicons name="play" size={18} color={theme.primary} />
            <Text
              style={[
                s.editorToolText,
                {
                  color: theme.soft,
                },
              ]}>
              Run
            </Text>
          </FastTouch>
        )}
        <View style={s.toolSpacer} />
        <FastTouch
          onPress={() => navigation.navigate("AIChat")}
          style={s.editorTool}
          accessibilityLabel="Open assistant">
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={toolBariconSize}
            color={theme.muted}
          />
        </FastTouch>
      </View>
      {treeOpen && (
        <View
          style={[
            s.drawer,
            { backgroundColor: theme.panel, borderColor: theme.line },
          ]}>
          <View
            style={[
              s.drawerTop,
              {
                borderBottomColor: theme.line,
              },
            ]}>
            <View style={s.drawerHeading}>
              {explorerPath ? (
                <FastTouch onPress={goToParentFolder} style={s.folderBack}>
                  <Ionicons name="arrow-back" size={17} color={theme.text} />
                </FastTouch>
              ) : null}
              <Text
                style={[s.drawerTitle, { color: theme.text }]}
                numberOfLines={1}>
                {explorerPath || "Explorer"}
              </Text>
            </View>
            <FastTouch onPress={() => setTreeOpen(false)}>
              <Ionicons name="close" size={24} color={theme.soft} />
            </FastTouch>
          </View>
          <View style={s.drawerActions}>
            <FastTouch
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
              <Text style={{ color: theme.soft, fontSize: 12 }}>New File</Text>
            </FastTouch>
            <FastTouch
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
              <Text style={{ color: theme.soft, fontSize: 12 }}>
                New Folder
              </Text>
            </FastTouch>
          </View>
          <FlatList
            data={explorerItems}
            keyExtractor={(item) => item.path}
            renderItem={({ item }) => (
              <FastTouch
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
                {item.kind === "asset" && (
                  <Ionicons
                    name={"image-outline"}
                    size={20}
                    color={
                      item.record?.id === file?.id ? "#806cff" : theme.soft
                    }
                  />
                )}

                {item.kind === "folder" && (
                  <Ionicons
                    name={"folder-outline"}
                    size={20}
                    color={
                      item.record?.id === file?.id ? "#806cff" : theme.soft
                    }
                  />
                )}

                {item.kind === "file" && (
                  <FileIcon filename={item.name} size={20} />
                )}

                <Text
                  numberOfLines={1}
                  style={{
                    color:
                      item.record?.id === file?.id ? "#806cff" : theme.soft,
                    fontSize: 14,
                    flex: 1,
                    fontWeight: "bold",
                  }}>
                  {item.name}
                </Text>
                {item.kind === "folder" && (
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={theme.soft}
                  />
                )}
              </FastTouch>
            )}
          />
        </View>
      )}
      <View
        style={[
          s.fileBar,
          { backgroundColor: theme.panel, borderColor: theme.line },
        ]}>
        <FileIcon filename={file.path} size={20} />
        <Text numberOfLines={1} style={[s.fileName, { color: theme.soft }]}>
          {file.path}
        </Text>
        <View style={[s.languageBadge, { backgroundColor: theme.raised }]}>
          <Text style={[s.languageText, { color: theme.muted }]}>
            {(languageForPath(file.path) || "text").toUpperCase()}
          </Text>
        </View>
        <FastTouch onPress={() => setMenuVisible(true)} style={s.smallIcon}>
          <Ionicons name="ellipsis-vertical" size={16} color={theme.soft} />
        </FastTouch>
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
          <FastTouch
            onPress={() => editor.current?.findPrevious()}
            style={s.smallIcon}>
            <Ionicons name="chevron-up" size={17} color={theme.muted} />
          </FastTouch>
          <FastTouch
            onPress={() => editor.current?.findNext()}
            style={s.smallIcon}>
            <Ionicons name="chevron-down" size={17} color={theme.muted} />
          </FastTouch>
          <FastTouch
            onPress={() => {
              editor.current?.clearSearch();
              setSearchText("");
              setSearchOpen(false);
            }}
            style={s.smallIcon}>
            <Ionicons name="close" size={17} color={theme.muted} />
          </FastTouch>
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
        contentInsets={editorInsets}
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
        autoFocus
        tabSize={2}
        placeholder="Start coding..."
        onChange={changed}
        onSelectionChange={updateCursor}
        onBlur={saveNow}
      />
      <KeyboardStickyView offset={keyboardOffset} style={s.sticky}>
        <View
          onLayout={(event) =>
            setToolbarHeight(event.nativeEvent.layout.height)
          }
          style={{ backgroundColor: theme.bg }}>
          <View
            style={[
              s.toolbar,
              { backgroundColor: theme.bg, borderTopColor: theme.line },
            ]}>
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

          {keyboardVisible && (
            <EditorToolbar
              editor={editor}
              language={languageForPath(file.path) || "text"}
              theme={theme}
            />
          )}
        </View>
      </KeyboardStickyView>

      <OptionMenu
        visible={menuVisible}
        title="File options"
        options={options}
        height={0.4}
        onSelect={handleOptions}
        onClose={() => setMenuVisible(false)}
        theme={theme}
      />

      <OptionMenu
        visible={othermenuVisible}
        title="Add to project"
        options={project_options}
        height={0.4}
        onSelect={handleOptionsNew}
        onClose={() => setOthermenuVisible(false)}
        theme={theme}
      />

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
    </View>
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
    gap: 10,
  },
  iconBtn: {
    width: 35,
    height: 35,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  projectTitle: { fontSize: 16, fontWeight: "750" },
  subTitle: { fontSize: 8, letterSpacing: 1.1, marginTop: 1 },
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
  fileName: { fontSize: 13, flex: 1 },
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
  sticky: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
  },
  toolbar: {
    minHeight: 25,
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 14,
    marginTop: 6,
    marginBottom: 8,
    paddingHorizontal: 14,
  },
  editorToolsSpacer: {
    height: 27,
    width: 2,
    opacity: 0.3,
  },
  editorTools: {
    minHeight: 46,
    marginHorizontal: 0,
    marginVertical: 2,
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
  editorToolRun: {
    flexDirection: "row",
    alignContent: "center",
    alignItems: "center",
    marginLeft: 5,
    width: "auto",
    paddingHorizontal: 12,
    gap: 4,
    height: 30,
    borderRadius: 10,
    justifyContent: "center",
  },
  editorToolText: { fontSize: 12, fontWeight: "bold" },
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
    top: 200,
    bottom: 48,
    left: 5,
    width: "97%",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    elevation: 9,
  },
  drawerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    marginBottom: 10,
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
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 9,
    borderRadius: 9,
    paddingVertical: 16,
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
