import React, { useState, useEffect, useRef } from 'react';
import { 
  Pin, 
  Trash2, 
  Plus, 
  Check, 
  X, 
  Palette, 
  Archive, 
  Search, 
  CheckSquare, 
  CheckSquare2,
  FileText, 
  Bell, 
  Clock, 
  FolderPlus,
  CircleAlert,
  Loader2,
  Edit3,
  MoreVertical,
  CheckCircle,
  Hash,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Sparkles,
  ChevronRight,
  MoreHorizontal,
  LayoutGrid,
  List,
  Bold,
  Italic
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../lib/firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, orderBy, deleteField } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { useApp } from '../contexts/AppContext';
import { ConfirmModal } from './ConfirmModal';

// Redefining error handling locally to comply with the Firebase skill guidelines
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleLocalFirestoreError(error: any, operationType: OperationType, path: string | null) {
  // Special handling for AbortError (intentional cancellation)
  if (error?.name === 'AbortError') {
    console.warn('Firestore operation aborted (intentional cancellation) in KeepNote:', operationType, path);
    return; // Don't throw for AbortError
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error in KeepNote:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function cleanUndefined<T extends Record<string, any>>(obj: T): T {
  const cleaned: any = {};
  for (const key of Object.keys(obj)) {
    if (obj[key] !== undefined) {
      cleaned[key] = obj[key];
    }
  }
  return cleaned as T;
}

// Beautiful color palettes
export const NOTE_COLORS = [
  { name: 'Default', value: 'default', bg: 'bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700', preview: 'bg-white dark:bg-surface-700 border border-surface-300 dark:border-surface-600' },
  { name: 'Red', value: 'red', bg: 'bg-[#ffdad6] dark:bg-[#5c2b29] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#f28b82]' },
  { name: 'Orange', value: 'orange', bg: 'bg-[#ffe0b2] dark:bg-[#614a19] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#fbbc04]' },
  { name: 'Yellow', value: 'yellow', bg: 'bg-[#fff9c4] dark:bg-[#635d19] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#fff475]' },
  { name: 'Green', value: 'green', bg: 'bg-[#e8f5e9] dark:bg-[#345920] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#ccff90]' },
  { name: 'Teal', value: 'teal', bg: 'bg-[#e0f2f1] dark:bg-[#16504b] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#a7ffeb]' },
  { name: 'Blue', value: 'blue', bg: 'bg-[#e3f2fd] dark:bg-[#2d555e] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#cbf0f8]' },
  { name: 'Dark Blue', value: 'dark-blue', bg: 'bg-[#e8eaf6] dark:bg-[#1e3a5f] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#aecbfa]' },
  { name: 'Purple', value: 'purple', bg: 'bg-[#f3e5f5] dark:bg-[#42275e] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#d7aefb]' },
  { name: 'Pink', value: 'pink', bg: 'bg-[#fce4ec] dark:bg-[#5b2245] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#fdcfe8]' },
  { name: 'Brown', value: 'brown', bg: 'bg-[#efebe9] dark:bg-[#443725] text-surface-900 border-transparent dark:text-surface-100', preview: 'bg-[#e6c9a8]' },
];

// High-end curated abstract and productivity Unsplash images to act as fast gorgeous cover presets!
export const IMAGE_PRESETS = [
  { name: 'Workspace', url: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=600&q=80' },
  { name: 'Strategy', url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80' },
  { name: 'Creative', url: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=600&q=80' },
  { name: 'Travel', url: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80' },
  { name: 'Zen Sunset', url: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=80' },
  { name: 'Productivity', url: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=600&q=80' },
];

// Helper to safely shrink & compress base64 images so they easily comply with Firestore document sizes
export const compressImage = (base64Str: string, maxWidth = 600, maxHeight = 400): Promise<string> => {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      
      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => {
      resolve(base64Str); // Fallback if image fails load
    };
  });
};

export interface KeepNoteLabel {
  name: string;
  color: string;
}

export const DEFAULT_LABELS: KeepNoteLabel[] = [
  { name: 'Work', color: 'blue' },
  { name: 'Personal', color: 'emerald' },
  { name: 'Shopping', color: 'amber' },
  { name: 'Daily Tasks', color: 'violet' },
  { name: 'Finance', color: 'rose' },
  { name: 'Ideas', color: 'indigo' },
  { name: 'Review', color: 'pink' }
];

export const LABEL_COLOR_CLASSES: Record<string, { bg: string, text: string, dot: string, border: string }> = {
  blue: { bg: 'bg-blue-50/75 dark:bg-blue-950/25', text: 'text-blue-700 dark:text-blue-300', dot: 'bg-blue-500', border: 'border-blue-200/50 dark:border-blue-800/30' },
  emerald: { bg: 'bg-emerald-50/75 dark:bg-emerald-950/25', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500', border: 'border-emerald-200/50 dark:border-emerald-800/30' },
  amber: { bg: 'bg-amber-50/75 dark:bg-amber-950/25', text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500', border: 'border-amber-200/50 dark:border-amber-800/30' },
  violet: { bg: 'bg-violet-50/75 dark:bg-violet-950/25', text: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-500', border: 'border-violet-200/50 dark:border-violet-800/30' },
  rose: { bg: 'bg-rose-50/75 dark:bg-rose-950/25', text: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-500', border: 'border-rose-200/50 dark:border-rose-800/30' },
  indigo: { bg: 'bg-indigo-50/75 dark:bg-indigo-950/25', text: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-500', border: 'border-indigo-200/50 dark:border-indigo-800/30' },
  pink: { bg: 'bg-pink-50/75 dark:bg-pink-950/25', text: 'text-pink-700 dark:text-pink-300', dot: 'bg-pink-500', border: 'border-pink-200/50 dark:border-pink-800/30' },
  slate: { bg: 'bg-slate-100 dark:bg-slate-800/60', text: 'text-slate-700 dark:text-slate-300', dot: 'bg-slate-400', border: 'border-slate-200/50 dark:border-slate-700/30' },
  orange: { bg: 'bg-orange-50/75 dark:bg-orange-950/25', text: 'text-orange-700 dark:text-orange-300', dot: 'bg-orange-500', border: 'border-orange-200/50 dark:border-orange-800/30' },
  teal: { bg: 'bg-teal-50/75 dark:bg-teal-950/25', text: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-500', border: 'border-teal-200/50 dark:border-teal-800/30' }
};

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface KeepNoteData {
  id: string;
  title: string;
  content: string;
  color: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  todos: TodoItem[];
  labels: string[];
  archived: boolean;
  imageUrl?: string;
  reminder?: string;
}

function parseInlineStyles(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let i = 0;
  
  while (i < text.length) {
    if (text.startsWith('**', i)) {
      const closingIdx = text.indexOf('**', i + 2);
      if (closingIdx !== -1) {
        const boldText = text.substring(i + 2, closingIdx);
        parts.push(<strong key={i} className="font-extrabold text-surface-900 dark:text-white">{boldText}</strong>);
        i = closingIdx + 2;
        continue;
      }
    }
    if (text.startsWith('*', i)) {
      const closingIdx = text.indexOf('*', i + 1);
      if (closingIdx !== -1) {
        const italicText = text.substring(i + 1, closingIdx);
        parts.push(<em key={i} className="italic font-bold text-surface-700 dark:text-surface-200">{italicText}</em>);
        i = closingIdx + 1;
        continue;
      }
    }
    parts.push(text[i]);
    i++;
  }
  
  return parts;
}

export function renderFormattedContent(text: string): React.ReactNode {
  if (!text) return null;

  const lines = text.split('\n');
  return (
    <span className="block space-y-1 select-text">
      {lines.map((line, lineIdx) => {
        const rTrimmed = line.trim();
        // Check for bulleted lists standard markdown format like "- line", "* line", or "• line"
        const bulletMatch = line.match(/^(\s*)([-*•])\s+(.*)$/);
        
        if (bulletMatch) {
          const contentStr = bulletMatch[3];
          return (
            <span key={lineIdx} className="flex gap-1.5 pl-1.5 py-0.5 select-text items-start">
              <span className="text-[#7C4DFF] font-black select-none">•</span>
              <span className="flex-1 select-text">{parseInlineStyles(contentStr)}</span>
            </span>
          );
        }

        return (
          <span key={lineIdx} className={cn("block select-text", rTrimmed === "" ? "h-1.5" : "min-h-[14px]")}>
            {parseInlineStyles(line)}
          </span>
        );
      })}
    </span>
  );
}

export function KeepNote() {
  const { user, settings, addToast } = useApp();
  const [notes, setNotes] = useState<KeepNoteData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Note Creator input states
  const [isExpanded, setIsExpanded] = useState(false);
  const [noteType, setNoteType] = useState<'text' | 'checklist'>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState('default');
  const [isPinned, setIsPinned] = useState(false);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [todoInput, setTodoInput] = useState('');
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [reminder, setReminder] = useState('');
  const [showReminderPicker, setShowReminderPicker] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);

  // Active edit/update and creation modals
  const [editingNote, setEditingNote] = useState<KeepNoteData | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createModalType, setCreateModalType] = useState<'text' | 'checklist' | 'image'>('text');

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'note' | 'label' } | null>(null);

  // Floating Action Button States
  const [isFabOpen, setIsFabOpen] = useState(false);

  // Filters and queries
  const [selectedFilterLabel, setSelectedFilterLabel] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Dropdown status overlays
  const [showColorPicker, setShowColorPicker] = useState<string | null>(null); // 'create', 'modal', or noteId
  const [showLabelPicker, setShowLabelPicker] = useState<string | null>(null); // 'create', 'modal', or noteId
  const [showImagePicker, setShowImagePicker] = useState<string | null>(null); // 'create', 'modal', or noteId

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);
  const fabContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const editTextAreaRef = useRef<HTMLTextAreaElement>(null);
  const createTextAreaRef = useRef<HTMLTextAreaElement>(null);
  const quickTextAreaRef = useRef<HTMLTextAreaElement>(null);

  const insertFormatting = (format: 'bold' | 'italic' | 'bullet', origin: 'edit' | 'create' | 'quick') => {
    let ref: React.RefObject<HTMLTextAreaElement | null>;
    let currentVal = '';
    let setter: (val: string) => void;

    if (origin === 'edit') {
      ref = editTextAreaRef;
      currentVal = editingNote?.content || '';
      setter = (val) => {
        if (editingNote) {
          setEditingNote({ ...editingNote, content: val });
        }
      };
    } else if (origin === 'create') {
      ref = createTextAreaRef;
      currentVal = content;
      setter = setContent;
    } else {
      ref = quickTextAreaRef;
      currentVal = content;
      setter = setContent;
    }

    const textarea = ref.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const textSelection = currentVal.substring(start, end);

    let insertion = '';
    let newCursorPos = start;

    if (format === 'bold') {
      insertion = `**${textSelection || 'bold text'}**`;
      newCursorPos = start + (textSelection ? textSelection.length + 4 : 13);
    } else if (format === 'italic') {
      insertion = `*${textSelection || 'italic text'}*`;
      newCursorPos = start + (textSelection ? textSelection.length + 2 : 13);
    } else if (format === 'bullet') {
      if (textSelection) {
        insertion = textSelection.split('\n').map(line => line.startsWith('- ') ? line : `- ${line}`).join('\n');
        newCursorPos = start + insertion.length;
      } else {
        insertion = '- ';
        newCursorPos = start + 2;
      }
    }

    const updatedValue = currentVal.substring(0, start) + insertion + currentVal.substring(end);
    setter(updatedValue);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const [labelDefs, setLabelDefs] = useState<KeepNoteLabel[]>(DEFAULT_LABELS);
  const [isManageLabelsOpen, setIsManageLabelsOpen] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState('blue');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    return (localStorage.getItem('keep_notes_view_mode') as 'grid' | 'list') || 'grid';
  });

  const labelOptions = labelDefs.map(l => l.name);

  // Handle keyboard shortcut for focusing search
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handle outside clicks
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isExpanded) {
          const hasText = title.trim().length > 0 || content.trim().length > 0;
          const hasTodos = todos.length > 0;
          const hasImage = imageUrl.trim().length > 0;
          if (!hasText && !hasTodos && !hasImage) {
            resetNoteCreator();
          } else {
            handleSaveNote();
          }
        }
      }
      if (fabContainerRef.current && !fabContainerRef.current.contains(event.target as Node)) {
        setIsFabOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExpanded, title, content, todos, color, isPinned, selectedLabels, noteType, imageUrl, reminder]);

  
  // Reminders Effect
  const notifiedReminders = useRef<Set<string>>(new Set());

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const interval = setInterval(() => {
      const now = new Date();
      notes.forEach(note => {
        if (note.reminder && !note.archived) {
          const reminderTime = new Date(note.reminder);
          const reminderKey = note.id + '_' + note.reminder;
          if (reminderTime <= now && !notifiedReminders.current.has(reminderKey)) {
            notifiedReminders.current.add(reminderKey);
            
            if ("vibrate" in navigator) {
              navigator.vibrate([200, 100, 200, 100, 200]);
            }
            
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("Task Reminder: " + (note.title || "Note"), {
                body: note.content ? note.content.substring(0, 50) + "..." : "You have a pending task.",
              });
            } else {
              addToast?.("Reminder: " + (note.title || "Pending Task"), 'info');
            }
          }
        }
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [notes]);

  // Load notes database
  useEffect(() => {
    if (!user || settings?.firebaseSyncDisabled) {
      // Local Storage Mode
      try {
        const stored = localStorage.getItem('local_keep_notes');
        if (stored) {
          setNotes(JSON.parse(stored));
        } else {
          setNotes([]);
        }
      } catch (err) {
        console.error("Failed to load local keep notes:", err);
      }
      setLoading(false);
      return;
    }

    // Live cloud synchronisation via Firestore
    const path = `users/${user.uid}/keep_notes`;
    const qSnapshot = query(collection(db, path));
    
    const unsubscribe = onSnapshot(qSnapshot, (snapshot) => {
      const fetchedNotes: KeepNoteData[] = [];
      snapshot.forEach((docSnap) => {
        fetchedNotes.push({ id: docSnap.id, ...docSnap.data() } as KeepNoteData);
      });
      
      fetchedNotes.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
      
      setNotes(fetchedNotes);
      setLoading(false);
    }, (error) => {
      console.warn("Firestore subscription offline or pending permission for keep_notes:", error.message || error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, settings?.firebaseSyncDisabled]);

  // Load custom labels and synchronise in cloud or local storage
  useEffect(() => {
    if (!user || settings?.firebaseSyncDisabled) {
      try {
        const stored = localStorage.getItem('local_keep_note_labels');
        if (stored) {
          setLabelDefs(JSON.parse(stored));
        } else {
          setLabelDefs(DEFAULT_LABELS);
        }
      } catch (err) {
        console.error("Failed to load local labels:", err);
      }
      return;
    }

    const path = `users/${user.uid}/keep_note_labels`;
    const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
      if (snapshot.empty) {
        // Gracefully seed the user's empty label collection with default color-coded tagging guidelines!
        DEFAULT_LABELS.forEach(async (l) => {
          try {
            await setDoc(doc(db, path, l.name), { color: l.color });
          } catch (e) {
            console.warn("Could not write default seed tags:", e);
          }
        });
        setLabelDefs(DEFAULT_LABELS);
        return;
      }
      const fetched: KeepNoteLabel[] = [];
      snapshot.forEach(docSnap => {
        fetched.push({ name: docSnap.id, color: docSnap.data().color || 'indigo' });
      });
      setLabelDefs(fetched);
    }, (error) => {
      console.warn("Firestore keep_note_labels offline or loading locally:", error);
    });

    return () => unsubscribe();
  }, [user, settings?.firebaseSyncDisabled]);

  const handleAddCustomLabel = async (name: string, colorCode: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    
    if (labelDefs.some(l => l.name.toLowerCase() === trimmed.toLowerCase())) {
      return; // Prevent label name colliding
    }

    const newLabel: KeepNoteLabel = { name: trimmed, color: colorCode };
    const updated = [...labelDefs, newLabel];
    
    if (!user || settings?.firebaseSyncDisabled) {
      localStorage.setItem('local_keep_note_labels', JSON.stringify(updated));
      setLabelDefs(updated);
    } else {
      const path = `users/${user.uid}/keep_note_labels`;
      try {
        await setDoc(doc(db, path, trimmed), { color: colorCode });
      } catch (error) {
        handleLocalFirestoreError(error, OperationType.WRITE, `${path}/${trimmed}`);
      }
    }
  };

  const triggerDeleteCustomLabel = (labelName: string) => {
    setItemToDelete({ id: labelName, type: 'label' });
    setIsDeleteModalOpen(true);
  };

  const handleDeleteCustomLabel = async (labelName: string) => {
    const updated = labelDefs.filter(l => l.name !== labelName);
    
    if (!user || settings?.firebaseSyncDisabled) {
      localStorage.setItem('local_keep_note_labels', JSON.stringify(updated));
      setLabelDefs(updated);
    } else {
      const path = `users/${user.uid}/keep_note_labels`;
      try {
        await deleteDoc(doc(db, path, labelName));
      } catch (error) {
        handleLocalFirestoreError(error, OperationType.DELETE, `${path}/${labelName}`);
      }
    }
  };

  // Save/Create Note
  const handleSaveNote = async (specifiedParams?: Partial<KeepNoteData>): Promise<boolean> => {
    const finalTitle = specifiedParams?.title !== undefined ? specifiedParams.title : title;
    const finalContent = specifiedParams?.content !== undefined ? specifiedParams.content : content;
    const finalTodos = specifiedParams?.todos !== undefined ? specifiedParams.todos : todos;
    let finalColor = specifiedParams?.color !== undefined ? specifiedParams.color : color;
    if (finalColor === 'default') {
      const availableColors = NOTE_COLORS.map(c => c.value).filter(v => v !== 'default');
      finalColor = availableColors[Math.floor(Math.random() * availableColors.length)];
    }
    const finalPinned = specifiedParams?.isPinned !== undefined ? specifiedParams.isPinned : isPinned;
    const finalLabels = specifiedParams?.labels !== undefined ? specifiedParams.labels : selectedLabels;
    const finalImageUrl = specifiedParams?.imageUrl !== undefined ? specifiedParams.imageUrl : imageUrl;
    const finalReminder = specifiedParams?.reminder !== undefined ? specifiedParams.reminder : reminder;

    const hasText = finalTitle.trim().length > 0 || finalContent.trim().length > 0;
    const hasTodos = finalTodos.length > 0;
    const hasImage = finalImageUrl.trim().length > 0;
    
    if (!hasText && !hasTodos && !hasImage) {
      resetNoteCreator();
      return false;
    }

    const noteId = doc(collection(db, 'temp')).id;
    
    const newNote: KeepNoteData = {
      id: noteId,
      title: finalTitle.trim(),
      content: finalContent.trim(),
      color: finalColor,
      isPinned: finalPinned,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      todos: finalTodos,
      labels: finalLabels,
      archived: false,
      imageUrl: finalImageUrl || undefined,
      reminder: finalReminder || undefined
    };

    // Optimistically update notes state so the note displays completely instantly
    setNotes((prev) => {
      const filtered = prev.filter(n => n.id !== noteId);
      const updated = [newNote, ...filtered];
      return updated.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
    });
    
    // Close form immediately for optimistic UI
    resetNoteCreator();

    if (!user || settings?.firebaseSyncDisabled) {
      // Offline Local persistent storage
      try {
        const stored = localStorage.getItem('local_keep_notes');
        const localNotes: KeepNoteData[] = stored ? JSON.parse(stored) : [];
        const filtered = localNotes.filter(n => n.id !== noteId);
        const updatedLocal = [newNote, ...filtered].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
        localStorage.setItem('local_keep_notes', JSON.stringify(updatedLocal));
      } catch (err) {
        console.error("Failed to save local note:", err);
      }
      addToast?.('Note saved successfully', 'success');
      return true;
    }

    const path = `users/${user.uid}/keep_notes`;
    try {
      await setDoc(doc(db, path, noteId), cleanUndefined(newNote));
      addToast?.('Note saved successfully', 'success');
    } catch (e) {
      handleLocalFirestoreError(e, OperationType.CREATE, `${path}/${noteId}`);
    }
    return true;
  };

  const resetNoteCreator = () => {
    setTitle('');
    setContent('');
    setColor('default');
    setReminder('');
    setIsPinned(false);
    setTodos([]);
    setTodoInput('');
    setSelectedLabels([]);
    setImageUrl('');
    setNoteType('text');
    setIsExpanded(false);
    setShowColorPicker(null);
    setShowLabelPicker(null);
    setShowImagePicker(null);
    setShowReminderPicker(null);
    setCustomUrlInput('');
    setShowUrlField(false);
  };

  // Add a checklist todo item
  const handleAddTodoItem = () => {
    if (!todoInput.trim()) return;
    const newItem: TodoItem = {
      id: doc(collection(db, 'temp')).id,
      text: todoInput.trim(),
      completed: false
    };
    setTodos([...todos, newItem]);
    setTodoInput('');
  };

  // Remove checklist item
  const handleRemoveTodoItem = (id: string) => {
    setTodos(todos.filter(item => item.id !== id));
  };

  // Toggle todo state in creator
  const handleToggleCreatorTodo = (id: string) => {
    setTodos(todos.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
  };

  // Handle files uploader Base64 conversion
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, mode: 'create' | 'edit' | 'modal') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const resultStr = event.target?.result as string;
      if (resultStr) {
        const compressed = await compressImage(resultStr);
        if (mode === 'create') {
          setImageUrl(compressed);
          setShowImagePicker(null);
        } else if (mode === 'edit' && editingNote) {
          const updated = { ...editingNote, imageUrl: compressed };
          setEditingNote(updated);
          setShowImagePicker(null);
          await updateExistingNote(updated);
        } else if (mode === 'modal') {
          setImageUrl(compressed);
          setShowImagePicker(null);
        }
      }
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  // Custom Drag and Drop zone callbacks
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, mode: 'create' | 'edit' | 'modal') => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const resultStr = event.target?.result as string;
      if (resultStr) {
        const compressed = await compressImage(resultStr);
        if (mode === 'create') {
          setImageUrl(compressed);
        } else if (mode === 'edit' && editingNote) {
          const updated = { ...editingNote, imageUrl: compressed };
          setEditingNote(updated);
          await updateExistingNote(updated);
        } else if (mode === 'modal') {
          setImageUrl(compressed);
        }
      }
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  // Update existing note directly (Optimistic UI updates)
  const updateExistingNote = async (updatedNote: KeepNoteData) => {
    const finalNote = {
      ...updatedNote,
      imageUrl: updatedNote.imageUrl !== undefined ? updatedNote.imageUrl : "",
      reminder: updatedNote.reminder !== undefined ? updatedNote.reminder : "",
      updatedAt: new Date().toISOString()
    };

    setNotes(prev => prev.map(n => n.id === finalNote.id ? finalNote : n));

    if (!user || settings?.firebaseSyncDisabled) {
      try {
        const stored = localStorage.getItem('local_keep_notes');
        const localNotes: KeepNoteData[] = stored ? JSON.parse(stored) : [];
        const updatedLocal = localNotes.map(n => n.id === finalNote.id ? finalNote : n);
        localStorage.setItem('local_keep_notes', JSON.stringify(updatedLocal));
      } catch (err) {
        console.error("Failed to update local note:", err);
      }
      addToast?.('Note updated successfully', 'success');
      return;
    }

    const path = `users/${user.uid}/keep_notes`;
    try {
      const firestoreData = { ...finalNote };
      if (!firestoreData.imageUrl) {
        (firestoreData as any).imageUrl = deleteField();
      }
      await setDoc(doc(db, path, finalNote.id), cleanUndefined(firestoreData), { merge: true });
    } catch (e) {
      handleLocalFirestoreError(e, OperationType.UPDATE, `${path}/${finalNote.id}`);
    }
  };

  // Trigger Delete Note (opens modal)
  const triggerDeleteNote = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setItemToDelete({ id, type: 'note' });
    setIsDeleteModalOpen(true);
  };

  // Hard Delete Note
  const handleDeleteNote = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();

    setNotes(prev => prev.filter(n => n.id !== id));

    if (!user || settings?.firebaseSyncDisabled) {
      try {
        const stored = localStorage.getItem('local_keep_notes');
        const localNotes: KeepNoteData[] = stored ? JSON.parse(stored) : [];
        const updatedLocal = localNotes.filter(n => n.id !== id);
        localStorage.setItem('local_keep_notes', JSON.stringify(updatedLocal));
      } catch (err) {
        console.error("Failed to delete local note:", err);
      }
      return;
    }

    const path = `users/${user.uid}/keep_notes`;
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleLocalFirestoreError(e, OperationType.DELETE, `${path}/${id}`);
    }
  };

  // Toggle todo item's completion directly from Card view
  const handleToggleCardTodo = async (note: KeepNoteData, todoId: string, event?: React.MouseEvent) => {
    event?.stopPropagation();
    const updatedTodos = note.todos.map(t => t.id === todoId ? { ...t, completed: !t.completed } : t);
    const updated = { ...note, todos: updatedTodos };
    await updateExistingNote(updated);
  };

  // Toggle label membership
  const toggleLabelSelection = (label: string, mode: 'create' | 'edit' | 'modal') => {
    if (mode === 'create' || mode === 'modal') {
      if (selectedLabels.includes(label)) {
        setSelectedLabels(selectedLabels.filter(l => l !== label));
      } else {
        setSelectedLabels([...selectedLabels, label]);
      }
    } else if (mode === 'edit' && editingNote) {
      const exists = editingNote.labels.includes(label);
      const updatedLabels = exists 
        ? editingNote.labels.filter(l => l !== label) 
        : [...editingNote.labels, label];
      setEditingNote({ ...editingNote, labels: updatedLabels });
    }
  };

  // Select color preset
  const selectColor = async (colorName: string, mode: 'create' | 'edit' | 'modal') => {
    if (mode === 'create' || mode === 'modal') {
      setColor(colorName);
      setShowColorPicker(null);
    } else if (mode === 'edit' && editingNote) {
      const updated = { ...editingNote, color: colorName };
      setEditingNote(updated);
      setShowColorPicker(null);
      await updateExistingNote(updated);
    }
  };

  // Curated Unsplash selection
  const selectPresetImage = async (url: string, mode: 'create' | 'edit' | 'modal') => {
    if (mode === 'create' || mode === 'modal') {
      setImageUrl(url);
      setShowImagePicker(null);
    } else if (mode === 'edit' && editingNote) {
      const updated = { ...editingNote, imageUrl: url };
      setEditingNote(updated);
      setShowImagePicker(null);
      await updateExistingNote(updated);
    }
  };

  // Adding Custom Cover Image Link
  const handleAddCustomUrl = async (mode: 'create' | 'edit' | 'modal') => {
    if (!customUrlInput.trim()) return;
    if (mode === 'create' || mode === 'modal') {
      setImageUrl(customUrlInput.trim());
      setShowImagePicker(null);
      setCustomUrlInput('');
      setShowUrlField(false);
    } else if (mode === 'edit' && editingNote) {
      const updated = { ...editingNote, imageUrl: customUrlInput.trim() };
      setEditingNote(updated);
      setShowImagePicker(null);
      setCustomUrlInput('');
      setShowUrlField(false);
      await updateExistingNote(updated);
    }
  };

  // Handle editing modal checklist state additions
  const [editingTodoInput, setEditingTodoInput] = useState('');
  
  const handleAddEditingTodoItem = () => {
    if (!editingNote || !editingTodoInput.trim()) return;
    const newItem: TodoItem = {
      id: doc(collection(db, 'temp')).id,
      text: editingTodoInput.trim(),
      completed: false
    };
    setEditingNote({
      ...editingNote,
      todos: [...(editingNote.todos || []), newItem]
    });
    setEditingTodoInput('');
  };

  const handleRemoveEditingTodoItem = (id: string) => {
    if (!editingNote) return;
    setEditingNote({
      ...editingNote,
      todos: (editingNote.todos || []).filter(t => t.id !== id)
    });
  };

  const handleToggleEditingTodo = (id: string) => {
    if (!editingNote) return;
    setEditingNote({
      ...editingNote,
      todos: (editingNote.todos || []).map(t => t.id === id ? { ...t, completed: !t.completed } : t)
    });
  };

  // Modal Note Create Trigger from FAB selection
  const handleOpenFabCreate = (type: 'text' | 'checklist' | 'image') => {
    resetNoteCreator();
    setCreateModalType(type);
    setNoteType(type === 'checklist' ? 'checklist' : 'text');
    setIsFabOpen(false);
    setIsCreateModalOpen(true);
  };

  // Modal Note Submit Flow
  const handleModalSave = async () => {
    setIsCreateModalOpen(false); // Close immediately
    const success = await handleSaveNote({
      title,
      content,
      todos,
      color,
      isPinned,
      labels: selectedLabels,
      imageUrl,
      reminder
    });
    
  };

  // Filters and queries
  const filteredNotes = notes.filter(note => {
    const matchesSearch = !searchQuery.trim() || 
      (note.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (note.content || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (note.labels || []).some(l => (l || '').toLowerCase().includes(searchQuery.toLowerCase())) ||
      (note.todos || []).some(t => (t.text || '').toLowerCase().includes(searchQuery.toLowerCase()));

    if (selectedFilterLabel === 'Archived') {
      return matchesSearch && note.archived;
    } else {
      const matchesLabel = selectedFilterLabel === 'All' || note.labels.includes(selectedFilterLabel);
      return matchesLabel && matchesSearch && !note.archived;
    }
  });

  const pinnedNotes = filteredNotes.filter(n => n.isPinned);
  const otherNotes = filteredNotes.filter(n => !n.isPinned);

  return (
    <div className="space-y-6 pb-24 font-sans text-surface-900 dark:text-surface-100 max-w-6xl mx-auto px-4 relative">
      
      {/* Header and Search panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-surface-200 dark:border-surface-800 pb-5">
        <div className="flex-1"></div>
        {/* Real-time search tools */}
        <div className="flex items-center gap-2 w-full md:w-auto relative">
          <div className="relative flex-1 md:w-96">
            <input 
              ref={searchInputRef}
              type="text" 
              placeholder="Search notes, checklists, labels, or keywords..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-11 pr-10 rounded-2xl border border-surface-250 dark:border-surface-700 bg-white dark:bg-surface-800 text-sm text-surface-850 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-blue-550/40 focus:border-blue-550 transition-all shadow-sm"
            />
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
            {searchQuery ? (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-900 dark:hover:text-surface-100 p-1.5 rounded-full hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                title="Clear search"
              >
                <X size={14} />
              </button>
            ) : (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-surface-405 bg-surface-100 dark:bg-surface-700 px-1.5 py-0.5 rounded tracking-wide select-none hidden sm:inline-block">
                Ctrl + K
              </span>
            )}
          </div>
          {searchQuery && (
            <motion.span 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-[11px] whitespace-nowrap bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-2.5 py-1.5 rounded-full font-bold border border-blue-100 dark:border-blue-900/40"
            >
              {filteredNotes.length === 1 ? '1 match' : `${filteredNotes.length} matches`}
            </motion.span>
          )}
        </div>
      </div>

      {/* Classic Expanding Desktop Input Card (Google Keep Mode) */}
      <div ref={containerRef} className="max-w-xl mx-auto w-full relative z-20 my-4 hidden md:block">
        <div className={cn(
          "bg-white dark:bg-surface-800 rounded-xl shadow-lg border border-surface-200 dark:border-surface-700 transition-all duration-300 overflow-hidden",
          NOTE_COLORS.find(c => c.value === color)?.bg
        )}>
          {/* Header Preview Image inside active creator */}
          {imageUrl && (
            <div className="w-full h-36 relative overflow-hidden group">
              <img src={imageUrl} alt="Cover Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <button 
                onClick={() => setImageUrl('')}
                className="absolute top-2.5 right-2.5 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/75 transition-colors z-20"
                title="Remove cover photo"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {!isExpanded ? (
            <div 
              onClick={() => setIsExpanded(true)}
              className="p-4 flex justify-between items-center cursor-pointer text-surface-500 hover:bg-surface-50/50 dark:hover:bg-surface-700/50"
            >
              <span className="text-xs font-semibold tracking-tight text-surface-400 block">Take a daily task note...</span>
              <div className="flex items-center gap-2">
                <button 
                  type="button" 
                  onClick={(e) => { e.stopPropagation(); setNoteType('checklist'); setIsExpanded(true); }}
                  className="p-2 text-surface-500 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-surface-100/50 dark:hover:bg-surface-700 rounded-lg"
                  title="New list"
                >
                  <CheckSquare size={16} />
                </button>
                <button 
                  type="button" 
                  onClick={(e) => { e.stopPropagation(); setIsExpanded(true); fileInputRef.current?.click(); }}
                  className="p-2 text-surface-500 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-surface-100/50 dark:hover:bg-surface-700 rounded-lg"
                  title="New photo note"
                >
                  <ImageIcon size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div 
              className="p-4 space-y-4"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'create')}
            >
              {/* Title Input & Pin */}
              <div className="flex justify-between items-center gap-2">
                <input 
                  type="text" 
                  placeholder="Title" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-transparent font-extrabold text-sm placeholder-surface-400 focus:outline-none focus:ring-0 select-text"
                />
                <button
                  type="button"
                  onClick={() => setIsPinned(!isPinned)}
                  className={cn(
                    "p-1.5 rounded-full transition-all duration-200",
                    isPinned 
                      ? "text-[#7C4DFF] bg-[#7C4DFF]/10 scale-110" 
                      : "text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-700"
                  )}
                  title={isPinned ? "Unpin note" : "Pin note"}
                >
                  <Pin size={16} className={cn(isPinned ? "fill-[#7C4DFF]" : "")} />
                </button>
              </div>

              {/* Note Type specific inputs */}
              {noteType === 'text' ? (
                <div className="space-y-1.5 w-full">
                  {/* Inline formatting toolbar */}
                  <div className="flex items-center gap-1 select-none opacity-85 hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => insertFormatting('bold', 'quick')}
                      className="p-1 px-1.5 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-450 dark:text-surface-400 hover:text-surface-800 dark:hover:text-white text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                      title="Bold selection"
                    >
                      <Bold size={10} strokeWidth={2.5} />
                      <span>Bold</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('italic', 'quick')}
                      className="p-1 px-1.5 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-450 dark:text-surface-400 hover:text-surface-800 dark:hover:text-white text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                      title="Italic selection"
                    >
                      <Italic size={10} strokeWidth={2.5} />
                      <span>Italic</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('bullet', 'quick')}
                      className="p-1 px-1.5 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-450 dark:text-surface-400 hover:text-surface-800 dark:hover:text-white text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                      title="Insert Bullet List marker"
                    >
                      <List size={10} strokeWidth={2.5} />
                      <span>Bullet</span>
                    </button>
                  </div>
                  <textarea 
                    ref={quickTextAreaRef}
                    placeholder="Take a daily note..." 
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={3}
                    className="w-full bg-transparent text-xs text-surface-900 dark:text-white placeholder-surface-400 focus:outline-none focus:ring-0 resize-none select-text leading-relaxed"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  {/* List Items of checklists */}
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {todos.map((todo) => (
                      <div key={todo.id} className="flex items-center justify-between gap-2 bg-surface-50/40 dark:bg-surface-700/20 px-2.5 py-1 rounded-lg">
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            checked={todo.completed} 
                            onChange={() => handleToggleCreatorTodo(todo.id)}
                            className="h-3.5 w-3.5 text-violet-600 rounded border-surface-300 dark:border-surface-600 focus:ring-violet-500"
                          />
                          <span className={cn(
                            "text-xs font-semibold",
                            todo.completed ? "line-through text-surface-400" : ""
                          )}>
                            {todo.text}
                          </span>
                        </div>
                        <button 
                          onClick={() => handleRemoveTodoItem(todo.id)}
                          type="button" 
                          className="text-surface-400 hover:text-rose-500"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Todo item append row */}
                  <div className="flex items-center gap-2">
                    <input 
                      type="text" 
                      placeholder="Add checkbox item..." 
                      value={todoInput}
                      onChange={(e) => setTodoInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTodoItem())}
                      className="w-full bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-750 px-3 py-1.5 rounded-lg text-xs placeholder-surface-400 focus:outline-none"
                    />
                    <button 
                      type="button"
                      onClick={handleAddTodoItem}
                      className="p-1.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 select-none shrink-0"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* Tag display */}
              {selectedLabels.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedLabels.map(lbl => (
                    <span key={lbl} className="inline-flex items-center gap-1 bg-surface-900/10 dark:bg-white/10 px-2.5 py-1 rounded-full text-[10px] font-extrabold text-surface-750 dark:text-surface-300">
                      <Hash size={9} />
                      {lbl}
                    </span>
                  ))}
                </div>
              )}

              {/* Uploading loading indicator */}
              {isUploading && (
                <div className="flex items-center gap-2 text-surface-450 text-[11px] font-bold">
                  <Loader2 size={12} className="animate-spin text-violet-600" />
                  Compressing cover header photo...
                </div>
              )}

              {/* Lower Customization Toolbar */}
              <div className="flex justify-between items-center pt-2 border-t border-surface-200/50 dark:border-surface-700/50">
                <div className="flex items-center gap-1.5 relative">
                  
                  {/* Theme Color Button Trigger */}
                  <div className="relative">
                    <button 
                      type="button" 
                      onClick={() => { setShowColorPicker(showColorPicker === 'create' ? null : 'create'); setShowLabelPicker(null); setShowImagePicker(null); }}
                      className="p-1.5 text-surface-500 hover:text-surface-900 dark:hover:text-surface-200 hover:bg-surface-100/50 dark:hover:bg-surface-700 rounded-lg transition-colors"
                      title="Custom note colors"
                    >
                      <Palette size={14} />
                    </button>

                    <AnimatePresence>
                      {showColorPicker === 'create' && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-xl border border-surface-250 dark:border-surface-700 grid grid-cols-4 sm:grid-cols-6 gap-1.5 z-30 w-44 sm:w-56"
                        >
                          {NOTE_COLORS.map((c) => (
                            <button
                              key={c.value}
                              type="button"
                              onClick={() => selectColor(c.value, 'create')}
                              className={cn(
                                "h-6 w-6 rounded-full cursor-pointer hover:ring-2 hover:ring-violet-500/50 transition-all",
                                c.preview
                              )}
                              title={c.name}
                            />
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Labels popover button */}
                  <div className="relative">
                    <button 
                      type="button"
                      onClick={() => { setShowLabelPicker(showLabelPicker === 'create' ? null : 'create'); setShowColorPicker(null); setShowImagePicker(null); }}
                      className="p-1.5 text-surface-500 hover:text-surface-900 dark:hover:text-surface-200 hover:bg-surface-100/50 dark:hover:bg-surface-700 rounded-lg transition-colors"
                      title="Labels"
                    >
                      <Hash size={14} />
                    </button>
                    
                    <AnimatePresence>
                      {showLabelPicker === 'create' && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-xl border border-surface-250 dark:border-surface-700 space-y-1 z-30 w-36"
                        >
                          <p className="text-[9px] font-black uppercase text-surface-400 tracking-wider px-2 py-0.5 mb-1">Pick Labels</p>
                          {labelOptions.map(l => {
                            const isSel = selectedLabels.includes(l);
                            const lDef = labelDefs.find(d => d.name === l);
                            const colorClass = LABEL_COLOR_CLASSES[lDef?.color || 'slate'] || LABEL_COLOR_CLASSES.slate;
                            return (
                              <button
                                key={l}
                                type="button"
                                onClick={() => toggleLabelSelection(l, 'create')}
                                className={cn(
                                  "w-full text-left px-2 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center justify-between",
                                  isSel ? "bg-violet-500/10 text-violet-600 dark:text-violet-400 font-extrabold" : "hover:bg-surface-100 dark:hover:bg-surface-700"
                                )}
                              >
                                <span className="flex items-center gap-1.5 min-w-0">
                                  <span className={cn("w-2 h-2 rounded-full shrink-0", colorClass.dot)} />
                                  <span className="truncate">{l}</span>
                                </span>
                                {isSel && <Check size={10} />}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Cover image uploader / preset trigger popover */}
                  <div className="relative border-r border-surface-200/50 pr-1.5 mr-0.5">
                    <button 
                      type="button"
                      onClick={() => { setShowImagePicker(showImagePicker === 'create' ? null : 'create'); setShowColorPicker(null); setShowLabelPicker(null); }}
                      className={cn(
                        "p-1.5 rounded-lg transition-colors text-surface-500 hover:text-surface-900 dark:hover:text-surface-200 hover:bg-surface-100/50 dark:hover:bg-surface-700",
                        imageUrl ? "text-violet-600 bg-violet-500/10" : ""
                      )}
                      title="Add Cover Image"
                    >
                      <ImageIcon size={14} />
                    </button>
                    
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={(e) => handleFileUpload(e, 'create')}
                      accept="image/*"
                      className="hidden" 
                    />

                    <AnimatePresence>
                      {showImagePicker === 'create' && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute bottom-full left-0 mb-2 p-3 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 dark:border-surface-700 w-64 z-30 space-y-3"
                        >
                          <p className="text-[10px] font-extrabold uppercase text-surface-500 dark:text-surface-400 tracking-wider">Choose Cover Image</p>
                          
                          {/* File manual selector */}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-surface-100 hover:bg-surface-200 dark:bg-surface-200 dark:hover:bg-surface-300 rounded-lg text-xs font-bold text-surface-700 dark:text-surface-700 transition-colors"
                          >
                            <Upload size={13} />
                            Upload Cover Photo
                          </button>

                          {/* Curated Grid of stock highlights */}
                          <div className="space-y-1.5">
                            <span className="text-[9px] font-extrabold text-surface-400 block">Or Choose Presets</span>
                            <div className="grid grid-cols-3 gap-1">
                              {IMAGE_PRESETS.map((preset) => (
                                <button
                                  key={preset.name}
                                  type="button"
                                  onClick={() => selectPresetImage(preset.url, 'create')}
                                  className="group relative h-10 w-full overflow-hidden rounded border border-surface-200 hover:border-violet-500 transition-all"
                                  title={preset.name}
                                >
                                  <img src={preset.url} alt={preset.name} className="h-full w-full object-cover" />
                                  <span className="absolute inset-0 bg-black/40 text-[7px] text-white font-extrabold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    {preset.name}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* URL Paste Toggle */}
                          <div className="space-y-2 border-t border-surface-100 dark:border-surface-700 pt-2">
                            {!showUrlField ? (
                              <button
                                type="button"
                                onClick={() => setShowUrlField(true)}
                                className="text-[9px] text-violet-600 hover:underline font-extrabold flex items-center gap-1"
                              >
                                <LinkIcon size={10} /> Paste direct image link instead
                              </button>
                            ) : (
                              <div className="flex gap-1.5">
                                <input 
                                  type="url" 
                                  placeholder="Paste direct URL..."
                                  value={customUrlInput}
                                  onChange={(e) => setCustomUrlInput(e.target.value)}
                                  className="w-full h-8 px-2 bg-surface-50 dark:bg-surface-900 text-[10px] rounded border border-surface-250 dark:border-surface-700 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddCustomUrl('create')}
                                  className="px-2 h-8 bg-violet-650 hover:bg-violet-700 text-white rounded text-[10px] font-black"
                                >
                                  Use
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Toggle note state type button */}
                  <button 
                    type="button"
                    onClick={() => setNoteType(noteType === 'text' ? 'checklist' : 'text')}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors text-surface-500",
                      noteType === 'checklist' ? 'bg-violet-600/10 text-violet-600' : 'hover:text-surface-900 hover:bg-surface-100/50'
                    )}
                    title="Switch note modes"
                  >
                    <CheckSquare2 size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={resetNoteCreator}
                    className="px-3 py-1 text-[11px] font-bold text-surface-450 hover:text-surface-800"
                  >
                    Clear
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleSaveNote()}
                    className="px-3.5 py-1.5 bg-violet-600 text-white font-bold rounded-lg text-xs tracking-tight hover:bg-violet-750 select-none shadow-md shadow-violet-600/15"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Pills and Layout View Switch Toggles / Manage Labels Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-surface-200/40 dark:border-surface-750/30">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0 scroll-smooth flex-1">
          <button
            onClick={() => setSelectedFilterLabel('All')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap border",
              selectedFilterLabel === 'All'
                ? "bg-violet-600 border-violet-650 text-white shadow-sm"
                : "bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-750"
            )}
          >
            <FileText size={12} />
            <span>All Notes</span>
          </button>

          <button
            onClick={() => setSelectedFilterLabel('Archived')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap border",
              selectedFilterLabel === 'Archived'
                ? "bg-amber-650 border-amber-550 text-white shadow-sm"
                : "bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-750"
            )}
          >
            <Archive size={12} />
            <span>Archived</span>
          </button>

          <div className="h-4 w-px bg-surface-250 dark:bg-surface-700 mx-1 shrink-0" />

          {labelDefs.map(l => (
            <button
              key={l.name}
              onClick={() => setSelectedFilterLabel(l.name)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap border",
                selectedFilterLabel === l.name
                  ? "bg-violet-100 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 border-violet-300/60 dark:border-violet-850"
                  : "bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-750"
              )}
            >
              <span className={cn(
                "w-1.5 h-1.5 rounded-full shrink-0",
                LABEL_COLOR_CLASSES[l.color]?.dot || 'bg-slate-400'
              )} />
              <span>{l.name}</span>
            </button>
          ))}
        </div>
        
        {/* Actions layout bar */}
        <div className="flex items-center justify-end gap-1.5 self-end sm:self-auto">
          {/* Edit/Manage labels icon toggle */}
          <button 
            type="button"
            onClick={() => setIsManageLabelsOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-400 hover:bg-surface-200 transition-colors cursor-pointer"
            title="Manage custom labels"
          >
            <Edit3 size={11} className="text-violet-500" />
            <span>Labels</span>
          </button>

          <div className="h-4 w-px bg-surface-250 dark:bg-surface-700 mx-0.5" />

          {/* Grid vs List View toggle */}
          <div className="flex items-center bg-surface-100 dark:bg-surface-800 p-0.5 rounded-lg border border-surface-250 dark:border-surface-700">
            <button 
              type="button"
              onClick={() => {
                setViewMode('grid');
                localStorage.setItem('keep_notes_view_mode', 'grid');
              }}
              className={cn(
                "p-1 rounded transition-colors cursor-pointer",
                viewMode === 'grid' 
                  ? "bg-white dark:bg-surface-700 shadow-sm text-violet-600 dark:text-violet-200" 
                  : "text-surface-450 hover:text-surface-800 dark:hover:text-surface-200"
              )}
              title="Grid Layout"
            >
              <LayoutGrid size={13} />
            </button>
            <button 
              type="button"
              onClick={() => {
                setViewMode('list');
                localStorage.setItem('keep_notes_view_mode', 'list');
              }}
              className={cn(
                "p-1 rounded transition-colors cursor-pointer",
                viewMode === 'list' 
                  ? "bg-white dark:bg-surface-700 shadow-sm text-violet-600 dark:text-violet-200" 
                  : "text-surface-450 hover:text-surface-800 dark:hover:text-surface-200"
              )}
              title="List Layout"
            >
              <List size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid View of Notes */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-surface-400">
          <Loader2 size={32} className="animate-spin text-violet-600" />
          <p className="text-xs font-bold tracking-tight">Synchronizing task notes ledger...</p>
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-24 card-professional p-10 border border-dashed border-surface-250 dark:border-surface-750 flex flex-col items-center justify-center max-w-lg mx-auto">
          <CheckCircle size={44} className="text-violet-500 mb-4 opacity-80" />
          <h3 className="font-extrabold text-xl text-surface-850 dark:text-surface-50">Your Slate is Clean</h3>
          <p className="text-xs text-surface-500 mt-2 max-w-xs mx-auto leading-relaxed">
            Create daily lists of checklists, color coordinate categories, attach cover illustrations, and keep your tasks organized in real-time.
          </p>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="text-center py-20 card-professional p-10 border border-dashed border-surface-200 dark:border-surface-800 flex flex-col items-center justify-center max-w-md mx-auto animate-fadeIn">
          {selectedFilterLabel === 'Archived' ? (
            <>
              <Archive size={40} className="text-amber-500 mb-4 opacity-80 animate-bounce" />
              <h3 className="font-extrabold text-[16px] text-surface-850 dark:text-surface-50">No Archived Records</h3>
              <p className="text-[11px] text-surface-500 mt-1 max-w-xs mx-auto leading-relaxed font-semibold">
                Your archive drawer is empty. Move less urgent tasks out of your primary dashboard using the Archive action on the card.
              </p>
            </>
          ) : selectedFilterLabel !== 'All' ? (
            <>
              <Hash size={40} className="text-violet-500 mb-4 opacity-80" />
              <h3 className="font-extrabold text-[16px] text-surface-850 dark:text-surface-50">No Labeled Notes</h3>
              <p className="text-[11px] text-surface-500 mt-1 max-w-xs mx-auto leading-relaxed font-semibold">
                No items have been assigned to the "{selectedFilterLabel}" folder yet.
              </p>
            </>
          ) : (
            <>
              <Search size={40} className="text-surface-400 mb-4 opacity-80" />
              <h3 className="font-extrabold text-[16px] text-surface-850 dark:text-surface-50">No results found</h3>
              <p className="text-[11px] text-surface-500 mt-1 max-w-xs mx-auto leading-relaxed font-semibold">
                Try searching different terms or clearing active filters.
              </p>
            </>
          )}
        </div>
      ) : (
        <div id="notes-masonry-container" className="space-y-8 animate-fadeIn">
          
          {/* Pinned notes list */}
          {pinnedNotes.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-[#7C4DFF] dark:text-[#a07cff] flex items-center gap-1.5">
                <Pin size={10} className="fill-[#7C4DFF]" />
                Pinned Records
              </h3>
              
              <div className={cn(
                viewMode === 'grid' 
                  ? "columns-2 sm:columns-2 md:columns-3 lg:columns-4 gap-4 w-full max-w-6xl mx-auto" 
                  : "grid grid-cols-1 gap-3 w-full max-w-2xl mx-auto"
              )}>
                {pinnedNotes.map((note) => (
                  <div key={note.id} className={cn(viewMode === 'grid' ? "break-inside-avoid mb-3.5" : "w-full mb-0")}>
                    <NoteCard 
                      key={note.id} 
                      note={note} 
                      viewMode={viewMode}
                      onEdit={setEditingNote} 
                      onDelete={triggerDeleteNote}
                      onTogglePin={updateExistingNote}
                      onToggleArchive={(noteToToggle, e) => {
                        e.stopPropagation();
                        updateExistingNote({ 
                          ...noteToToggle, 
                          archived: !noteToToggle.archived, 
                          isPinned: noteToToggle.archived ? noteToToggle.isPinned : false 
                        });
                      }}
                      onToggleTodo={handleToggleCardTodo}
                      showColorPicker={showColorPicker}
                      setShowColorPicker={setShowColorPicker}
                      showLabelPicker={showLabelPicker}
                      setShowLabelPicker={setShowLabelPicker}
                      showImagePicker={showImagePicker}
                      setShowImagePicker={setShowImagePicker}
                      showReminderPicker={showReminderPicker}
                      setShowReminderPicker={setShowReminderPicker}
                      selectColor={selectColor}
                      toggleLabelSelection={toggleLabelSelection}
                      selectPresetImage={selectPresetImage}
                      labelOptions={labelOptions}
                      labelDefs={labelDefs}
                      customUrlInput={customUrlInput}
                      setCustomUrlInput={setCustomUrlInput}
                      showUrlField={showUrlField}
                      setShowUrlField={setShowUrlField}
                      onAddCustomUrl={() => handleAddCustomUrl('edit')}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Others notes list */}
          {otherNotes.length > 0 && (
            <div className="space-y-4">
              {pinnedNotes.length > 0 && (
                <h3 className="text-[10px] font-black uppercase tracking-widest text-surface-400 dark:text-surface-500">
                  Other Records
                </h3>
              )}
              
              <div className={cn(
                viewMode === 'grid' 
                  ? "columns-2 sm:columns-2 md:columns-3 lg:columns-4 gap-4 w-full max-w-6xl mx-auto" 
                  : "grid grid-cols-1 gap-3 w-full max-w-2xl mx-auto"
              )}>
                {otherNotes.map((note) => (
                  <div key={note.id} className={cn(viewMode === 'grid' ? "break-inside-avoid mb-3.5" : "w-full mb-0")}>
                    <NoteCard 
                      key={note.id} 
                      note={note} 
                      viewMode={viewMode}
                      onEdit={setEditingNote} 
                      onDelete={triggerDeleteNote}
                      onTogglePin={updateExistingNote}
                      onToggleArchive={(noteToToggle, e) => {
                        e.stopPropagation();
                        updateExistingNote({ 
                          ...noteToToggle, 
                          archived: !noteToToggle.archived, 
                          isPinned: noteToToggle.archived ? noteToToggle.isPinned : false 
                        });
                      }}
                      onToggleTodo={handleToggleCardTodo}
                      showColorPicker={showColorPicker}
                      setShowColorPicker={setShowColorPicker}
                      showLabelPicker={showLabelPicker}
                      setShowLabelPicker={setShowLabelPicker}
                      showImagePicker={showImagePicker}
                      setShowImagePicker={setShowImagePicker}
                      showReminderPicker={showReminderPicker}
                      setShowReminderPicker={setShowReminderPicker}
                      selectColor={selectColor}
                      toggleLabelSelection={toggleLabelSelection}
                      selectPresetImage={selectPresetImage}
                      labelOptions={labelOptions}
                      labelDefs={labelDefs}
                      customUrlInput={customUrlInput}
                      setCustomUrlInput={setCustomUrlInput}
                      showUrlField={showUrlField}
                      setShowUrlField={setShowUrlField}
                      onAddCustomUrl={() => handleAddCustomUrl('edit')}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}


          {/* Fallback if label filtering returns empty */}
          {filteredNotes.length === 0 && (
            <div className="text-center py-14 card-professional max-w-sm mx-auto p-6">
              <CircleAlert size={32} className="text-surface-400 mb-3 mx-auto" />
              <p className="text-xs font-bold text-surface-500">No notes matched the filters.</p>
            </div>
          )}
        </div>
      )}

      {/* Center Modal Layout for editing notes */}
      <AnimatePresence>
        {editingNote && (
          <div className="fixed inset-0 bg-surface-950/40 dark:bg-surface-950/70 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'edit')}
              className={cn(
                "w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-surface-200 dark:border-surface-700/50 p-6 flex flex-col justify-between relative",
                NOTE_COLORS.find(c => c.value === editingNote.color)?.bg
              )}
            >
              {/* Top Right Floating Toolbar */}
              <div className={cn(
                "absolute top-4 right-4 z-30 flex items-center gap-1 shrink-0 p-1 rounded-lg border shadow-sm backdrop-blur-md transition-colors",
                editingNote.imageUrl 
                  ? "bg-black/50 border-white/20 text-white shadow-black/20" 
                  : "bg-surface-50/50 dark:bg-surface-800/80 border-surface-200/50 dark:border-surface-700/50 text-surface-500"
              )}>
                {/* Convert to list layout switcher */}
                <button
                  type="button"
                  onClick={() => {
                    if (editingNote.todos && editingNote.todos.length > 0) {
                      const flatText = editingNote.todos.map(t => t.text).join('\n');
                      setEditingNote({ ...editingNote, todos: [], content: flatText });
                    } else {
                      const items = editingNote.content.split('\n')
                        .filter(txt => txt.trim().length > 0)
                        .map((val, idx) => ({ id: `${idx}_${Date.now()}`, text: val.trim(), completed: false }));
                      setEditingNote({ ...editingNote, todos: items, content: '' });
                    }
                  }}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    (editingNote.todos && editingNote.todos.length > 0) 
                      ? (editingNote.imageUrl ? "bg-white/20 text-white" : "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400") 
                      : (editingNote.imageUrl ? "hover:bg-white/20 text-white/80 hover:text-white" : "hover:text-surface-900 dark:hover:text-surface-200 hover:bg-white dark:hover:bg-surface-700")
                  )}
                  title="Toggle Layout List"
                >
                  <CheckSquare2 size={15} />
                </button>
                <div className={cn("w-[1px] h-4 mx-0.5", editingNote.imageUrl ? "bg-white/20" : "bg-surface-200 dark:bg-surface-700")}></div>
                
                <button 
                  type="button"
                  onClick={() => {
                    const updated = { 
                      ...editingNote, 
                      archived: !editingNote.archived,
                      isPinned: editingNote.archived ? editingNote.isPinned : false
                    };
                    setEditingNote(updated);
                  }}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    editingNote.archived 
                      ? (editingNote.imageUrl ? "bg-amber-500/40 text-amber-100" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400") 
                      : (editingNote.imageUrl ? "hover:bg-white/20 text-white/80 hover:text-white" : "hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20")
                  )}
                  title={editingNote.archived ? "Unarchive Note" : "Archive Note"}
                >
                  <Archive size={15} />
                </button>

                <button 
                  type="button"
                  onClick={() => { triggerDeleteNote(editingNote.id); setEditingNote(null); }}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    editingNote.imageUrl ? "hover:bg-rose-500/40 text-white/80 hover:text-white" : "hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-surface-500"
                  )}
                  title="Delete note"
                >
                  <Trash2 size={15} />
                </button>
                
                <div className={cn("w-[1px] h-4 mx-0.5", editingNote.imageUrl ? "bg-white/20" : "bg-surface-200 dark:bg-surface-700")}></div>
                
                <button 
                  onClick={() => setEditingNote({ ...editingNote, isPinned: !editingNote.isPinned })}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    editingNote.isPinned 
                      ? (editingNote.imageUrl ? "bg-white/20 text-white" : "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400") 
                      : (editingNote.imageUrl ? "hover:bg-white/20 text-white/80 hover:text-white" : "hover:text-surface-900 hover:bg-white dark:hover:bg-surface-700 text-surface-500")
                  )}
                  title="Toggle Pin"
                >
                  <Pin size={15} className={cn(editingNote.isPinned ? "fill-current" : "")} />
                </button>

                <div className={cn("w-[1px] h-4 mx-0.5", editingNote.imageUrl ? "bg-white/20" : "bg-surface-200 dark:bg-surface-700")}></div>

                <button 
                  onClick={() => setEditingNote(null)}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    editingNote.imageUrl ? "hover:bg-white/20 text-white/80 hover:text-white" : "hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-500 hover:text-surface-900 dark:hover:text-surface-200"
                  )}
                  title="Close"
                >
                  <X size={15} />
                </button>
              </div>

              <div className={cn("space-y-4", !editingNote.imageUrl && "pt-8")}>
                {/* Active Cover Header */}
                {editingNote.imageUrl && (
                  <div className="w-full h-40 -mx-6 -mt-6 mb-4 relative overflow-hidden group">
                    <img src={editingNote.imageUrl} alt="Note Header" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      onClick={() => setEditingNote({ ...editingNote, imageUrl: "" })}
                      className="absolute top-4 left-4 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/85 transition-colors z-20"
                      title="Remove Header Cover"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}

                {/* Drag zone indicator when cover image doesn't exist */}
                {!editingNote.imageUrl && (
                  <div className="border border-dashed border-surface-300 dark:border-surface-600 rounded-xl p-4 text-center cursor-pointer hover:bg-surface-50/20 text-surface-450 dark:text-surface-400">
                    <span className="text-[10px] font-bold">Drag and drop any picture here to set cover header!</span>
                  </div>
                )}

                {/* Title */}
                <div className="flex justify-between items-center gap-3 mb-2">
                  <input 
                    type="text" 
                    value={editingNote.title}
                    onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
                    className="w-full bg-transparent font-black text-xl focus:outline-none focus:ring-0 select-text tracking-tight"
                    placeholder="Title"
                  />
                </div>

                {/* Text Content vs Checklist Items */}
                {editingNote.todos && editingNote.todos.length > 0 ? (
                  <div className="space-y-3">
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {editingNote.todos.map((todo) => (
                        <div key={todo.id} className="flex items-center justify-between gap-1.5 bg-surface-50/10 p-1.5 rounded-lg border border-surface-200/20">
                          <div className="flex items-center gap-2 flex-1">
                            <input 
                              type="checkbox" 
                              checked={todo.completed}
                              onChange={() => handleToggleEditingTodo(todo.id)}
                              className="h-3.5 w-3.5 text-violet-600 rounded border-surface-300 focus:ring-violet-500"
                            />
                            <span className={cn(
                              "text-xs font-semibold bg-transparent border-0 focus:ring-0 select-text",
                              todo.completed ? "line-through text-surface-400 font-normal" : ""
                            )}>
                              {todo.text}
                            </span>
                          </div>
                          <button 
                            type="button" 
                            onClick={() => handleRemoveEditingTodoItem(todo.id)}
                            className="text-surface-400 hover:text-rose-500"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Quick adder inside modal */}
                    <div className="flex items-center gap-2">
                      <input 
                        type="text" 
                        placeholder="Add checklist item..." 
                        value={editingTodoInput}
                        onChange={(e) => setEditingTodoInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddEditingTodoItem())}
                        className="w-full bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-750 px-3 py-1.5 rounded-lg text-xs focus:outline-none"
                      />
                      <button 
                        type="button" 
                        onClick={handleAddEditingTodoItem}
                        className="p-1.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 shrink-0 select-none"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Lightweight Rich Formatting Toolbar */}
                    <div className="flex items-center gap-1 pb-1 border-b border-surface-250/20 dark:border-surface-700/20 select-none">
                      <button
                        type="button"
                        onClick={() => insertFormatting('bold', 'edit')}
                        className="p-1 px-2 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-550 dark:text-surface-400 hover:text-surface-850 dark:hover:text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                        title="Format selection as Bold"
                      >
                        <Bold size={11} strokeWidth={2.5} />
                        <span>Bold</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('italic', 'edit')}
                        className="p-1 px-2 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-550 dark:text-surface-400 hover:text-surface-850 dark:hover:text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                        title="Format selection as Italic"
                      >
                        <Italic size={11} strokeWidth={2.5} />
                        <span>Italic</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('bullet', 'edit')}
                        className="p-1 px-2 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-550 dark:text-surface-400 hover:text-surface-850 dark:hover:text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                        title="Insert bullet item"
                      >
                        <List size={11} strokeWidth={2.5} />
                        <span>Bullet</span>
                      </button>
                    </div>
                    
                    <textarea 
                      ref={editTextAreaRef}
                      value={editingNote.content}
                      onChange={(e) => setEditingNote({ ...editingNote, content: e.target.value })}
                      rows={6}
                      className="w-full bg-transparent text-xs focus:outline-none focus:ring-0 resize-none select-text leading-relaxed"
                      placeholder="Take a daily note..."
                    />
                  </div>
                )}

                {/* Display active label tags pills - Color Coded! */}
                {editingNote.labels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {editingNote.labels.map(lbl => {
                      const tagDef = labelDefs.find(def => def.name === lbl);
                      const colorConfig = tagDef ? LABEL_COLOR_CLASSES[tagDef.color] || LABEL_COLOR_CLASSES.slate : LABEL_COLOR_CLASSES.slate;
                      return (
                        <span 
                          key={lbl} 
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition-all",
                            colorConfig.bg,
                            colorConfig.text,
                            colorConfig.border
                          )}
                        >
                          <span className={cn("w-1.5 h-1.5 rounded-full", colorConfig.dot)} />
                          <span>{lbl}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Lower tools toolbar */}
              <div className="flex justify-between items-center mt-6 pt-3 border-t border-surface-200/50 dark:border-surface-700/50">
                <div className="flex items-center gap-1.5 relative">
                  
                  {/* Colors picker */}
                  <div className="relative">
                    <button 
                      type="button"
                      onClick={() => { setShowColorPicker(showColorPicker === editingNote.id ? null : editingNote.id); setShowLabelPicker(null); setShowImagePicker(null); }}
                      className="p-1.5 text-surface-450 hover:text-surface-900 dark:text-surface-300 hover:bg-surface-100/50 rounded-lg transition-colors"
                      title="Update Colors"
                    >
                      <Palette size={14} />
                    </button>
                    {showColorPicker === editingNote.id && (
                      <div className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 dark:border-surface-750 grid grid-cols-4 sm:grid-cols-6 gap-1.5 z-30 w-44 sm:w-56">
                        {NOTE_COLORS.map(c => (
                          <button 
                            key={c.value} 
                            type="button" 
                            onClick={() => selectColor(c.value, 'edit')}
                            className={cn("h-6 w-6 rounded-full cursor-pointer hover:ring-2 hover:ring-violet-500/50", c.preview)}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Labels filter */}
                  <div className="relative">
                    <button 
                      type="button"
                      onClick={() => { setShowLabelPicker(showLabelPicker === editingNote.id ? null : editingNote.id); setShowColorPicker(null); setShowImagePicker(null); }}
                      className="p-1.5 text-surface-450 hover:text-surface-900 dark:text-surface-300 hover:bg-surface-100/50 rounded-lg transition-colors"
                      title="Labels"
                    >
                      <Hash size={14} />
                    </button>
                    {showLabelPicker === editingNote.id && (
                      <div className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 dark:border-surface-750 space-y-1 z-30 w-36">
                        {labelOptions.map(l => {
                          const isSel = editingNote.labels.includes(l);
                          const lDef = labelDefs.find(d => d.name === l);
                          const colorClass = LABEL_COLOR_CLASSES[lDef?.color || 'slate'] || LABEL_COLOR_CLASSES.slate;
                          return (
                            <button
                              key={l}
                              type="button"
                              onClick={() => toggleLabelSelection(l, 'edit')}
                              className={cn(
                                "w-full text-left px-2 py-1.5 rounded-md text-[11px] font-bold transition-all flex items-center justify-between",
                                isSel ? "bg-violet-500/10 text-violet-600 dark:text-violet-400 font-extrabold" : "hover:bg-surface-100 dark:hover:bg-surface-700"
                              )}
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span className={cn("w-2 h-2 rounded-full shrink-0", colorClass.dot)} />
                                <span className="truncate">{l}</span>
                              </span>
                              {isSel && <Check size={10} />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Image Pick update inside edit modal */}
                  <div className="relative border-r border-surface-200/50 pr-1.5 mr-0.5 animate-fadeIn">
                    <button 
                      type="button"
                      onClick={() => { setShowImagePicker(showImagePicker === editingNote.id ? null : editingNote.id); setShowColorPicker(null); setShowLabelPicker(null); }}
                      className="p-1.5 text-surface-450 hover:text-surface-900 dark:text-surface-300 hover:bg-surface-100/50 rounded-lg transition-colors"
                      title="Change Cover Cover"
                    >
                      <ImageIcon size={14} />
                    </button>
                    
                    {showImagePicker === editingNote.id && (
                      <div className="absolute bottom-full left-0 mb-2 p-3 bg-white dark:bg-surface-200 rounded-xl shadow-2xl border border-surface-200 dark:border-surface-800 w-64 z-30 space-y-3">
                        <p className="text-[10px] font-extrabold uppercase text-surface-500 tracking-wider">Choose Cover</p>
                        <button
                          type="button"
                          onClick={() => modalFileInputRef.current?.click()}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-surface-100 hover:bg-surface-200 dark:bg-surface-200 dark:hover:bg-surface-300 rounded-lg text-xs font-bold transition-colors"
                        >
                          <Upload size={13} />
                          Upload cover image
                        </button>
                        <input 
                          type="file" 
                          ref={modalFileInputRef} 
                          onChange={(e) => handleFileUpload(e, 'edit')}
                          accept="image/*"
                          className="hidden" 
                        />
                        
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-extrabold text-surface-400 block">Cover Presets</span>
                          <div className="grid grid-cols-3 gap-1">
                            {IMAGE_PRESETS.map((p) => (
                              <button
                                key={p.name}
                                type="button"
                                onClick={() => selectPresetImage(p.url, 'edit')}
                                className="h-10 w-full overflow-hidden rounded border border-surface-200 hover:border-violet-500 transition-all focus:outline-none"
                              >
                                <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* URL Paste Toggle inside edit */}
                        <div className="space-y-2 border-t border-surface-100 dark:border-surface-700 pt-2 text-left">
                          {!showUrlField ? (
                            <button
                              type="button"
                              onClick={() => setShowUrlField(true)}
                              className="text-[9px] text-violet-600 hover:underline font-extrabold flex items-center gap-1"
                            >
                              <LinkIcon size={10} /> Use an external image URL
                            </button>
                          ) : (
                            <div className="flex gap-1.5">
                              <input 
                                type="url" 
                                placeholder="Paste cover link..."
                                value={customUrlInput}
                                onChange={(e) => setCustomUrlInput(e.target.value)}
                                className="w-full h-8 px-2 bg-surface-50 dark:bg-surface-900 text-[10px] rounded border border-surface-250 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddCustomUrl('edit')}
                                className="px-2 h-8 bg-violet-650 hover:bg-violet-700 text-white rounded text-[10px] font-black"
                              >
                                Add
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                </div>

                <div className="flex justify-between items-center mt-4">
                  <div className="flex items-center gap-2">
                    <p className="text-[9px] font-extrabold text-surface-450 mr-2">
                      Synced {new Date(editingNote.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {/* Confirm CTAs */}
                  <div className="flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={() => setEditingNote(null)} 
                      className="px-4 py-2 bg-surface-200 hover:bg-surface-300 dark:bg-surface-700 dark:hover:bg-surface-600 text-surface-800 dark:text-surface-200 font-bold rounded-xl text-xs transition-all cursor-pointer active:scale-95"
                    >
                      Cancel
                    </button>
                    <button 
                      type="button"
                      onClick={async () => {
                        const hasText = editingNote.title.trim().length > 0 || editingNote.content.trim().length > 0;
                        const hasTodos = editingNote.todos && editingNote.todos.length > 0;
                        const hasImage = editingNote.imageUrl && editingNote.imageUrl.trim().length > 0;
                        if (!hasText && !hasTodos && !hasImage) {
                          return;
                        }
                        updateExistingNote(editingNote); // Fire and forget
                        setEditingNote(null);
                      }}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs shadow-md shadow-blue-600/20 active:scale-[0.96] transition-all cursor-pointer"
                    >
                      Update
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Manage Labels Modal */}
      <AnimatePresence>
        {isManageLabelsOpen && (
          <div className="fixed inset-0 bg-surface-950/40 dark:bg-surface-950/60 flex items-center justify-center z-55 p-4 backdrop-blur-xs animate-fadeIn">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-surface-850 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-surface-250 dark:border-surface-750 flex flex-col max-h-[80vh]"
            >
              <div className="flex justify-between items-center pb-3 border-b border-surface-200/50 dark:border-surface-700/50">
                <h3 className="text-sm font-extrabold text-surface-850 dark:text-surface-100 flex items-center gap-2">
                  <Edit3 size={15} className="text-violet-500" />
                  Manage Labels
                </h3>
                <button
                  onClick={() => setIsManageLabelsOpen(false)}
                  className="p-1 text-surface-450 hover:text-surface-800 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Added labels view list */}
              <div className="flex-1 overflow-y-auto py-4 space-y-2.5 max-h-60 scrollbar-hide">
                <p className="text-[10px] font-black uppercase text-surface-400 tracking-wider">Active Custom Labels</p>
                {labelDefs.length === 0 ? (
                  <p className="text-[11px] text-surface-500 italic py-2">No custom labels created yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {labelDefs.map((lbl) => {
                      const colorClass = LABEL_COLOR_CLASSES[lbl.color] || LABEL_COLOR_CLASSES.slate;
                      return (
                        <div key={lbl.name} className="flex items-center justify-between bg-surface-50 dark:bg-surface-800/60 border border-surface-200/40 dark:border-surface-750/30 px-3 py-2 rounded-xl">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={cn("w-2 h-2 rounded-full", colorClass.dot)} />
                            <span className="text-xs font-semibold text-surface-800 dark:text-surface-100 truncate">{lbl.name}</span>
                          </div>
                          
                          <button
                            type="button"
                      onClick={() => triggerDeleteCustomLabel(lbl.name)}
                            className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 transition-colors cursor-pointer"
                            title={`Delete "${lbl.name}"`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Creator form for creating a new custom label */}
              <div className="pt-4 border-t border-surface-200/50 dark:border-surface-700/50 space-y-3">
                <p className="text-[10px] font-black uppercase text-surface-400 tracking-wider">Create Custom Label</p>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Label name..."
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value.substring(0, 24))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleAddCustomLabel(newLabelName, newLabelColor);
                          setNewLabelName('');
                        }
                      }}
                      className="flex-1 bg-surface-50 dark:bg-surface-800/40 border border-surface-250 dark:border-surface-700 rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-violet-500 focus:outline-none focus:border-violet-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        handleAddCustomLabel(newLabelName, newLabelColor);
                        setNewLabelName('');
                      }}
                      className="px-3 py-1.5 bg-violet-600 hover:bg-violet-750 text-white font-extrabold text-xs rounded-xl cursor-pointer shadow-sm transition-colors"
                    >
                      Add
                    </button>
                  </div>
                  
                  {/* Tag color selector */}
                  <div className="flex items-center gap-1.5 justify-start flex-wrap pt-0.5">
                    <span className="text-[10px] text-surface-450 mr-1 font-bold">Dot Theme:</span>
                    {Object.keys(LABEL_COLOR_CLASSES).map((colorName) => {
                      const colorDef = LABEL_COLOR_CLASSES[colorName];
                      return (
                        <button
                          key={colorName}
                          type="button"
                          onClick={() => setNewLabelColor(colorName)}
                          className={cn(
                            "w-4 h-4 rounded-full transition-transform cursor-pointer",
                            colorDef.dot,
                            newLabelColor === colorName ? "ring-2 ring-violet-500 ring-offset-1 dark:ring-offset-surface-850 scale-110" : "hover:scale-105"
                          )}
                          title={colorName.charAt(0).toUpperCase() + colorName.slice(1)}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Center Modal for Quick Create Note (from Floating Action Buttons) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-surface-950/50 dark:bg-surface-950/85 flex items-center justify-center z-50 p-4 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'modal')}
              className={cn(
                "w-full max-w-lg rounded-2xl shadow-2xl border border-surface-200/50 dark:border-surface-750 p-6 flex flex-col justify-between relative transition-colors duration-300",
                NOTE_COLORS.find(c => c.value === color)?.bg
              )}
            >
              {/* Header Title Bar */}
              <div className="flex items-center justify-between border-b border-surface-200/30 dark:border-surface-700/30 pb-3 mb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg shrink-0">
                    <CheckSquare2 size={15} />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-surface-900 dark:text-surface-50 uppercase tracking-widest leading-none">New Quick Note</h3>
                    
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)} 
                  className="p-1.5 text-surface-400 hover:text-surface-700 hover:bg-surface-100/50 dark:hover:bg-surface-800/55 rounded-full cursor-pointer transition-colors"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto max-h-[60vh] pr-1 scrollbar-thin">
                {/* Image Cover Preview inside modal */}
                {imageUrl && (
                  <div className="w-full h-36 -mt-1 mb-2 relative overflow-hidden rounded-xl group/img">
                    <img src={imageUrl} alt="Preset Cover" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute top-2.5 right-2.5 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/85 transition-colors z-20 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}

                {/* Dropzone for drag-drop cover images inside quick modal */}
                {createModalType === 'image' && !imageUrl && (
                  <div 
                    onClick={() => modalFileInputRef.current?.click()}
                    className="border-2 border-dashed border-violet-500/20 dark:border-violet-400/20 hover:border-violet-500 hover:bg-violet-500/5 rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5"
                  >
                    <Upload className="text-violet-500 animate-pulse" size={20} />
                    <span className="text-[11px] font-extrabold text-surface-800 dark:text-surface-200">Drag & Drop Cover Image Here</span>
                    <span className="text-[9px] text-surface-450 dark:text-surface-400">Supports JPEG, PNG & WebP (Click to Browse)</span>
                  </div>
                )}

                {/* Title */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[9px] font-black uppercase tracking-widest text-[#7C4DFF] dark:text-[#a07cff] ml-1">Note Title</label>
                    <button
                      type="button"
                      onClick={() => setIsPinned(!isPinned)}
                      className={cn(
                        "p-1 rounded-full transition-all duration-200 cursor-pointer flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2",
                        isPinned 
                          ? "bg-[#7C4DFF]/15 text-[#7C4DFF]" 
                          : "text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 hover:bg-surface-100/50"
                      )}
                    >
                      <Pin size={10} className={cn(isPinned ? "fill-[#7C4DFF]" : "")} />
                      <span>{isPinned ? "Pinned" : "Pin"}</span>
                    </button>
                  </div>
                  <input 
                    type="text" 
                    placeholder="Enter professional note title..." 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-white/40 dark:bg-surface-900/40 border border-surface-300 dark:border-surface-600 focus:border-[#7C4DFF] dark:focus:border-[#a07cff] focus:ring-1 focus:ring-[#7C4DFF]/10 px-4 py-2.5 rounded-xl font-bold text-xs text-surface-900 dark:text-surface-100 transition-all placeholder:text-surface-400 focus:outline-none select-text"
                  />
                </div>

                {/* Content text vs check lists inside quick modal */}
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black uppercase tracking-widest text-surface-450 dark:text-surface-400 ml-1">
                    {noteType === 'checklist' ? "Agenda Items Checklist" : "Note Content"}
                  </label>
                  
                  {noteType === 'checklist' ? (
                    <div className="space-y-3 animate-fadeIn">
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-none">
                        {todos.map((todo) => (
                          <div key={todo.id} className="flex items-center justify-between gap-2 bg-white/40 dark:bg-surface-900/40 border border-surface-200/30 px-3 py-1.5 rounded-xl">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input 
                                type="checkbox" 
                                checked={todo.completed} 
                                onChange={() => handleToggleCreatorTodo(todo.id)}
                                className="h-3.5 w-3.5 text-violet-600 rounded border-surface-300 focus:ring-violet-500 cursor-pointer"
                              />
                              <span className={cn("text-xs font-semibold truncate", todo.completed ? "line-through text-surface-400 opacity-65" : "text-surface-800 dark:text-surface-100")}>
                                {todo.text}
                              </span>
                            </div>
                            <button onClick={() => handleRemoveTodoItem(todo.id)} className="text-surface-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 p-1 rounded-full cursor-pointer transition-colors shrink-0">
                              <X size={11} />
                            </button>
                          </div>
                        ))}
                        {todos.length === 0 && (
                          <p className="text-[10px] text-surface-400 italic text-center py-2">No checklist elements added yet.</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="text" 
                          placeholder="Add new action or task details..." 
                          value={todoInput}
                          onChange={(e) => setTodoInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTodoItem())}
                          className="w-full bg-white/40 dark:bg-surface-900/40 border border-surface-300 dark:border-surface-600 px-3.5 py-2 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#7C4DFF]"
                        />
                        <button 
                          onClick={handleAddTodoItem} 
                          type="button"
                          className="p-2 bg-violet-600 text-white rounded-xl hover:bg-violet-750 transition-colors shadow-sm select-none cursor-pointer"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Rich Formatting Toolbar */}
                      <div className="flex items-center gap-1 pb-1 border-b border-surface-250/20 dark:border-surface-700/20 select-none">
                        <button
                          type="button"
                          onClick={() => insertFormatting('bold', 'create')}
                          className="p-1 px-2 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-550 dark:text-surface-400 hover:text-surface-850 dark:hover:text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                          title="Format selection as Bold"
                        >
                          <Bold size={11} strokeWidth={2.5} />
                          <span>Bold</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting('italic', 'create')}
                          className="p-1 px-2 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-550 dark:text-surface-400 hover:text-surface-850 dark:hover:text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                          title="Format selection as Italic"
                        >
                          <Italic size={11} strokeWidth={2.5} />
                          <span>Italic</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting('bullet', 'create')}
                          className="p-1 px-2 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-550 dark:text-surface-400 hover:text-surface-850 dark:hover:text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                          title="Insert bullet item"
                        >
                          <List size={11} strokeWidth={2.5} />
                          <span>Bullet</span>
                        </button>
                      </div>
                      
                      <textarea 
                        ref={createTextAreaRef}
                        placeholder="Type details, markdown notes, ideas or business tasks..." 
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={5}
                        className="w-full bg-white/40 dark:bg-surface-900/40 border border-surface-300 dark:border-surface-600 focus:border-[#7C4DFF] dark:focus:border-[#a07cff] focus:ring-1 focus:ring-[#7C4DFF]/10 px-4 py-3 rounded-xl text-xs font-semibold text-surface-900 dark:text-white transition-all placeholder:text-surface-400 focus:outline-none resize-none select-text leading-relaxed"
                      />
                    </div>
                  )}
                </div>

                {/* Selected labels inside quick create modal */}
                {selectedLabels.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase tracking-widest text-surface-400 dark:text-surface-500 ml-1">Assigned Folders</span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {selectedLabels.map(l => (
                        <span key={l} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold bg-[#7C4DFF]/10 text-[#7C4DFF] border border-[#7C4DFF]/20">
                          <Hash size={7.5} />
                          {l}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Lower tools toolbar & Modal Action Buttons */}
              <div className="flex justify-between items-center mt-6 pt-3.5 border-t border-surface-200/30 dark:border-surface-700/30 shrink-0">
                <div className="flex items-center gap-1 relative">
                  
                  {/* Colors pick */}
                  <div className="relative">
                    <button 
                      type="button" 
                      onClick={() => { setShowColorPicker(showColorPicker === 'modal' ? null : 'modal'); setShowLabelPicker(null); setShowImagePicker(null); }}
                      className={cn(
                        "p-2 text-surface-550 hover:text-[#7C4DFF] hover:bg-[#7C4DFF]/5 rounded-lg transition-colors cursor-pointer",
                        showColorPicker === 'modal' ? "text-[#7C4DFF] bg-[#7C4DFF]/10" : ""
                      )}
                      title="Select card colour theme"
                    >
                      <Palette size={13} />
                    </button>
                    {showColorPicker === 'modal' && (
                      <div className="absolute bottom-full left-0 mb-2.5 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250/70 dark:border-surface-750 grid grid-cols-4 sm:grid-cols-6 gap-1.5 z-30 w-44 sm:w-56">
                        {NOTE_COLORS.map(c => (
                          <button key={c.value} type="button" onClick={() => selectColor(c.value, 'modal')} className={cn("h-6 w-6 rounded-full cursor-pointer border border-black/5 hover:scale-105 transition-transform", c.preview)} />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Labels pick */}
                  <div className="relative">
                    <button 
                      type="button" 
                      onClick={() => { setShowLabelPicker(showLabelPicker === 'modal' ? null : 'modal'); setShowColorPicker(null); setShowImagePicker(null); }}
                      className={cn(
                        "p-2 text-surface-550 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/10 rounded-lg cursor-pointer",
                        showLabelPicker === 'modal' ? "text-violet-650 bg-violet-50 dark:bg-violet-950/15" : ""
                      )}
                      title="Choose category labels"
                    >
                      <Hash size={13} />
                    </button>
                    {showLabelPicker === 'modal' && (
                      <div className="absolute bottom-full left-0 mb-2.5 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250/70 dark:border-surface-750 space-y-0.5 z-30 w-36">
                        {labelOptions.map(l => {
                          const isSel = selectedLabels.includes(l);
                          const lDef = labelDefs.find(d => d.name === l);
                          const colorClass = LABEL_COLOR_CLASSES[lDef?.color || 'slate'] || LABEL_COLOR_CLASSES.slate;
                          return (
                            <button
                              key={l}
                              type="button"
                              onClick={() => toggleLabelSelection(l, 'modal')}
                              className={cn(
                                "w-full text-left px-2 py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-between cursor-pointer", 
                                isSel ? "bg-[#7C4DFF]/10 text-[#7C4DFF] font-extrabold" : "hover:bg-surface-100 dark:hover:bg-surface-800"
                              )}
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", colorClass.dot)} />
                                <span className="truncate">{l}</span>
                              </span>
                              {isSel && <Check size={8} />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Images Picker */}
                  <div className="relative pr-1 flex items-center border-r border-surface-200/30 dark:border-surface-700/30 mr-1.5">
                    <button 
                      type="button" 
                      onClick={() => { setShowImagePicker(showImagePicker === 'modal' ? null : 'modal'); setShowColorPicker(null); setShowLabelPicker(null); }}
                      className={cn(
                        "p-2 text-surface-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/10 rounded-lg cursor-pointer",
                        showImagePicker === 'modal' ? "text-blue-600 bg-blue-50 dark:bg-blue-950/15" : ""
                      )}
                      title="Set custom cover art"
                    >
                      <ImageIcon size={13} />
                    </button>
                    <input 
                      type="file" 
                      ref={modalFileInputRef} 
                      onChange={(e) => handleFileUpload(e, 'modal')}
                      accept="image/*"
                      className="hidden" 
                    />
                    {showImagePicker === 'modal' && (
                      <div className="absolute bottom-full left-0 mb-2.5 p-3 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250/70 dark:border-surface-750 w-64 z-30 space-y-3">
                        <p className="text-[10px] font-black uppercase text-surface-500 tracking-wider">Cover Image Setup</p>
                        <button
                          type="button"
                          onClick={() => modalFileInputRef.current?.click()}
                          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-surface-100 hover:bg-surface-150 dark:bg-surface-800 rounded-lg text-xs font-bold transition-all cursor-pointer"
                        >
                          <Upload size={11} /> Upload cover Photo
                        </button>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-surface-405 block">Design Presets</span>
                          <div className="grid grid-cols-3 gap-1">
                            {IMAGE_PRESETS.map(preset => (
                              <button key={preset.name} type="button" onClick={() => selectPresetImage(preset.url, 'modal')} className="h-10 w-full overflow-hidden rounded border border-surface-150 cursor-pointer">
                                <img src={preset.url} alt={preset.name} className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* URL Paste Toggle inside create modal */}
                        <div className="space-y-2 border-t border-surface-100 dark:border-surface-700 pt-2">
                          {!showUrlField ? (
                            <button
                              type="button"
                              onClick={() => setShowUrlField(true)}
                              className="text-[9px] text-[#7C4DFF] hover:underline font-extrabold flex items-center gap-1 cursor-pointer"
                            >
                              <LinkIcon size={9} /> Link an online image
                            </button>
                          ) : (
                            <div className="flex gap-1.5">
                              <input 
                                type="url" 
                                placeholder="Paste cover link..."
                                value={customUrlInput}
                                onChange={(e) => setCustomUrlInput(e.target.value)}
                                className="w-full h-8 px-2 bg-surface-50 text-[10px] rounded border border-surface-250 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddCustomUrl('modal')}
                                className="px-2 h-8 bg-violet-600 hover:bg-violet-700 text-white rounded text-[10px] font-black cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Checklist toggler */}
                  <button 
                    type="button" 
                    onClick={() => setNoteType(noteType === 'text' ? 'checklist' : 'text')} 
                    className={cn(
                      "p-2 rounded-lg cursor-pointer transition-all", 
                      noteType === 'checklist' 
                        ? 'bg-violet-600/10 text-violet-600 font-extrabold shadow-xs line-none' 
                        : 'text-surface-500 hover:bg-surface-100/50'
                    )}
                    title="Toggle checklists format"
                  >
                    <CheckSquare2 size={13} />
                  </button>
                </div>

                {/* Confirm CTAs */}
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)} 
                    className="px-3.5 py-2 text-xs text-surface-550 hover:text-surface-800 dark:text-surface-400 dark:hover:text-surface-100 border border-surface-200/60 dark:border-surface-750 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 font-bold rounded-xl transition-all cursor-pointer active:scale-95"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button"
                    onClick={handleModalSave} 
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs shadow-md shadow-blue-600/20 active:scale-[0.96] transition-all cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Action Button (FAB) Area sitting at bottom-right of viewport */}
      {!isCreateModalOpen && !editingNote && (
        <div ref={fabContainerRef} className="fixed bottom-24 md:bottom-6 right-6 z-[60]">
          <div className="relative flex flex-col items-end gap-3">
            
            {/* Master Trigger FAB Button */}
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleOpenFabCreate('text')}
              className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white flex items-center justify-center shadow-xl shadow-blue-600/30 cursor-pointer border border-white/10 relative z-50 focus:outline-none"
              title="Create new note"
            >
              <Plus size={28} strokeWidth={2.5} />
            </motion.button>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title={itemToDelete?.type === 'label' ? 'Delete Label' : 'Delete Note'}
        message={itemToDelete?.type === 'label' 
          ? `Are you sure you want to delete the label "${itemToDelete.id}"? This action cannot be undone.` 
          : 'Are you sure you want to delete this note? This action cannot be undone.'}
        onConfirm={() => {
          if (itemToDelete?.type === 'label') {
            handleDeleteCustomLabel(itemToDelete.id);
          } else if (itemToDelete?.type === 'note') {
            handleDeleteNote(itemToDelete.id);
          }
          setIsDeleteModalOpen(false);
          setItemToDelete(null);
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setItemToDelete(null);
        }}
      />
    </div>
  );
}

// Optimized Note Card to prevent massive parent component rerenders and support rich styles
interface NoteCardProps {
  note: KeepNoteData;
  viewMode: 'grid' | 'list';
  onEdit: (note: KeepNoteData) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onTogglePin: (note: KeepNoteData) => void;
  onToggleArchive: (note: KeepNoteData, e: React.MouseEvent) => void;
  onToggleTodo: (note: KeepNoteData, todoId: string, event?: React.MouseEvent) => void;
  showColorPicker: string | null;
  setShowColorPicker: (id: string | null) => void;
  showLabelPicker: string | null;
  setShowLabelPicker: (id: string | null) => void;
  showImagePicker: string | null;
  setShowImagePicker: (id: string | null) => void;
  showReminderPicker: string | null;
  setShowReminderPicker: (id: string | null) => void;
  selectColor: (colorName: string, mode: 'create' | 'edit' | 'modal') => void;
  toggleLabelSelection: (label: string, mode: 'create' | 'edit' | 'modal') => void;
  selectPresetImage: (url: string, mode: 'create' | 'edit' | 'modal') => void;
  labelOptions: string[];
  labelDefs: KeepNoteLabel[];
  customUrlInput: string;
  setCustomUrlInput: (val: string) => void;
  showUrlField: boolean;
  setShowUrlField: (show: boolean) => void;
  onAddCustomUrl: () => void;
}

function NoteCard({ 
  note, 
  viewMode,
  onEdit, 
  onDelete, 
  onTogglePin, 
  onToggleArchive,
  onToggleTodo,
  showColorPicker,
  setShowColorPicker,
  showLabelPicker,
  setShowLabelPicker,
  showImagePicker,
  setShowImagePicker,
  showReminderPicker,
  setShowReminderPicker,
  selectColor,
  toggleLabelSelection,
  selectPresetImage,
  labelOptions,
  labelDefs,
  customUrlInput,
  setCustomUrlInput,
  showUrlField,
  setShowUrlField,
  onAddCustomUrl
}: NoteCardProps) {
  const isList = viewMode === 'list';
  const cardColorClass = NOTE_COLORS.find(c => c.value === note.color)?.bg || NOTE_COLORS[0].bg;
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <motion.div
      layout
      whileHover={{ y: isList ? 0 : -2, scale: isList ? 1.002 : 1 }}
      onClick={() => onEdit(note)}
      className={cn(
        "rounded-xl border border-surface-200 dark:border-surface-800 flex group transition-all duration-205 cursor-pointer relative",
        isList 
          ? "flex-col sm:flex-row items-stretch justify-between w-full min-h-[50px] sm:min-h-[58px] p-0 shadow-xs hover:shadow-md" 
          : "flex-col justify-between h-fit min-h-[135px] p-0 shadow-xs hover:shadow-lg",
        cardColorClass
      )}
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 dark:bg-black/5 rounded-full blur-xl pointer-events-none" />

      {/* Media Cover Layer */}
      {note.imageUrl && (
        <div className={cn(
          "overflow-hidden relative group/img shrink-0",
          isList 
            ? "w-full sm:w-16 h-16 sm:h-auto sm:min-h-[58px] sm:rounded-l-xl rounded-t-xl sm:rounded-tr-none" 
            : "w-full h-28 rounded-t-xl"
        )}>
          <img src={note.imageUrl} alt="Note Header" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-black/5 duration-205 group-hover/img:bg-black/20" />
        </div>
      )}

      {/* Main Details Wrapper */}
      <div className={cn(
        "flex-1 flex flex-col justify-between relative z-10 w-full",
        isList ? "sm:flex-row sm:items-center sm:gap-4 p-2 sm:py-1.5 sm:px-3 sm:pr-3.5" : "p-3.5 pt-3"
      )}>
        {/* Texts Panel */}
        <div className={cn("space-y-1 flex-1 min-w-0 w-full", isList ? "sm:space-y-0.5" : "space-y-1.5")}>
          <div className="flex justify-between items-start gap-2">
            {note.title ? (
              <h4 className="font-extrabold text-[12.5px] sm:text-[13px] tracking-tight text-surface-900 dark:text-surface-100 leading-tight truncate">
                {note.title}
              </h4>
            ) : (
              <span className="text-[9.5px] italic text-surface-400">Untitled Document</span>
            )}

            {/* Pin action overlay shortcut */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin({ ...note, isPinned: !note.isPinned });
              }}
              className={cn(
                "p-1 rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200 hover:bg-surface-50/40 dark:hover:bg-surface-900/15 cursor-pointer text-surface-450",
                note.isPinned ? "opacity-100 text-[#7C4DFF]" : ""
              )}
              title="Toggle Pin"
            >
              <Pin size={11} className={cn(note.isPinned ? "fill-[#7C4DFF] text-[#7C4DFF]" : "")} />
            </button>
          </div>

          {/* Checklist content vs Text Body contents */}
          {note.todos && note.todos.length > 0 ? (
            <div className={cn(
              "space-y-0.5 max-h-32 overflow-y-auto scrollbar-none",
              isList ? "grid grid-cols-1 sm:grid-cols-2 gap-x-4 max-h-12" : ""
            )}>
              {note.todos.map((todo) => (
                <div 
                  key={todo.id} 
                  onClick={(e) => onToggleTodo(note, todo.id, e)}
                  className="flex items-center gap-1.5 group/todo cursor-pointer py-0.5"
                >
                  <input 
                    type="checkbox" 
                    checked={todo.completed}
                    onChange={() => {}} 
                    className="h-2.5 w-2.5 text-violet-600 rounded border-surface-300 pointer-events-none shrink-0 cursor-pointer"
                  />
                  <span className={cn(
                    "text-[10.5px] font-semibold leading-normal truncate max-w-[200px]",
                    todo.completed ? "line-through text-surface-400 opacity-60 font-normal" : "text-surface-800 dark:text-surface-100"
                  )}>
                    {todo.text}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className={cn(
              "text-[10.5px] font-semibold leading-relaxed text-surface-600 dark:text-surface-300 select-text",
              isList ? "line-clamp-1" : "line-clamp-4"
            )}>
              {renderFormattedContent(note.content)}
            </div>
          )}

          {/* Category Folders tags pill bar */}
          
          {note.reminder && (
            <div className={cn("flex flex-wrap gap-1", isList ? "pt-0.5" : "pt-1.5")}>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.25 rounded-full text-[8.5px] font-black border transition-all select-none bg-orange-500/10 text-orange-600 border-orange-500/20">
                <Bell size={8} />
                {new Date(note.reminder).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )}

          {note.labels && note.labels.length > 0 && (
            <div className={cn("flex flex-wrap gap-1", isList ? "pt-0.5" : "pt-1.5")}>
              {note.labels.map(lbl => {
                const tagDef = labelDefs.find(def => def.name === lbl);
                const colorConfig = tagDef ? LABEL_COLOR_CLASSES[tagDef.color] || LABEL_COLOR_CLASSES.slate : LABEL_COLOR_CLASSES.slate;
                return (
                  <span 
                    key={lbl} 
                    className={cn(
                      "inline-flex items-center gap-1 px-1.5 py-0.25 rounded-full text-[8.5px] font-black border transition-all select-none",
                      colorConfig.bg,
                      colorConfig.text,
                      colorConfig.border
                    )}
                  >
                    <span className={cn("w-1 h-1 rounded-full", colorConfig.dot)} />
                    <span>{lbl}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Toolbar of action drawer controls */}
        <div className={cn(
          "flex justify-between items-center transition-all duration-205 text-surface-500 relative z-10 shrink-0",
          isList 
            ? "border-t sm:border-t-0 sm:border-l border-surface-200/40 dark:border-surface-700/40 pt-1.5 sm:pt-0 sm:pl-3 sm:h-full flex-row sm:flex-row justify-between sm:justify-end items-center gap-2 sm:gap-2.5 mt-2 sm:mt-0 opacity-100 h-fit" 
            : "px-0 pb-0 pt-2 mt-3.5 border-t border-surface-200/50 dark:border-surface-700/50 opacity-0 group-hover:opacity-100 focus-within:opacity-100"
        )}>
          <div className="flex items-center gap-1.5">
            {/* Pick colour trigger */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowColorPicker(showColorPicker === note.id ? null : note.id);
                setShowLabelPicker(null);
                setShowImagePicker(null);
              }}
              className="p-1 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-50/40 dark:hover:bg-surface-900/15 rounded transition-colors cursor-pointer"
              title="Note colors"
            >
              <Palette size={11} />
            </button>

            {/* Pick folders category trigger */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowLabelPicker(showLabelPicker === note.id ? null : note.id);
                setShowColorPicker(null);
                setShowImagePicker(null);
              }}
              className="p-1 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-50/40 dark:hover:bg-surface-900/15 rounded transition-colors cursor-pointer"
              title="Labels"
            >
              <Hash size={11} />
            </button>

            {/* Cover photo setup trigger */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowImagePicker(showImagePicker === note.id ? null : note.id);
                setShowColorPicker(null);
                setShowLabelPicker(null);
              }}
              className="p-1 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-50/40 dark:hover:bg-surface-900/15 rounded transition-colors cursor-pointer"
              title="Cover Illustration"
            >
              <ImageIcon size={11} />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Archive / Unarchive note */}
            <button
              onClick={(e) => onToggleArchive(note, e)}
              className={cn(
                "p-1 rounded cursor-pointer transition-colors",
                note.archived 
                  ? "text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20" 
                  : "hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20"
              )}
              title={note.archived ? "Unarchive Note" : "Archive Note"}
            >
              <Archive size={11} />
            </button>

            {/* Safe Delete shortcut */}
            <button
              onClick={(e) => onDelete(note.id, e)}
              className="p-1 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded cursor-pointer transition-colors"
              title="Delete Record"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>
      </div>



      {/* Embedded dropdown popups targeting this Note ID */}
      {showColorPicker === note.id && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-10 left-4 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-xl border border-surface-250 dark:border-surface-750 grid grid-cols-4 gap-1 z-35"
        >
          {NOTE_COLORS.map(c => (
            <button 
              key={c.value} 
              onClick={async () => {
                selectColor(c.value, 'edit');
                onTogglePin({ ...note, color: c.value });
                setShowColorPicker(null);
              }}
              className={cn("h-5 w-5 rounded-full cursor-pointer", c.preview)}
            />
          ))}
        </div>
      )}

      {showLabelPicker === note.id && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-10 left-4 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-xl border border-surface-250 dark:border-surface-750 space-y-1 z-35 w-32"
        >
          {labelOptions.map(l => {
            const isSel = note.labels && note.labels.includes(l);
            const lDef = labelDefs.find(d => d.name === l);
            const colorClass = LABEL_COLOR_CLASSES[lDef?.color || 'slate'] || LABEL_COLOR_CLASSES.slate;
            return (
              <button
                key={l}
                onClick={async () => {
                  const updatedLabels = isSel ? note.labels.filter(lb => lb !== l) : [...(note.labels || []), l];
                  onTogglePin({ ...note, labels: updatedLabels });
                  setShowLabelPicker(null);
                }}
                className={cn(
                  "w-full text-left px-1.5 py-1 rounded-md text-[10px] font-bold flex items-center justify-between cursor-pointer",
                  isSel ? "bg-violet-500/10 text-violet-600 font-extrabold" : "hover:bg-surface-100 dark:hover:bg-surface-700"
                )}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", colorClass.dot)} />
                  <span className="truncate">{l}</span>
                </span>
                {isSel && <Check size={8} />}
              </button>
            );
          })}
        </div>
      )}

      {showImagePicker === note.id && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-10 left-4 p-3 bg-white dark:bg-surface-200 rounded-xl shadow-xl border border-surface-200 dark:border-surface-800 space-y-3 z-35 w-52 text-left animate-fadeIn"
        >
          <div className="space-y-1">
            <span className="text-[9px] font-black uppercase text-surface-500">Attach Cover Image</span>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-surface-100 hover:bg-surface-200 dark:bg-surface-200 dark:hover:bg-surface-300 rounded text-[10px] font-extrabold select-none transition-colors"
            >
              <Upload size={10} /> Local File
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = async (event) => {
                  const resultStr = event.target?.result as string;
                  if (resultStr) {
                    const compressed = await compressImage(resultStr);
                    onTogglePin({ ...note, imageUrl: compressed });
                  }
                };
                reader.readAsDataURL(file);
                setShowImagePicker(null);
              }}
              accept="image/*"
              className="hidden" 
            />
          </div>

          <div className="space-y-1">
            <span className="text-[8px] font-black text-surface-400 block">Cover Presets</span>
            <div className="grid grid-cols-3 gap-1">
              {IMAGE_PRESETS.map(preset => (
                <button
                  key={preset.name}
                  onClick={async () => {
                    onTogglePin({ ...note, imageUrl: preset.url });
                    setShowImagePicker(null);
                  }}
                  className="h-7 w-full overflow-hidden rounded border border-surface-200 focus:outline-none"
                >
                  <img src={preset.url} alt={preset.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Direct External URL Link Entry */}
          <div className="space-y-1.5 border-t border-surface-100 dark:border-surface-700 pt-1.5">
            {!showUrlField ? (
              <button
                type="button"
                onClick={() => setShowUrlField(true)}
                className="text-[8px] text-violet-600 hover:underline font-extrabold flex items-center gap-0.5"
              >
                <LinkIcon size={8} /> Paste direct URL
              </button>
            ) : (
              <div className="flex gap-1">
                <input 
                  type="url" 
                  placeholder="Paste cover URL..."
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  className="w-full h-6 px-1.5 bg-surface-50 text-[8px] rounded border border-surface-250 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!customUrlInput.trim()) return;
                    onTogglePin({ ...note, imageUrl: customUrlInput.trim() });
                    setCustomUrlInput('');
                    setShowUrlField(false);
                    setShowImagePicker(null);
                  }}
                  className="px-1.5 h-6 bg-violet-600 hover:bg-violet-700 text-white rounded text-[8px] font-black"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
