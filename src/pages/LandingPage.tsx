import { useNavigate } from "react-router";
import { MessageCircle, Users, Zap, Shield, ArrowRight } from "lucide-react";
import FluidBackground from "@/sections/FluidBackground";

const FEATURES = [
  {
    icon: <Zap className="w-5 h-5" />,
    title: "Instant Matching",
    desc: "Connect with strangers in under 2 seconds",
  },
  {
    icon: <Users className="w-5 h-5" />,
    title: "1000+ Online",
    desc: "Real people around the world right now",
  },
  {
    icon: <Shield className="w-5 h-5" />,
    title: "Anonymous",
    desc: "No accounts, no tracking, no history",
  },
  {
    icon: <MessageCircle className="w-5 h-5" />,
    title: "Text & Video",
    desc: "Chat however you feel comfortable",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen" style={{ background: "#050505" }}>
      <FluidBackground />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 100 100" className="w-8 h-8">
            <path
              d="M50 10 L90 90 L10 90 Z"
              className="glyph-path"
              fill="none"
              stroke="#E5E5E5"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-heading text-lg font-bold tracking-tight" style={{ color: "#E5E5E5" }}>
            VOIDCHAT
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: "#22c55e" }}></span>
            <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: "#22c55e" }}></span>
          </span>
          <span className="font-ui text-xs uppercase tracking-widest" style={{ color: "#525252" }}>
            Live
          </span>
        </div>
      </header>

      {/* Hero */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
        {/* Main Title */}
        <div className="mb-6">
          <p className="font-ui text-xs uppercase tracking-[0.3em] mb-4" style={{ color: "#525252" }}>
            Anonymous Chat
          </p>
          <h1
            className="font-heading text-6xl md:text-8xl font-bold tracking-tight leading-none"
            style={{ color: "#E5E5E5" }}
          >
            Talk to
            <br />
            <span style={{ color: "#525252" }}>Strangers</span>
          </h1>
        </div>

        <p
          className="font-ui text-base md:text-lg max-w-md mb-10 leading-relaxed"
          style={{ color: "#525252" }}
        >
          Meet random people from around the world.
          <br />
          Skip anytime. No strings attached.
        </p>

        {/* Start Chat Button */}
        <button
          onClick={() => navigate("/chat")}
          className="group relative inline-flex items-center gap-3 px-10 py-5 rounded font-heading text-lg font-semibold uppercase tracking-widest transition-all duration-300 hover:scale-105 active:scale-95"
          style={{
            background: "#E5E5E5",
            color: "#050505",
          }}
        >
          <MessageCircle className="w-5 h-5" />
          Start Chat
          <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
        </button>

        {/* Online Counter */}
        <div className="mt-8 flex items-center gap-3 px-5 py-2.5 rounded border" style={{ borderColor: "#262626", background: "rgba(17,17,17,0.6)" }}>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: "#22c55e" }}></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: "#22c55e" }}></span>
          </span>
          <span className="font-ui text-xs uppercase tracking-widest" style={{ color: "#525252" }}>
            1,247 people online
          </span>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-16 max-w-3xl w-full">
          {FEATURES.map((f, i) => (
            <div
              key={i}
              className="flex flex-col items-center text-center p-5 rounded border"
              style={{
                borderColor: "#262626",
                background: "rgba(17,17,17,0.4)",
              }}
            >
              <div className="mb-3" style={{ color: "#525252" }}>{f.icon}</div>
              <h3 className="font-heading text-sm font-semibold mb-1" style={{ color: "#E5E5E5" }}>
                {f.title}
              </h3>
              <p className="font-ui text-xs" style={{ color: "#525252" }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <p className="font-ui text-xs mt-12" style={{ color: "#333333" }}>
          By clicking Start Chat, you agree to be respectful to others
        </p>
      </div>
    </div>
  );
}
