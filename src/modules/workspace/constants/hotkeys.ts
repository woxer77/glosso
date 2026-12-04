export interface HotkeyShortcutDefinition {
  id: string;
  keys: readonly string[];
  alternateKeys?: readonly (readonly string[])[];
  action: string;
  description: string;
  scope: "player" | "modal" | "typing";
}

export const VOLUME_HOTKEY_STEP = 10;

export const PLAYER_HOTKEY_HINTS: readonly HotkeyShortcutDefinition[] = [
  {
    id: "play-pause",
    keys: ["Ctrl", "Space"],
    action: "Play / Pause",
    description: "Toggle video playback",
    scope: "player",
  },
  {
    id: "seek-step",
    keys: ["Ctrl", "Alt", "← / →"],
    action: "Rewind / Forward 5s",
    description: "Seek video backward or forward by 5 seconds",
    scope: "player",
  },
  {
    id: "volume-step",
    keys: ["Ctrl", "Alt", "↑ / ↓"],
    action: "Volume Up / Down",
    description: "Adjust player volume by 10%",
    scope: "player",
  },
] as const;

export const WORKSPACE_HOTKEYS: readonly HotkeyShortcutDefinition[] = [
  ...PLAYER_HOTKEY_HINTS,
  {
    id: "add-expression",
    keys: ["Ctrl", "Alt", "Q"],
    action: "Add New Expression",
    description: "Open modal to add a new expression",
    scope: "modal",
  },
  {
    id: "add-word",
    keys: ["Ctrl", "Alt", "E"],
    action: "Add New Word",
    description: "Open modal to add a new word",
    scope: "modal",
  },
  {
    id: "quick-translate",
    keys: ["Alt", "T"],
    alternateKeys: [["Ctrl", "Alt", "T"]],
    action: "Quick Translate",
    description: "Toggle instant translation modal",
    scope: "modal",
  },
  {
    id: "notes",
    keys: ["Alt", "N"],
    alternateKeys: [["Ctrl", "Alt", "N"]],
    action: "Notes",
    description: "Toggle personal notes modal",
    scope: "modal",
  },
  {
    id: "submit-sentence",
    keys: ["Enter"],
    action: "Submit Translation",
    description: "Submit typed sentence from typing bar to history",
    scope: "typing",
  },
  {
    id: "hotkeys-reference",
    keys: ["?"],
    action: "Hotkeys Reference",
    description: "Toggle this keyboard shortcuts cheatsheet",
    scope: "modal",
  },
] as const;

export interface HotkeyKeyboardEventLike {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  code: string;
  key: string;
}

export function isCtrlSpaceHotkey(e: HotkeyKeyboardEventLike): boolean {
  return (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "Space";
}

export function isCtrlAltKeyHotkey(e: HotkeyKeyboardEventLike, code: string): boolean {
  return (e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.code === code;
}
