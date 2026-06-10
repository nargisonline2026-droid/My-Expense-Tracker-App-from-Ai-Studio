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
  MoreHorizontal
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../lib/firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { useApp } from '../contexts/AppContext';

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

export function KeepNote() {
  const { user, settings } = useApp();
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
  const [isUploading, setIsUploading] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);

  // Active edit/update and creation modals
  const [editingNote, setEditingNote] = useState<KeepNoteData | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createModalType, setCreateModalType] = useState<'text' | 'checklist' | 'image'>('text');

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

  const labelOptions = ['Work', 'Personal', 'Shopping', 'Daily Tasks', 'Finance', 'Ideas', 'Review'];

  // Handle outside clicks
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isExpanded) {
          handleSaveNote();
        }
      }
      if (fabContainerRef.current && !fabContainerRef.current.contains(event.target as Node)) {
        setIsFabOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExpanded, title, content, todos, color, isPinned, selectedLabels, noteType, imageUrl]);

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

  // Save/Create Note
  const handleSaveNote = async (specifiedParams?: Partial<KeepNoteData>) => {
    const finalTitle = specifiedParams?.title !== undefined ? specifiedParams.title : title;
    const finalContent = specifiedParams?.content !== undefined ? specifiedParams.content : content;
    const finalTodos = specifiedParams?.todos !== undefined ? specifiedParams.todos : todos;
    const finalColor = specifiedParams?.color !== undefined ? specifiedParams.color : color;
    const finalPinned = specifiedParams?.isPinned !== undefined ? specifiedParams.isPinned : isPinned;
    const finalLabels = specifiedParams?.labels !== undefined ? specifiedParams.labels : selectedLabels;
    const finalImageUrl = specifiedParams?.imageUrl !== undefined ? specifiedParams.imageUrl : imageUrl;

    const hasText = finalTitle.trim().length > 0 || finalContent.trim().length > 0;
    const hasTodos = finalTodos.length > 0;
    const hasImage = finalImageUrl.trim().length > 0;
    
    if (!hasText && !hasTodos && !hasImage) {
      resetNoteCreator();
      return;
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
      imageUrl: finalImageUrl || undefined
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
      resetNoteCreator();
      return;
    }

    const path = `users/${user.uid}/keep_notes`;
    try {
      await setDoc(doc(db, path, noteId), cleanUndefined(newNote));
      resetNoteCreator();
    } catch (e) {
      handleLocalFirestoreError(e, OperationType.CREATE, `${path}/${noteId}`);
    }
  };

  const resetNoteCreator = () => {
    setTitle('');
    setContent('');
    setColor('default');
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
      return;
    }

    const path = `users/${user.uid}/keep_notes`;
    try {
      await setDoc(doc(db, path, finalNote.id), cleanUndefined(finalNote), { merge: true });
    } catch (e) {
      handleLocalFirestoreError(e, OperationType.UPDATE, `${path}/${finalNote.id}`);
    }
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
    await handleSaveNote({
      title,
      content,
      todos,
      color,
      isPinned,
      labels: selectedLabels,
      imageUrl
    });
    setIsCreateModalOpen(false);
    resetNoteCreator();
  };

  // Filters and queries
  const filteredNotes = notes.filter(note => {
    const matchesLabel = selectedFilterLabel === 'All' || note.labels.includes(selectedFilterLabel);
    const matchesSearch = !searchQuery.trim() || 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.labels.some(l => l.toLowerCase().includes(searchQuery.toLowerCase())) ||
      note.todos.some(t => t.text.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesLabel && matchesSearch && !note.archived;
  });

  const pinnedNotes = filteredNotes.filter(n => n.isPinned);
  const otherNotes = filteredNotes.filter(n => !n.isPinned);

  return (
    <div className="space-y-6 pb-24 font-sans text-surface-900 dark:text-surface-100 max-w-6xl mx-auto px-4 relative">
      
      {/* Header and Search panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-surface-200 dark:border-surface-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1 px-2.5 text-[9px] font-black uppercase tracking-widest text-violet-650 dark:text-violet-400 bg-violet-600/10 rounded-full border border-violet-600/20 flex items-center gap-1">
              <Sparkles size={8} className="text-violet-600 fill-violet-600 dark:fill-violet-400" />
              Dynamic Task Notes Workspace
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-surface-900 dark:text-surface-100 tracking-tight leading-tight">
            Keep Note
          </h2>
          <p className="text-xs md:text-sm font-medium text-surface-500">
            Design plans, upload Cover Photos, pin agendas, and color-coordinate priorities instantly in real time.
          </p>
        </div>

        {/* Real-time search tools */}
        <div className="flex items-center gap-2 w-full md:w-auto relative">
          <div className="relative flex-1 md:w-64">
            <input 
              type="text" 
              placeholder="Search through titles, text or checklists..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-surface-250 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs text-surface-850 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all shadow-sm"
            />
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400" />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-900 dark:hover:text-surface-100"
              >
                <X size={14} />
              </button>
            )}
          </div>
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
                <textarea 
                  placeholder="Take a daily note..." 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={3}
                  className="w-full bg-transparent text-xs placeholder-surface-400 focus:outline-none focus:ring-0 resize-none select-text leading-relaxed"
                />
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
                                {l}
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
                            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-surface-100 hover:bg-surface-200 dark:bg-surface-700 dark:hover:bg-surface-650 rounded-lg text-xs font-bold text-surface-700 dark:text-surface-200 transition-colors"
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
      ) : (
        <div id="notes-masonry-container" className="space-y-8 animate-fadeIn">
          
          {/* Pinned notes list */}
          {pinnedNotes.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-[#7C4DFF] dark:text-[#a07cff] flex items-center gap-1.5">
                <Pin size={10} className="fill-[#7C4DFF]" />
                Pinned Records
              </h3>
              
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 w-full">
                {pinnedNotes.map((note) => (
                  <div key={note.id} className="break-inside-avoid mb-5">
                    <NoteCard 
                      key={note.id} 
                      note={note} 
                      onEdit={setEditingNote} 
                      onDelete={handleDeleteNote}
                      onTogglePin={updateExistingNote}
                      onToggleTodo={handleToggleCardTodo}
                      showColorPicker={showColorPicker}
                      setShowColorPicker={setShowColorPicker}
                      showLabelPicker={showLabelPicker}
                      setShowLabelPicker={setShowLabelPicker}
                      showImagePicker={showImagePicker}
                      setShowImagePicker={setShowImagePicker}
                      selectColor={selectColor}
                      toggleLabelSelection={toggleLabelSelection}
                      selectPresetImage={selectPresetImage}
                      labelOptions={labelOptions}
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
              
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 w-full">
                {otherNotes.map((note) => (
                  <div key={note.id} className="break-inside-avoid mb-5">
                    <NoteCard 
                      key={note.id} 
                      note={note} 
                      onEdit={setEditingNote} 
                      onDelete={handleDeleteNote}
                      onTogglePin={updateExistingNote}
                      onToggleTodo={handleToggleCardTodo}
                      showColorPicker={showColorPicker}
                      setShowColorPicker={setShowColorPicker}
                      showLabelPicker={showLabelPicker}
                      setShowLabelPicker={setShowLabelPicker}
                      showImagePicker={showImagePicker}
                      setShowImagePicker={setShowImagePicker}
                      selectColor={selectColor}
                      toggleLabelSelection={toggleLabelSelection}
                      selectPresetImage={selectPresetImage}
                      labelOptions={labelOptions}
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
                "w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-surface-205 dark:border-surface-700/50 p-6 flex flex-col justify-between relative",
                NOTE_COLORS.find(c => c.value === editingNote.color)?.bg
              )}
            >
              <div className="space-y-4">
                {/* Active Cover Header */}
                {editingNote.imageUrl && (
                  <div className="w-full h-40 -mx-6 -mt-6 mb-4 relative overflow-hidden group">
                    <img src={editingNote.imageUrl} alt="Note Header" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      onClick={() => setEditingNote({ ...editingNote, imageUrl: undefined })}
                      className="absolute top-3 right-3 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/85 transition-colors z-20"
                      title="Remove Header Cover"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Drag zone indicator when cover image doesn't exist */}
                {!editingNote.imageUrl && (
                  <div className="border border-dashed border-surface-300 dark:border-surface-600 rounded-xl p-4 text-center cursor-pointer hover:bg-surface-50/20 text-surface-450 dark:text-surface-400">
                    <span className="text-[10px] font-bold">Drag and drop any picture here to set cover header!</span>
                  </div>
                )}

                {/* Title and Pin */}
                <div className="flex justify-between items-center gap-3">
                  <input 
                    type="text" 
                    value={editingNote.title}
                    onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
                    className="w-full bg-transparent font-black text-base focus:outline-none focus:ring-0 select-text"
                    placeholder="Title"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button 
                      onClick={() => setEditingNote({ ...editingNote, isPinned: !editingNote.isPinned })}
                      className={cn(
                        "p-1.5 rounded-full transition-all duration-200",
                        editingNote.isPinned ? "bg-[#7C4DFF]/15 text-[#7C4DFF]" : "text-surface-400 hover:text-surface-700 hover:bg-surface-100/50"
                      )}
                      title="Toggle Pin"
                    >
                      <Pin size={16} className={cn(editingNote.isPinned ? "fill-[#7C4DFF]" : "")} />
                    </button>
                    <button 
                      onClick={() => setEditingNote(null)}
                      className="p-1.5 text-surface-400 hover:text-surface-800 hover:bg-surface-100/50 rounded-full"
                    >
                      <X size={16} />
                    </button>
                  </div>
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
                  <textarea 
                    value={editingNote.content}
                    onChange={(e) => setEditingNote({ ...editingNote, content: e.target.value })}
                    rows={6}
                    className="w-full bg-transparent text-xs focus:outline-none focus:ring-0 resize-none select-text leading-relaxed"
                    placeholder="Take a daily note..."
                  />
                )}

                {/* Display active label tags pills */}
                {editingNote.labels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {editingNote.labels.map(lbl => (
                      <span key={lbl} className="inline-flex items-center gap-1 bg-surface-900/10 dark:bg-white/10 px-2.5 py-1 rounded-full text-[10px] font-extrabold text-surface-800 dark:text-surface-300">
                        <Hash size={9} />
                        {lbl}
                      </span>
                    ))}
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
                              {l}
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
                      <div className="absolute bottom-full left-0 mb-2 p-3 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 dark:border-surface-750 w-64 z-30 space-y-3">
                        <p className="text-[10px] font-extrabold uppercase text-surface-500 tracking-wider">Choose Cover Cover</p>
                        <button
                          type="button"
                          onClick={() => modalFileInputRef.current?.click()}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-surface-100 hover:bg-surface-205 dark:bg-surface-700 dark:hover:bg-surface-650 rounded-lg text-xs font-bold transition-colors"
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
                      "p-1.5 rounded-lg text-surface-500 transition-colors",
                      (editingNote.todos && editingNote.todos.length > 0) ? "bg-violet-600/10 text-violet-600" : "hover:text-surface-900 hover:bg-surface-100/50"
                    )}
                    title="Toggle Layout List"
                  >
                    <CheckSquare2 size={14} />
                  </button>

                  {/* Immediate delete shortcut */}
                  <button 
                    type="button"
                    onClick={() => { handleDeleteNote(editingNote.id); setEditingNote(null); }}
                    className="p-1.5 text-surface-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/15 rounded-lg transition-colors"
                    title="Delete note"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <p className="text-[9px] font-extrabold text-surface-450 mr-2">
                    Synced {new Date(editingNote.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <button 
                    onClick={async () => {
                      await updateExistingNote(editingNote);
                      setEditingNote(null);
                    }}
                    className="px-4.5 py-2 bg-violet-600 hover:bg-violet-750 text-white font-black rounded-lg text-xs"
                  >
                    Close & Keep
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Center Modal for Quick Create Note (from Floating Action Buttons) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-surface-950/40 dark:bg-surface-950/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, 'modal')}
              className={cn(
                "w-full max-w-lg rounded-2xl shadow-2xl border border-surface-200 dark:border-surface-700 p-6 flex flex-col justify-between relative",
                NOTE_COLORS.find(c => c.value === color)?.bg
              )}
            >
              <div className="space-y-4">
                {/* Image Cover Preview inside modal */}
                {imageUrl && (
                  <div className="w-full h-40 -mx-6 -mt-6 mb-4 relative overflow-hidden group">
                    <img src={imageUrl} alt="Preset Cover" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute top-3 right-3 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/85 transition-colors z-20"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Dropzone for drag-drop cover images inside quick modal */}
                {createModalType === 'image' && !imageUrl && (
                  <div 
                    onClick={() => modalFileInputRef.current?.click()}
                    className="border-2 border-dashed border-violet-500/40 dark:border-violet-400/30 hover:border-violet-500 rounded-xl p-6 text-center cursor-pointer hover:bg-violet-50/10 transition-all flex flex-col items-center justify-center gap-2"
                  >
                    <Upload className="text-violet-500 animate-pulse" size={24} />
                    <span className="text-xs font-black text-surface-800 dark:text-surface-200">Drag & Drop Image Here, or Browse</span>
                    <span className="text-[10px] text-surface-450 dark:text-surface-400">Supports JPG, PNG up to 10MB</span>
                  </div>
                )}

                {/* Title */}
                <div className="flex justify-between items-center gap-3">
                  <input 
                    type="text" 
                    placeholder="New Note Title" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-transparent font-black text-base focus:outline-none focus:ring-0 select-text"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPinned(!isPinned)}
                      className={cn(
                        "p-1.5 rounded-full transition-all duration-200",
                        isPinned ? "bg-[#7C4DFF]/15 text-[#7C4DFF]" : "text-surface-400 hover:text-surface-700 hover:bg-surface-100/50"
                      )}
                    >
                      <Pin size={16} className={cn(isPinned ? "fill-[#7C4DFF]" : "")} />
                    </button>
                    <button onClick={() => setIsCreateModalOpen(false)} className="p-1.5 text-surface-400 hover:text-surface-700 rounded-full">
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {/* Content text vs check lists inside quick modal */}
                {noteType === 'checklist' ? (
                  <div className="space-y-3 animate-fadeIn">
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {todos.map((todo) => (
                        <div key={todo.id} className="flex items-center justify-between gap-2 bg-surface-50/40 dark:bg-surface-700/20 px-2.5 py-1 rounded-lg">
                          <div className="flex items-center gap-2">
                            <input 
                              type="checkbox" 
                              checked={todo.completed} 
                              onChange={() => handleToggleCreatorTodo(todo.id)}
                              className="h-3.5 w-3.5 text-violet-600 rounded border-surface-300 focus:ring-violet-500"
                            />
                            <span className={cn("text-xs font-semibold", todo.completed ? "line-through text-surface-400" : "")}>{todo.text}</span>
                          </div>
                          <button onClick={() => handleRemoveTodoItem(todo.id)} className="text-surface-400 hover:text-rose-500">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="text" 
                        placeholder="Add agenda check..." 
                        value={todoInput}
                        onChange={(e) => setTodoInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTodoItem())}
                        className="w-full bg-surface-50 dark:bg-surface-900 border border-surface-200 dark:border-surface-750 px-3 py-1.5 rounded-lg text-xs focus:outline-none"
                      />
                      <button onClick={handleAddTodoItem} className="p-1.5 bg-violet-600 text-white rounded-lg hover:bg-violet-750">
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <textarea 
                    placeholder="Take a daily task note..." 
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={5}
                    className="w-full bg-transparent text-xs focus:outline-none focus:ring-0 resize-none select-text leading-relaxed"
                  />
                )}

                {/* Selected labels inside quick create modal */}
                {selectedLabels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {selectedLabels.map(l => (
                      <span key={l} className="inline-flex items-center gap-1 bg-surface-900/10 dark:bg-white/10 px-2.5 py-1 rounded-full text-[10px] font-extrabold text-surface-850 dark:text-white">
                        <Hash size={8} />
                        {l}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Lower tools toolbar */}
              <div className="flex justify-between items-center mt-6 pt-3 border-t border-surface-200/50 dark:border-surface-700/50">
                <div className="flex items-center gap-1.5 relative">
                  
                  {/* Colors pick */}
                  <div className="relative">
                    <button 
                      type="button" 
                      onClick={() => { setShowColorPicker(showColorPicker === 'modal' ? null : 'modal'); setShowLabelPicker(null); setShowImagePicker(null); }}
                      className="p-1.5 text-surface-550 hover:text-surface-900 rounded-lg transition-colors"
                    >
                      <Palette size={14} />
                    </button>
                    {showColorPicker === 'modal' && (
                      <div className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 grid grid-cols-4 sm:grid-cols-6 gap-1.5 z-30 w-44 sm:w-56">
                        {NOTE_COLORS.map(c => (
                          <button key={c.value} type="button" onClick={() => selectColor(c.value, 'modal')} className={cn("h-6 w-6 rounded-full", c.preview)} />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Labels pick */}
                  <div className="relative">
                    <button 
                      type="button" 
                      onClick={() => { setShowLabelPicker(showLabelPicker === 'modal' ? null : 'modal'); setShowColorPicker(null); setShowImagePicker(null); }}
                      className="p-1.5 text-surface-550 hover:text-surface-900 rounded-lg"
                    >
                      <Hash size={14} />
                    </button>
                    {showLabelPicker === 'modal' && (
                      <div className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 space-y-0.5 z-30 w-36">
                        {labelOptions.map(l => {
                          const isSel = selectedLabels.includes(l);
                          return (
                            <button
                              key={l}
                              type="button"
                              onClick={() => toggleLabelSelection(l, 'modal')}
                              className={cn("w-full text-left px-2 py-1.5 rounded-md text-[11px] font-bold flex items-center justify-between", isSel ? "bg-violet-500/10 text-violet-600 font-extrabold" : "hover:bg-surface-105")}
                            >
                              {l}
                              {isSel && <Check size={10} />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Images Picker */}
                  <div className="relative border-r border-surface-200/50 pr-1.5 mr-0.5 animate-fadeIn">
                    <button 
                      type="button" 
                      onClick={() => { setShowImagePicker(showImagePicker === 'modal' ? null : 'modal'); setShowColorPicker(null); setShowLabelPicker(null); }}
                      className="p-1.5 text-surface-550 hover:text-surface-900 rounded-lg"
                    >
                      <ImageIcon size={14} />
                    </button>
                    <input 
                      type="file" 
                      ref={modalFileInputRef} 
                      onChange={(e) => handleFileUpload(e, 'modal')}
                      accept="image/*"
                      className="hidden" 
                    />
                    {showImagePicker === 'modal' && (
                      <div className="absolute bottom-full left-0 mb-2 p-3 bg-white dark:bg-surface-850 rounded-xl shadow-2xl border border-surface-250 w-64 z-30 space-y-3">
                        <p className="text-[10px] font-semibold uppercase text-surface-500 tracking-wider">Cover Image</p>
                        <button
                          type="button"
                          onClick={() => modalFileInputRef.current?.click()}
                          className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-surface-100 hover:bg-surface-205 dark:bg-surface-700 rounded-lg text-xs font-bold"
                        >
                          <Upload size={13} /> Upload cover Photo
                        </button>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-surface-405 block">Design Presets</span>
                          <div className="grid grid-cols-3 gap-1">
                            {IMAGE_PRESETS.map(preset => (
                              <button key={preset.name} type="button" onClick={() => selectPresetImage(preset.url, 'modal')} className="h-10 w-full overflow-hidden rounded border border-surface-150">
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
                              className="text-[9px] text-violet-600 hover:underline font-extrabold flex items-center gap-1"
                            >
                              <LinkIcon size={10} /> Link an online image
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
                                className="px-2 h-8 bg-violet-650 hover:bg-violet-700 text-white rounded text-[10px] font-black"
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
                    className={cn("p-1.5 rounded-lg", noteType === 'checklist' ? 'bg-violet-600/10 text-violet-600' : 'text-surface-500 hover:bg-surface-100/50')}
                  >
                    <CheckSquare2 size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => setIsCreateModalOpen(false)} className="px-3.5 py-1.5 text-xs text-surface-500 font-bold hover:bg-surface-100/40 rounded-lg">
                    Cancel
                  </button>
                  <button onClick={handleModalSave} className="px-5 py-2 bg-violet-650 hover:bg-violet-700 text-white font-black rounded-lg text-xs shadow-md shadow-violet-600/15">
                    Save Record
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Action Button (FAB) Area sitting at bottom-right of viewport */}
      <div ref={fabContainerRef} className="fixed bottom-6 right-6 z-40 hidden md:block">
        <div className="relative flex flex-col items-end gap-3">
          
          {/* Subsidiary Floating Action Items */}
          <AnimatePresence>
            {isFabOpen && (
              <div className="flex flex-col gap-2 mb-1 items-end">
                {/* Photo Keep Button */}
                <motion.button
                  initial={{ opacity: 0, y: 15, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 15, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  onClick={() => handleOpenFabCreate('image')}
                  className="flex items-center gap-2.5 px-4 py-2.5 bg-gradient-to-r from-emerald-555 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-650 rounded-full shadow-lg hover:shadow-xl text-xs font-black cursor-pointer group transition-all"
                >
                  <span className="opacity-0 group-hover:opacity-100 duration-200 select-none text-[11px] leading-none tracking-tight">Cover Image Note</span>
                  <div className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <ImageIcon size={14} />
                  </div>
                </motion.button>

                {/* Checklist Button */}
                <motion.button
                  initial={{ opacity: 0, y: 15, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 15, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.04 }}
                  onClick={() => handleOpenFabCreate('checklist')}
                  className="flex items-center gap-2.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white hover:from-amber-600 hover:to-amber-650 rounded-full shadow-lg hover:shadow-xl text-xs font-black cursor-pointer group transition-all"
                >
                  <span className="opacity-0 group-hover:opacity-100 duration-200 select-none text-[11px] leading-none tracking-tight">Checklist Agenda</span>
                  <div className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <CheckSquare size={14} />
                  </div>
                </motion.button>

                {/* Plain Text Note Button */}
                <motion.button
                  initial={{ opacity: 0, y: 15, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 15, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25, delay: 0.08 }}
                  onClick={() => handleOpenFabCreate('text')}
                  className="flex items-center gap-2.5 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-violet-700 text-white hover:from-violet-650 hover:to-violet-750 rounded-full shadow-lg hover:shadow-xl text-xs font-black cursor-pointer group transition-all"
                >
                  <span className="opacity-0 group-hover:opacity-100 duration-200 select-none text-[11px] leading-none tracking-tight">Standard Plain Note</span>
                  <div className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <FileText size={14} />
                  </div>
                </motion.button>
              </div>
            )}
          </AnimatePresence>

          {/* Master Trigger FAB Button */}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsFabOpen(!isFabOpen)}
            className="h-14 w-14 rounded-full bg-gradient-to-r from-violet-600 to-violet-750 hover:from-violet-650 hover:to-violet-800 text-white flex items-center justify-center shadow-xl shadow-violet-600/30 cursor-pointer border border-white/10 relative z-50 focus:outline-none"
            title="Create quick task note shortcuts"
          >
            <motion.div
              animate={{ rotate: isFabOpen ? 135 : 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            >
              <Plus size={28} strokeWidth={2.5} />
            </motion.div>
          </motion.button>
        </div>
      </div>

    </div>
  );
}

// Optimized Note Card to prevent massive parent component rerenders and support rich styles
interface NoteCardProps {
  note: KeepNoteData;
  onEdit: (note: KeepNoteData) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onTogglePin: (note: KeepNoteData) => void;
  onToggleTodo: (note: KeepNoteData, todoId: string, event?: React.MouseEvent) => void;
  showColorPicker: string | null;
  setShowColorPicker: (id: string | null) => void;
  showLabelPicker: string | null;
  setShowLabelPicker: (id: string | null) => void;
  showImagePicker: string | null;
  setShowImagePicker: (id: string | null) => void;
  selectColor: (colorName: string, mode: 'create' | 'edit' | 'modal') => void;
  toggleLabelSelection: (label: string, mode: 'create' | 'edit' | 'modal') => void;
  selectPresetImage: (url: string, mode: 'create' | 'edit' | 'modal') => void;
  labelOptions: string[];
  customUrlInput: string;
  setCustomUrlInput: (val: string) => void;
  showUrlField: boolean;
  setShowUrlField: (show: boolean) => void;
  onAddCustomUrl: () => void;
}

function NoteCard({ 
  note, 
  onEdit, 
  onDelete, 
  onTogglePin, 
  onToggleTodo,
  showColorPicker,
  setShowColorPicker,
  showLabelPicker,
  setShowLabelPicker,
  showImagePicker,
  setShowImagePicker,
  selectColor,
  toggleLabelSelection,
  selectPresetImage,
  labelOptions,
  customUrlInput,
  setCustomUrlInput,
  showUrlField,
  setShowUrlField,
  onAddCustomUrl
}: NoteCardProps) {
  const cardColorClass = NOTE_COLORS.find(c => c.value === note.color)?.bg || NOTE_COLORS[0].bg;
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <motion.div
      layout
      whileHover={{ y: -3 }}
      onClick={() => onEdit(note)}
      className={cn(
        "rounded-2xl shadow-sm hover:shadow-lg border border-surface-205 dark:border-surface-750 flex flex-col justify-between group transition-all cursor-pointer relative overflow-hidden h-fit min-h-[148px]",
        cardColorClass
      )}
    >
      <div className="absolute top-0 right-0 w-28 h-28 bg-white/5 dark:bg-black/5 rounded-full blur-xl pointer-events-none" />

      <div className="relative z-10 flex flex-col justify-between h-full">
        <div className="space-y-3">
          {/* Elegant Cover Header inside the Feed Note Card */}
          {note.imageUrl && (
            <div className="w-full h-32 -mt-4 -mx-4 mb-3 overflow-hidden rounded-t-2xl relative group/img shrink-0">
              <img src={note.imageUrl} alt="Note Header" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-black/5 duration-205 group-hover/img:bg-black/20" />
            </div>
          )}

          {/* Padding Adjustment if Cover exists */}
          <div className={cn("px-4 pt-4", note.imageUrl ? "pt-0" : "")}>
            <div className="flex justify-between items-start gap-2 mb-2">
              {note.title ? (
                <h4 className="font-extrabold text-[13.5px] tracking-tight text-surface-900 dark:text-surface-100 leading-tight">
                  {note.title}
                </h4>
              ) : (
                <span className="text-[10px] italic text-surface-400">Untitled Task Note</span>
              )}

              {/* Pin shortcut */}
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
                <Pin size={12} className={cn(note.isPinned ? "fill-[#7C4DFF] text-[#7C4DFF]" : "")} />
              </button>
            </div>

            {/* Note text / checklist contents */}
            {note.todos && note.todos.length > 0 ? (
              <div className="space-y-1 max-h-36 overflow-y-auto scrollbar-hide">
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
                      className="h-3 w-3 text-violet-600 rounded border-surface-300 pointer-events-none shrink-0"
                    />
                    <span className={cn(
                      "text-[11px] font-semibold leading-relaxed truncate max-w-[210px]",
                      todo.completed ? "line-through text-surface-400 opacity-60 font-normal" : "text-surface-800 dark:text-surface-150"
                    )}>
                      {todo.text}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] font-semibold leading-relaxed text-surface-650 dark:text-surface-200 line-clamp-5 whitespace-pre-wrap select-text">
                {note.content}
              </p>
            )}

            {/* Tags Pills group */}
            {note.labels && note.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-3">
                {note.labels.map(lbl => (
                  <span key={lbl} className="inline-flex items-center gap-0.5 bg-surface-900/10 dark:bg-white/10 px-2 py-0.5 rounded-full text-[9px] font-black text-surface-750 dark:text-surface-250 select-none">
                    <Hash size={7.5} />
                    {lbl}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Toolbar - Perfectly placed at card bottom on hover */}
        <div className="px-4 pb-3 pt-2 mt-4 border-t border-surface-200/50 dark:border-surface-700/50 flex justify-between items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all duration-200 text-surface-500 relative z-10 shrink-0">
          <div className="flex items-center gap-1.5">
            {/* Color trigger */}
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
              <Palette size={11.5} />
            </button>

            {/* Label Selector trigger */}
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
              <Hash size={11.5} />
            </button>

            {/* Image attachment uploader trigger */}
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
              <ImageIcon size={11.5} />
            </button>
          </div>

          {/* Hard Delete note button shortcut */}
          <button
            onClick={(e) => onDelete(note.id, e)}
            className="p-1 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded cursor-pointer transition-colors"
            title="Delete Record"
          >
            <Trash2 size={11.5} />
          </button>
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
                {l}
                {isSel && <Check size={8} />}
              </button>
            );
          })}
        </div>
      )}

      {showImagePicker === note.id && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-10 left-4 p-3 bg-white dark:bg-surface-850 rounded-xl shadow-xl border border-surface-250 dark:border-surface-750 space-y-3 z-35 w-52 text-left animate-fadeIn"
        >
          <div className="space-y-1">
            <span className="text-[9px] font-black uppercase text-surface-500">Attach Cover Image</span>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-surface-100 hover:bg-surface-200 dark:bg-surface-750 dark:hover:bg-surface-650 rounded text-[10px] font-extrabold select-none transition-colors"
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
                  className="px-1.5 h-6 bg-violet-650 hover:bg-violet-700 text-white rounded text-[8px] font-black"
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
