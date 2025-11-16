import React, { useEffect, useState } from "react";
import { Sun, Menu, Plus, Edit3, Trash2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

// Single-file Apple-Notes-like React app (Tailwind CSS required)
// Usage: drop into a Vite/CRA React project, ensure Tailwind + lucide-react + framer-motion + date-fns are installed.

const DEFAULT_CATEGORIES = ["All Notes", "Work", "Personal", "Ideas"];

function uid() {
  return Date.now() + Math.floor(Math.random() * 1000);
}

function loadInitialNotes() {
  try {
    const local = localStorage.getItem("notes");
    if (local) return JSON.parse(local);
    // If no local, try fetch /notes.json (public folder)
    // fallback: example note
    return [
      {
        id: uid(),
        title: "Meeting Notes",
        description: "Discuss project milestones and next sprint goals.",
        category: "Work",
        createdAt: new Date().toISOString(),
      },
    ];
  } catch (e) {
    return [];
  }
}

export default function App() {
  const [notes, setNotes] = useState(() => loadInitialNotes());
  const [category, setCategory] = useState("All Notes");
  const [query, setQuery] = useState("");
  const [isModalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // note being edited or null
  const [activeNote, setActiveNote] = useState(null); // note shown in right pane
  const [dark, setDark] = useState(false);

  useEffect(() => {
    localStorage.setItem("notes", JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    // try fetch public/notes.json if localStorage empty
    if (!localStorage.getItem("notes")) {
      fetch("/notes.json")
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data) && data.length) setNotes(data);
        })
        .catch(() => {});
    }
  }, []);

  const filtered = notes
    .filter((n) => category === "All Notes" || n.category === category)
    .filter((n) => {
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  function handleCreate(note) {
    // duplicate title handling within same category
    const dupCount = notes.filter(
      (n) => n.title === note.title && n.category === note.category
    ).length;
    const title = dupCount ? `${note.title} (${dupCount + 1})` : note.title;
    const newNote = { ...note, id: uid(), title, createdAt: new Date().toISOString() };
    setNotes((s) => [newNote, ...s]);
    setActiveNote(newNote);
  }

  function handleUpdate(updated) {
    setNotes((s) => s.map((n) => (n.id === updated.id ? updated : n)));
    setActiveNote(updated);
  }

  function handleDelete(id) {
    if (!confirm("Delete this note?")) return;
    setNotes((s) => s.filter((n) => n.id !== id));
    if (activeNote && activeNote.id === id) setActiveNote(null);
  }

  return (
    <div className={dark ? "min-h-screen bg-slate-900 text-white" : "min-h-screen bg-gray-100 text-slate-900"}>
      <div className="max-w-[1200px] mx-auto p-4 flex gap-4">
        {/* Sidebar */}
        <aside className="w-72 bg-white/60 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl p-4 shadow-lg flex-shrink-0">
          <div className="flex items-center gap-2 justify-between">
            <div className="flex items-center gap-3">
              <Menu size={20} />
              <h1 className="text-xl font-semibold">My Notes</h1>
            </div>
            <button
              onClick={() => setDark((d) => !d)}
              className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-slate-700"
              aria-label="toggle theme"
            >
              <Sun size={18} />
            </button>
          </div>

          <div className="mt-6">
            {DEFAULT_CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`w-full text-left px-3 py-2 mb-2 rounded-md flex items-center justify-between ${c === category ? 'bg-blue-500 text-white' : 'hover:bg-gray-100 dark:hover:bg-slate-700'}`}
              >
                <span className={category === c ? "font-semibold" : ""}>{c}</span>
                <span className="text-sm text-gray-500">{notes.filter(n => (c==='All Notes' ? true : n.category===c)).length}</span>
              </button>
            ))}
          </div>

          <div className="mt-6">
            <button
              onClick={() => { setModalOpen(true); setEditing(null); }}
              className="w-full flex items-center gap-2 justify-center bg-blue-600 text-white px-3 py-2 rounded-md shadow"
            >
              <Plus size={16} /> Create
            </button>
          </div>

          <div className="mt-6 text-sm text-gray-500">
            Tip: Click a note to open it. Use edit/delete inside the note.
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 bg-transparent rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 w-full">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes..."
                className="flex-1 p-2 rounded-md border focus:outline-none"
              />
            </div>
            <div className="ml-4 text-sm text-gray-500">{filtered.length} results</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filtered.map((n) => (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  layout
                >
                  <NoteCard note={n} onOpen={() => setActiveNote(n)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </main>

        {/* Right pane: note detail */}
        <aside className="w-96 bg-white/60 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl p-4 shadow-lg">
          {activeNote ? (
            <NotePane
              note={activeNote}
              onEdit={() => { setEditing(activeNote); setModalOpen(true); }}
              onDelete={() => handleDelete(activeNote.id)}
            />
          ) : (
            <div className="text-center text-gray-500">Open a note to view details</div>
          )}
        </aside>
      </div>

      {/* Modal for create/edit */}
      <AnimatePresence>
        {isModalOpen && (
          <NoteModal
            key="note-modal"
            initialData={editing}
            onClose={() => { setModalOpen(false); setEditing(null); }}
            onSave={(data) => {
              if (editing) handleUpdate(data);
              else handleCreate(data);
              setModalOpen(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function NoteCard({ note, onOpen }) {
  return (
    <div
      onClick={onOpen}
      className="p-4 bg-white rounded-xl shadow hover:shadow-lg cursor-pointer min-h-[120px] flex flex-col justify-between"
    >
      <div>
        <div className="text-sm text-gray-400">{note.category}</div>
        <h3 className="font-semibold text-lg mt-1 line-clamp-2">{note.title}</h3>
        <p className="mt-2 text-sm text-gray-600 line-clamp-3">{note.description}</p>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
        <div>{format(new Date(note.createdAt), "PP p")}</div>
        <div className="text-blue-500">Open</div>
      </div>
    </div>
  );
}

function NotePane({ note, onEdit, onDelete }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold">{note.title}</h2>
          <div className="text-sm text-gray-500">{note.category} • {format(new Date(note.createdAt), 'PP')}</div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onEdit} className="p-2 rounded-md hover:bg-gray-100"><Edit3 size={16} /></button>
          <button onClick={onDelete} className="p-2 rounded-md hover:bg-red-50 text-red-600"><Trash2 size={16} /></button>
        </div>
      </div>

      <div className="mt-4 flex-1 overflow-y-auto text-gray-700">{note.description}</div>
    </div>
  );
}

function NoteModal({ initialData = null, onClose, onSave }) {
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [category, setCategory] = useState(initialData?.category || "Work");

  useEffect(() => {
    setTitle(initialData?.title || "");
    setDescription(initialData?.description || "");
    setCategory(initialData?.category || "Work");
  }, [initialData]);

  function handleSubmit() {
    if (!title.trim() || !description.trim()) return alert("Please fill title and description");
    const payload = initialData
      ? { ...initialData, title, description, category }
      : { title, description, category };
    onSave(payload);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <motion.div initial={{ y: 8 }} animate={{ y: 0 }} exit={{ y: 8 }} className="w-full max-w-xl bg-white rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{initialData ? 'Edit Note' : 'Create Note'}</h3>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-gray-100"><X size={16} /></button>
        </div>

        <div className="mt-4 grid gap-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="p-2 border rounded-md" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={6} placeholder="Write your note..." className="p-2 border rounded-md" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="p-2 border rounded-md">
            <option>Work</option>
            <option>Personal</option>
            <option>Ideas</option>
          </select>

          <div className="flex justify-end gap-2 mt-2">
            <button onClick={onClose} className="px-4 py-2 rounded-md border">Cancel</button>
            <button onClick={handleSubmit} className="px-4 py-2 rounded-md bg-blue-600 text-white">{initialData ? 'Save' : 'Create'}</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
