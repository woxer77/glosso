import { BookOpen, Search } from "lucide-react";

export function WordsPlaceholder() {
  return (
    <aside
      id="words-panel"
      className="w-full h-full flex flex-col bg-surface border-l border-border overflow-hidden select-none md:select-auto"
      aria-label="Words Dictionary"
    >
      <div className="p-3.5 border-b border-border shrink-0 bg-surface">
        <div className="w-full max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-brand" />
            <h2 className="font-heading font-bold text-sm text-text">Words</h2>
          </div>
          <button
            type="button"
            id="add-word-btn"
            className="px-3 py-1.5 rounded-lg border border-border hover:border-brand/50 bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>

      <div className="p-3 border-b border-border bg-surface shrink-0">
        <div className="w-full max-w-3xl mx-auto flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-surface-subtle border border-border text-xs font-medium w-full">
            <span className="py-1.5 px-1 rounded-md text-center font-medium bg-status-weak/15 text-status-weak flex items-center justify-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-weak" />
              <span>Weak</span>
            </span>
            <span className="py-1.5 px-1 rounded-md text-center text-text-muted flex items-center justify-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-medium" />
              <span>Medium</span>
            </span>
            <span className="py-1.5 px-1 rounded-md text-center text-text-muted flex items-center justify-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-strong" />
              <span>Strong</span>
            </span>
          </div>
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-dim pointer-events-none" />
            <input
              type="text"
              placeholder="Search words..."
              disabled
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-bg text-text text-xs placeholder:text-text-dim focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-text-dim bg-bg">
        <BookOpen className="w-8 h-8 mb-2 opacity-40" />
        <p className="text-xs font-medium">Words vocabulary panel ready</p>
      </div>
    </aside>
  );
}
