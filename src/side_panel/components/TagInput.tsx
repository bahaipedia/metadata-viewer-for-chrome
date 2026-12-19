import React, { useState, KeyboardEvent, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom'; 
import { useApi } from '@/hooks/useApi';
import { UserIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/solid';

export interface Tag {
  id: number;
  label: string;
}

interface Props {
  tags: Tag[];
  onChange: (tags: Tag[]) => void;
  disabled?: boolean;
}

export const TagInput: React.FC<Props> = ({ tags, onChange, disabled }) => {
  const { get, post } = useApi();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Tag[]>([]);
  const [tagError, setTagError] = useState<string | null>(null);
  
  // Ref and State for positioning the portal
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownPos, setDropdownPos] = useState({ bottom: 0, left: 0, width: 0 });

  // 1. Search
  useEffect(() => {
    if (disabled || query.length < 1) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await get(`/api/tags?search=${encodeURIComponent(query)}&scope=mine`);
        setSuggestions(results);
      } catch (e) {
        console.error("Tag fetch failed", e);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, disabled]);

  // Update dropdown position whenever query changes (menu appears)
  useEffect(() => {
    if (query && inputRef.current) {
        const rect = inputRef.current.getBoundingClientRect();
        setDropdownPos({
            // Calculate distance from bottom of screen to top of input
            bottom: window.innerHeight - rect.top + 4, 
            left: rect.left,
            width: rect.width
        });
    }
  }, [query]);

  // 2. Create New Tag
  const createTag = async (label: string) => {
    if (disabled) return;
    setTagError(null);
    try {
      const newTag = await post('/api/tags', { label, is_official: 0 });
      handleSelect(newTag);
    } catch (e: any) {
      console.error("Failed to create tag", e);
      setTagError(e?.message || "Could not create tag.");
    }
  };

  const handleSelect = (tag: Tag) => {
    if (tags.some(t => t.id === tag.id)) return;
    onChange([...tags, tag]);
    setQuery('');
    setSuggestions([]);
  };

  const removeTag = (indexToRemove: number) => {
    const newTags = tags.filter((_, index) => index !== indexToRemove);
    onChange(newTags);
  };

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!query.trim()) return;

      const exactMatch = suggestions.find(s => s.label.toLowerCase() === query.trim().toLowerCase());
      if (exactMatch) {
        handleSelect(exactMatch);
      } else {
        await createTag(query.trim());
      }
    }
  };

  // Render the dropdown contents (for Portal)
  const dropdownContent = (
    <ul 
        className="fixed z-[9999] bg-white border border-slate-200 rounded-md shadow-xl max-h-[60vh] overflow-y-auto dark:bg-slate-900 dark:border-slate-700"
        style={{
            left: dropdownPos.left,
            bottom: dropdownPos.bottom,
            width: dropdownPos.width,
        }}
    >
      {suggestions.map((tag) => (
        <li 
          key={tag.id}
          onClick={() => handleSelect(tag)}
          className="px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer text-slate-700 flex items-center dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <UserIcon className="w-4 h-4 text-slate-400 mr-2 dark:text-slate-500" />
          {tag.label}
        </li>
      ))}

      {!suggestions.some(s => s.label.toLowerCase() === query.toLowerCase()) && (
        <li 
          onClick={() => createTag(query)}
          className="px-3 py-2 text-sm bg-blue-50 text-blue-700 cursor-pointer hover:bg-blue-100 font-semibold flex items-center border-t border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/40 dark:border-blue-800"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Create "{query}"
        </li>
      )}
    </ul>
  );

  return (
    <div>
      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wide dark:text-slate-400">
        Tags / Topics
      </label>
      {tagError && (
        <div className="mb-2 p-2 bg-red-50 text-red-700 text-xs rounded border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
          {tagError}
        </div>
      )}
      
      {/* Selected Tags Area */}
      <div className="flex flex-wrap gap-2 mb-2">
        {tags.map((tag, idx) => (
          <span key={tag.id} className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-1 rounded-md flex items-center shadow-sm dark:bg-blue-900/40 dark:text-blue-300">
            <UserIcon className="w-3 h-3 mr-1 opacity-50" />
            {tag.label}
            {!disabled && (
              <button 
                type="button"
                onClick={() => removeTag(idx)}
                className="ml-2 hover:text-blue-900 dark:hover:text-blue-100"
              >
                <XMarkIcon className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
        {disabled && tags.length === 0 && (
          <span className="text-xs italic text-slate-400 dark:text-slate-500">No tags assigned</span>
        )}
      </div>

      {!disabled && (
        <div className="relative">
            {/* Input */}
            <input
              ref={inputRef} 
              type="text"
              className="w-full p-2 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 dark:placeholder-slate-500"
              placeholder={disabled ? "Locked" : "Type to search or create..."}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
            />

            {/* Render via Portal to Body */}
            {!disabled && query && createPortal(dropdownContent, document.body)}
        </div>
      )}
    </div>
  );
};
