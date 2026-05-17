import { Trophy, Settings, User } from "lucide-react";

export default function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <svg
          viewBox="0 0 100 100"
          className="glyph-svg w-8 h-8"
        >
          <path
            d="M50 10 L90 90 L10 90 Z"
            className="glyph-path"
            fill="none"
            stroke="#E5E5E5"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span
          className="font-heading text-lg font-bold tracking-tight"
          style={{ color: "#E5E5E5" }}
        >
          VOIDTYPE
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex items-center gap-6">
        <button className="group flex items-center gap-2 font-ui text-xs uppercase tracking-widest transition-colors duration-200 hover:text-[#E5E5E5]" style={{ color: "#525252" }}>
          <Trophy className="w-3.5 h-3.5" />
          <span>Leaderboard</span>
        </button>
        <button className="group flex items-center gap-2 font-ui text-xs uppercase tracking-widest transition-colors duration-200 hover:text-[#E5E5E5]" style={{ color: "#525252" }}>
          <Settings className="w-3.5 h-3.5" />
          <span>Settings</span>
        </button>
        <button className="group flex items-center gap-2 font-ui text-xs uppercase tracking-widest transition-colors duration-200 hover:text-[#E5E5E5]" style={{ color: "#525252" }}>
          <User className="w-3.5 h-3.5" />
          <span>Profile</span>
        </button>
      </nav>
    </header>
  );
}
