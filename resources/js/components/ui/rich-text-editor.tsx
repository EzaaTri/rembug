"use client";

import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MentionDropdown } from '@/components/ui/mention-dropdown';
import { type MentionUser, useUserMentionSearch } from '@/hooks/use-user-mention-search';

type Props = {
  value: string;
  onChange: (html: string) => void;
  className?: string;
  disabled?: boolean;
};

type EditorMentionState = {
  from: number;
  to: number;
  query: string;
  top: number;
  left: number;
};

function getMentionFromEditor(
  editor: Editor,
  containerEl: HTMLDivElement | null,
): EditorMentionState | null {
  const { selection } = editor.state;
  if (!selection.empty) return null;

  const { $from } = selection;
  const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\0', '\0');
  const match = textBefore.match(/(?:^|\s)@([a-zA-Z0-9_.-]{0,30})$/);
  if (!match) return null;

  const query = match[1];
  const to = selection.from;
  const from = to - query.length - 1;

  // Hitung posisi tepat di bawah karakter '@' relatif terhadap kontainer editor
  let top = 40;
  let left = 12;
  if (containerEl) {
    try {
      const coords = editor.view.coordsAtPos(from);
      const rect = containerEl.getBoundingClientRect();
      const dropdownWidth = 256;
      const maxLeft = Math.max(0, rect.width - dropdownWidth);
      top = Math.max(0, coords.bottom - rect.top + 4);
      left = Math.min(Math.max(0, coords.left - rect.left), maxLeft);
    } catch {
      // Gunakan posisi default jika koordinat belum tersedia
    }
  }

  return { from, to, query, top, left };
}

export function RichTextEditor({ value, onChange, className = '', disabled = false }: Props) {
  const isSyncing = useRef(false);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [mention, setMention] = useState<EditorMentionState | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { users, loading } = useUserMentionSearch(mention ? mention.query : null);

  const mentionRef = useRef<EditorMentionState | null>(null);
  const usersRef = useRef<MentionUser[]>([]);
  const selectedIndexRef = useRef(0);
  const editorRef = useRef<Editor | null>(null);

  mentionRef.current = mention;
  usersRef.current = users;
  selectedIndexRef.current = selectedIndex;

  useEffect(() => {
    setSelectedIndex(0);
  }, [mention?.query, users.length]);

  const handleSelectMention = useCallback((user: MentionUser) => {
    const activeMention = mentionRef.current;
    const currentEditor = editorRef.current;
    if (!activeMention || !currentEditor) return;

    currentEditor
      .chain()
      .focus()
      .insertContentAt({ from: activeMention.from, to: activeMention.to }, `@${user.username} `)
      .run();

    setMention(null);
  }, []);

  const editor = useEditor({
    extensions: [StarterKit],
    content: value,
    editorProps: {
      attributes: {
        class: 'focus:outline-none prose prose-sm',
      },
      handleKeyDown: (_view, event) => {
        const activeMention = mentionRef.current;
        const activeUsers = usersRef.current;
        if (!activeMention) return false;

        if (event.key === 'Escape') {
          event.preventDefault();
          setMention(null);
          return true;
        }

        if (activeUsers.length === 0) return false;

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % activeUsers.length);
          return true;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + activeUsers.length) % activeUsers.length);
          return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          event.preventDefault();
          const target = activeUsers[selectedIndexRef.current] ?? activeUsers[0];
          if (target) handleSelectMention(target);
          return true;
        }

        return false;
      },
    },
    onUpdate: ({ editor: ed }: { editor: Editor }) => {
      if (!isSyncing.current) {
        onChange(ed.getHTML());
      }
      setIsBold(ed.isActive('bold'));
      setIsItalic(ed.isActive('italic'));
      setMention(getMentionFromEditor(ed, editorContainerRef.current));
    },
    onSelectionUpdate: ({ editor: ed }: { editor: Editor }) => {
      setIsBold(ed.isActive('bold'));
      setIsItalic(ed.isActive('italic'));
      setMention(getMentionFromEditor(ed, editorContainerRef.current));
    },
    onBlur: () => {
      setTimeout(() => setMention(null), 150);
    },
    onCreate: ({ editor: ed }: { editor: Editor }) => {
      editorRef.current = ed;
      if (value) {
        isSyncing.current = true;
        ed.commands.setContent(value);
        isSyncing.current = false;
      }
      onChange(ed.getHTML());
      setIsBold(ed.isActive('bold'));
      setIsItalic(ed.isActive('italic'));
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (editor && !isSyncing.current && editor.getHTML() !== value) {
      isSyncing.current = true;
      editor.commands.setContent(value || '');
      isSyncing.current = false;
    }
  }, [editor, value]);

  const editorClass = `min-h-[220px] rounded-md border border-input bg-transparent p-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 leading-relaxed ${disabled ? 'disabled:cursor-not-allowed disabled:opacity-50' : ''} ${className}`;

  return (
    <div className="relative flex flex-col gap-1">
      {!disabled && (
        <div className="flex items-center justify-between gap-1 px-2 py-1.5 border-b border-input bg-muted/50 rounded-t-md">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                editor?.commands.focus();
                editor?.commands.toggleBold();
                if (editor) setIsBold(editor.isActive('bold'));
              }}
              className={`p-1.5 rounded hover:bg-accent transition-colors ${isBold ? 'bg-accent' : ''}`}
              disabled={disabled}
              title="Bold (Ctrl+B)"
            >
              <Bold className={`w-4 h-4 ${isBold ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                editor?.commands.focus();
                editor?.commands.toggleItalic();
                if (editor) setIsItalic(editor.isActive('italic'));
              }}
              className={`p-1.5 rounded hover:bg-accent transition-colors ${isItalic ? 'bg-accent' : ''}`}
              disabled={disabled}
              title="Italic (Ctrl+I)"
            >
              <Italic className={`w-4 h-4 ${isItalic ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
            </button>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Ketik <span className="font-medium text-foreground">@username</span> untuk menyebut pengguna
          </span>
        </div>
      )}
      <div ref={editorContainerRef} className="relative">
        <div className={editorClass}>
          <EditorContent editor={editor} />
        </div>
        {mention && !disabled && (
          <MentionDropdown
            users={users}
            loading={loading}
            selectedIndex={selectedIndex}
            onSelect={handleSelectMention}
            onHover={setSelectedIndex}
            className="mt-0"
            style={{ top: mention.top, left: mention.left }}
          />
        )}
      </div>
    </div>
  );
}
