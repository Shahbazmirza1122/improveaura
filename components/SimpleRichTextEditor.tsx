import React, { useRef, useEffect } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Eraser,
} from "lucide-react";

interface SimpleRichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

/**
 * A compact formatting toolbar + contentEditable field for a single block of
 * HTML (bold/italic/lists/alignment/links) — the lightweight counterpart to
 * RichTextEditor.tsx's full row/column page builder, for fields like a
 * product's short description that just need basic text formatting rather
 * than a whole designable layout.
 */
const SimpleRichTextEditor: React.FC<SimpleRichTextEditorProps> = ({
  value,
  onChange,
  placeholder = "Write a description...",
  minHeight = "140px",
}) => {
  const editableRef = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);

  // Set the initial HTML once on mount only. The parent should pass a stable
  // `key` (e.g. the record id) when switching records so this remounts fresh
  // instead of fighting a controlled re-render mid-edit.
  useEffect(() => {
    if (editableRef.current) {
      editableRef.current.innerHTML = value || "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editableRef.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0);
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const emitChange = () => {
    if (editableRef.current) onChange(editableRef.current.innerHTML);
  };

  const exec = (command: string, commandValue?: string) => {
    editableRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, commandValue);
    saveSelection();
    emitChange();
  };

  const handleLink = () => {
    const url = window.prompt("Enter a URL");
    if (url) exec("createLink", url);
  };

  const btnClass = "p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors";

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-white border-b border-gray-200 px-2 py-1.5 flex flex-wrap gap-0.5 items-center">
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")} className={btnClass} title="Bold">
          <Bold size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")} className={btnClass} title="Italic">
          <Italic size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")} className={btnClass} title="Underline">
          <Underline size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("strikeThrough")} className={btnClass} title="Strikethrough">
          <Strikethrough size={16} />
        </button>

        <div className="h-5 w-px bg-gray-200 mx-1.5" />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertUnorderedList")} className={btnClass} title="Bulleted List">
          <List size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertOrderedList")} className={btnClass} title="Numbered List">
          <ListOrdered size={16} />
        </button>

        <div className="h-5 w-px bg-gray-200 mx-1.5" />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("justifyLeft")} className={btnClass} title="Align Left">
          <AlignLeft size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("justifyCenter")} className={btnClass} title="Align Center">
          <AlignCenter size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("justifyRight")} className={btnClass} title="Align Right">
          <AlignRight size={16} />
        </button>

        <div className="h-5 w-px bg-gray-200 mx-1.5" />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleLink} className={btnClass} title="Insert Link">
          <LinkIcon size={16} />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("removeFormat")} className={btnClass} title="Clear Formatting">
          <Eraser size={16} />
        </button>
      </div>

      <div
        ref={editableRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={() => {
          saveSelection();
          emitChange();
        }}
        onMouseUp={saveSelection}
        onKeyUp={saveSelection}
        data-placeholder={placeholder}
        className="simple-rte-editable px-4 py-3 text-sm text-gray-800 focus:outline-none prose prose-sm max-w-none"
        style={{ minHeight }}
      />
      <style>{`
        .simple-rte-editable:empty:before { content: attr(data-placeholder); color: #9ca3af; pointer-events: none; }
        .simple-rte-editable ul { list-style: disc; padding-left: 1.5rem; }
        .simple-rte-editable ol { list-style: decimal; padding-left: 1.5rem; }
      `}</style>
    </div>
  );
};

export default SimpleRichTextEditor;
