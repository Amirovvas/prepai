"use client";

import { javascript } from "@codemirror/lang-javascript";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { useSyncExternalStore } from "react";

const extensions = [
  javascript(),
  EditorView.lineWrapping,
  EditorView.contentAttributes.of({ "aria-label": "Редактор кода" }),
  EditorView.theme({ "&": { fontSize: "14px" }, ".cm-content, .cm-gutters": { fontFamily: "var(--font-code), monospace", fontVariantLigatures: "none" } }),
];

const isDark = () => document.documentElement.dataset.theme === "dark";
function onTheme(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => o.disconnect();
}

export default function CodeEditor({ value, onChange, readOnly }: { value: string; onChange?: (v: string) => void; readOnly?: boolean }) {
  const dark = useSyncExternalStore(onTheme, isDark, () => false);
  return (
    <CodeMirror value={value} onChange={onChange} readOnly={readOnly} theme={dark ? "dark" : "light"} extensions={extensions}
      minHeight={readOnly ? undefined : "320px"} maxHeight="60vh" className="overflow-hidden rounded-md border border-line" />
  );
}
