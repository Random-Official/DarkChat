import { Keyboard, Heart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between px-8 py-4">
      <div className="flex items-center gap-2" style={{ color: "#525252" }}>
        <Keyboard className="w-3.5 h-3.5" />
        <span className="font-ui text-xs uppercase tracking-widest">
          Start typing to begin
        </span>
      </div>
      <div className="flex items-center gap-2" style={{ color: "#525252" }}>
        <span className="font-ui text-xs uppercase tracking-widest">
          Built with
        </span>
        <Heart className="w-3 h-3" />
        <span className="font-ui text-xs uppercase tracking-widest">
          for typists
        </span>
      </div>
    </footer>
  );
}
