"use client";

import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { usePage } from '@inertiajs/react';

type Props = {
  value: string;
  onChange: (html: string) => void;
  className?: string;
  disabled?: boolean;
};

export function RichTextEditor({ value, onChange, className = '', disabled = false }: Props) {
  const { csrf_token } = usePage().props as { csrf_token?: string };
  const isSyncing = useRef(false);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'focus:outline-none prose prose-sm',
      },
    },
    onUpdate: ({ editor }: { editor: Editor }) => {
      if (!isSyncing.current) {
        onChange(editor.getHTML());
      }
      setIsBold(editor.isActive('bold'));
      setIsItalic(editor.isActive('italic'));
    },
    onSelectionUpdate: ({ editor }: { editor: Editor }) => {
      setIsBold(editor.isActive('bold'));
      setIsItalic(editor.isActive('italic'));
    },
    onCreate: ({ editor }: { editor: Editor }) => {
      if (value) {
        isSyncing.current = true;
        editor.commands.setContent(value);
        isSyncing.current = false;
      }
      // Sinkronisasi konten awal ke form data agar tidak kosong saat submit
      onChange(editor.getHTML());
      setIsBold(editor.isActive('bold'));
      setIsItalic(editor.isActive('italic'));
    },
  });

  useEffect(() => {
    if (editor && !isSyncing.current && editor.getHTML() !== value) {
      isSyncing.current = true;
      editor.commands.setContent(value || '');
      isSyncing.current = false;
    }
  }, [editor, value]);

  const editorClass = `min-h-[220px] rounded-md border border-input bg-transparent p-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 leading-relaxed ${disabled ? 'disabled:cursor-not-allowed disabled:opacity-50' : ''} ${className}`;

  return (
    <div className="flex flex-col gap-1">
      {!disabled && (
        <div className="flex items-center gap-1 px-2 py-1.5 border-b border-input bg-muted/50 rounded-t-md">
          <button
            type="button"
            onClick={() => {
              editor?.commands.focus();
              editor?.commands.toggleBold();
              setIsBold(editor.isActive('bold'));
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
              setIsItalic(editor.isActive('italic'));
            }}
            className={`p-1.5 rounded hover:bg-accent transition-colors ${isItalic ? 'bg-accent' : ''}`}
            disabled={disabled}
            title="Italic (Ctrl+I)"
          >
            <Italic className={`w-4 h-4 ${isItalic ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
          </button>
        </div>
      )}
      <div className={editorClass}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
