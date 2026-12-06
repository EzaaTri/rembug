import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Tag = {
    id: string;
    name: string;
    slug: string;
};

interface TagInputProps {
  tags: string[];
  availableTags: Tag[];
  onChange: (tags: string[]) => void;
  error?: string;
}

export function TagInput({ tags, availableTags, onChange, error }: TagInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredSuggestions = availableTags.filter(
    (tag) =>
      tag.name.toLowerCase().includes(inputValue.toLowerCase()) &&
      !tags.includes(tag.name)
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addTag = (tagName: string) => {
    const trimmed = tagName.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInputValue('');
    setShowDropdown(false);
    setHighlightedIndex(0);
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((t) => t !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (showDropdown && filteredSuggestions.length > 0 && highlightedIndex < filteredSuggestions.length) {
        addTag(filteredSuggestions[highlightedIndex].name);
      } else {
        addTag(inputValue);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (showDropdown && filteredSuggestions.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredSuggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (showDropdown && filteredSuggestions.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + filteredSuggestions.length) % filteredSuggestions.length);
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="Ketik tag baru atau pilih dari saran..."
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowDropdown(true);
              setHighlightedIndex(0);
            }}
            onFocus={() => setShowDropdown(true)}
            onKeyDown={handleKeyDown}
            className="h-10 flex-1"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => addTag(inputValue)}
            className="h-10 px-4"
          >
            <Plus className="size-4 mr-1" />
            Tambah
          </Button>
        </div>

        {/* Autocomplete Dropdown */}
        {showDropdown && inputValue.trim() !== '' && filteredSuggestions.length > 0 && (
          <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover p-1 shadow-md">
            <ul className="max-h-48 overflow-y-auto space-y-0.5">
              {filteredSuggestions.map((tag, index) => (
                <li key={tag.id}>
                  <button
                    type="button"
                    onClick={() => addTag(tag.name)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={cn(
                      'w-full rounded px-3 py-1.5 text-left text-sm transition-colors',
                      index === highlightedIndex
                        ? 'bg-accent text-accent-foreground'
                        : 'hover:bg-muted'
                    )}
                  >
                    #{tag.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Selected Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-3 rounded-lg border bg-muted/30">
          {tags.map((tagName) => (
            <span
              key={tagName}
              className="inline-flex items-center gap-1 rounded-full bg-primary text-primary-foreground px-3 py-1 text-xs font-medium"
            >
              #{tagName}
              <button
                type="button"
                onClick={() => removeTag(tagName)}
                className="hover:opacity-75 focus:outline-none"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Popular Tags */}
      {availableTags.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Tag Populer:</span>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.map((tag) => {
              const isSelected = tags.includes(tag.name);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      removeTag(tag.name);
                    } else {
                      addTag(tag.name);
                    }
                  }}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-medium border transition-colors',
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-muted text-muted-foreground border-border hover:bg-muted/80',
                  )}
                >
                  #{tag.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && <p className="text-destructive mt-1.5 text-xs font-medium">{error}</p>}
    </div>
  );
}
