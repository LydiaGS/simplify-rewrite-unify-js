import { useEffect, useRef, useState } from "react";

type Note = { id: string; text: string; x: number; y: number; color: string; z: number };
type Toast = { id: string; msg: string };

export default function App() {
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem("simple-notes-v1");
    return saved ? JSON.parse(saved) : [
      { id: "1", text: "Glisser pour déplacer\nDouble-cliquer pour éditer", x: 80, y: 120, color: "#FEF3C7", z: 1 },
      { id: "2", text: "Ctrl/Cmd + K pour nouveau post-it", x: 320, y: 160, color: "#DBEAFE", z: 2 }
    ];
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [query, setQuery] = useState("");
  const boardRef = useRef<HTMLDivElement>(null);
  const dragInfo = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const nextZ = useRef(3);

  useEffect(() => {
    localStorage.setItem("simple-notes-v1", JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        addNote();
      }
      if (e.key === "Escape") {
        setEditingId(null);
        setActiveId(null);
      }
      if (e.key === "Delete" && activeId) {
        setNotes(n => n.filter(note => note.id !== activeId));
        setActiveId(null);
        pushToast("Note supprimée");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId]);

  const pushToast = (msg: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 1800);
  };

  const addNote = () => {
    const id = Math.random().toString(36).slice(2);
    const colors = ["#FEF3C7", "#DBEAFE", "#FCE7F3", "#D1FAE5", "#FEE2E2"];
    const note: Note = {
      id,
      text: "",
      x: 120 + Math.random() * 200,
      y: 140 + Math.random() * 160,
      color: colors[Math.floor(Math.random() * colors.length)],
      z: nextZ.current++
    };
    setNotes(n => [...n, note]);
    setEditingId(id);
    setEditText("");
    setActiveId(id);
    pushToast("Nouveau post-it ajouté");
  };

  const startDrag = (e: React.MouseEvent, note: Note) => {
    if (editingId === note.id) return;
    const board = boardRef.current?.getBoundingClientRect();
    if (!board) return;
    const offsetX = e.clientX - board.left - note.x;
    const offsetY = e.clientY - board.top - note.y;
    dragInfo.current = { id: note.id, offsetX, offsetY };
    setActiveId(note.id);
    bringToFront(note.id);
    const move = (ev: MouseEvent) => {
      if (!dragInfo.current) return;
      const b = boardRef.current?.getBoundingClientRect();
      if (!b) return;
      const x = ev.clientX - b.left - dragInfo.current.offsetX;
      const y = ev.clientY - b.top - dragInfo.current.offsetY;
      setNotes(n => n.map(note => note.id === dragInfo.current!.id ? { ...note, x: Math.max(10, Math.min(x, b.width - 190)), y: Math.max(10, Math.min(y, b.height - 140)) } : note));
    };
    const up = () => {
      dragInfo.current = null;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  const bringToFront = (id: string) => {
    setNotes(n => n.map(note => note.id === id ? { ...note, z: nextZ.current++ } : note));
  };

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setEditText(note.text);
    bringToFront(note.id);
    setActiveId(note.id);
  };

  const saveEdit = () => {
    if (!editingId) return;
    setNotes(n => n.map(note => note.id === editingId ? { ...note, text: editText.trim() || "•" } : note));
    setEditingId(null);
    pushToast("Note enregistrée");
  };

  const visibleNotes = query
    ? notes.filter(n => n.text.toLowerCase().includes(query.toLowerCase()))
    : notes;

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#FAFAF8] font-sans antialiased text-zinc-900">
      <header className="relative z-30 flex items-center gap-3 border-b border-zinc-200/60 bg-white/70 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-[11px] font-mono tracking-widest text-white">POST</div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-[450] tracking-tight">notes simples</h1>
          <p className="truncate text-[11px] text-zinc-500">unifier • modifier • réécrire</p>
        </div>
        <div className="relative ml-auto w-full max-w-[240px]">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="chercher…"
            className="h-9 w-full rounded-full border border-zinc-200 bg-white/80 pl-9 pr-3 text-[13px] outline-none placeholder:text-zinc-400 focus:border-zinc-300 focus:ring-4 focus:ring-zinc-900/5"
          />
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[2] text-zinc-400" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        </div>
        <button onClick={addNote} className="ml-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-900 px-3.5 text-[13px] font-[450] text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98]">+ post-it<span className="hidden text-[10px] opacity-60 sm:inline">⌘K</span></button>
      </header>

      <main ref={boardRef} className="relative flex-1 touch-none select-none overflow-hidden" onClick={e => { if (e.target === boardRef.current) { setActiveId(null); setEditingId(null); } }}>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(24,24,27,0.04)_1px,transparent_0)] [background-size:22px_22px] opacity-[0.65]"></div>
        
        {visibleNotes.map(note => (
          <div
            key={note.id}
            onMouseDown={e => startDrag(e, note)}
            onDoubleClick={() => startEdit(note)}
            onClick={() => { setActiveId(note.id); bringToFront(note.id); }}
            className="absolute touch-manipulation"
            style={{ left: note.x, top: note.y, zIndex: note.z, transform: activeId === note.id ? "scale(1.02)" : "scale(1)", transition: "transform 120ms ease" }}
          >
            <div className="relative h-[140px] w-[180px] overflow-hidden rounded-[18px] border border-black/8 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-[2px]" style={{ backgroundColor: note.color + "F2" }}>
              <div className="absolute inset-x-0 top-0 h-[26px] border-b border-black/6 bg-gradient-to-b from-white/40 to-transparent"></div>
              <div className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-white/90 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]"></div>
              {editingId === note.id ? (
                <textarea
                  autoFocus
                  value={editText}
                  onChange={e => setEditText(e.target.value)}
                  onBlur={saveEdit}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveEdit(); } }}
                  className="absolute inset-0 h-full w-full resize-none bg-transparent p-[18px] pt-[34px] font-serif text-[14.5px] leading-[1.45] tracking-[-0.01em] text-zinc-800 outline-none placeholder:text-zinc-400"
                  placeholder="écrire…"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 select-text whitespace-pre-wrap p-[18px] pt-[34px] font-serif text-[14.5px] leading-[1.45] tracking-[-0.01em] text-zinc-800">{note.text || <span className="text-zinc-400 italic">double-cliquer pour éditer</span>}</div>
              )}
              {activeId === note.id && (
                <button onClick={e => { e.stopPropagation(); setNotes(n => n.filter(x => x.id !== note.id)); pushToast("Note supprimée"); }} className="absolute right-2 top-[4px] flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900/80 text-[10px] font-bold text-white opacity-90 hover:bg-zinc-900">×</button>
              )}
            </div>
          </div>
        ))}

        <div className="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-zinc-200 bg-white/85 px-3 py-1.5 text-[11px] text-zinc-600 shadow-lg backdrop-blur-xl">
          <span>glisser</span><span className="opacity-40">•</span><span>double-clic éditer</span><span className="opacity-40">•</span><span>⌘K nouveau</span>
        </div>
      </main>

      <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto flex h-9 items-center rounded-full border border-zinc-200 bg-white/95 px-4 text-[12.5px] font-[450] text-zinc-800 shadow-[0_6px_24px_rgba(0,0,0,0.12)] backdrop-blur-xl">{t.msg}</div>
        ))}
      </div>

      <style>{`:root{color-scheme:light}::-webkit-scrollbar{display:none}*{-webkit-tap-highlight-color:transparent}`}</style>
    </div>
  );
}