import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Zap, Target, Clock, Hash, AlertTriangle, TrendingUp, RotateCcw } from "lucide-react";
import type { TypingStats } from "@/hooks/useTypingEngine";

interface ResultsOverlayProps {
  stats: TypingStats | null;
  visible: boolean;
  onRestart: () => void;
}

export default function ResultsOverlay({
  stats,
  visible,
  onRestart,
}: ResultsOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement[]>([]);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!visible || !stats || hasAnimated.current) return;
    hasAnimated.current = true;

    const panels = panelsRef.current.filter(Boolean);
    if (panels.length === 0) return;

    // Set initial state
    gsap.set(panels, { x: "100%", opacity: 0 });

    // Create timeline
    const tl = gsap.timeline();

    tl.to(panels, {
      x: "0%",
      opacity: 1,
      duration: 1.2,
      ease: "expo.out",
      stagger: 0.15,
    });

    // Animate big numbers
    panels.forEach((panel) => {
      const bigNum = panel.querySelector(".big-number");
      if (bigNum && bigNum.getAttribute("data-value")) {
        const target = parseInt(bigNum.getAttribute("data-value") || "0", 10);
        tl.fromTo(
          bigNum,
          { innerText: 0, scale: 0.8 },
          {
            innerText: target,
            duration: 2.0,
            ease: "power2.out",
            scale: 1,
            snap: { innerText: 1 },
          },
          "<"
        );
      }
    });

    return () => {
      tl.kill();
    };
  }, [visible, stats]);

  useEffect(() => {
    if (!visible) {
      hasAnimated.current = false;
    }
  }, [visible]);

  // Keyboard restart
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (visible && (e.key === "Enter" || e.key === "Tab")) {
        e.preventDefault();
        onRestart();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [visible, onRestart]);

  if (!visible || !stats) return null;

  const panelData = [
    {
      icon: <Zap className="w-5 h-5" />,
      label: "WPM",
      value: stats.wpm,
      subtitle: "words per minute",
      accent: "#E5E5E5",
    },
    {
      icon: <TrendingUp className="w-5 h-5" />,
      label: "Raw",
      value: stats.raw,
      subtitle: "including errors",
      accent: "#A3A3A3",
    },
    {
      icon: <Target className="w-5 h-5" />,
      label: "Accuracy",
      value: stats.accuracy,
      suffix: "%",
      subtitle: `${stats.correctChars} correct / ${stats.incorrectChars} incorrect`,
      accent: "#A3A3A3",
    },
    {
      icon: <Clock className="w-5 h-5" />,
      label: "Time",
      value: stats.time,
      suffix: "s",
      subtitle: "test duration",
      accent: "#525252",
    },
    {
      icon: <Hash className="w-5 h-5" />,
      label: "Characters",
      value: stats.correctChars + stats.incorrectChars,
      subtitle: `${stats.extraChars} extra chars`,
      accent: "#525252",
    },
    {
      icon: <AlertTriangle className="w-5 h-5" />,
      label: "Errors",
      value: stats.incorrectChars + stats.extraChars,
      subtitle: `${stats.missedChars} missed chars`,
      accent: "#991B1B",
    },
    {
      icon: <TrendingUp className="w-5 h-5" />,
      label: "Consistency",
      value: stats.consistency,
      suffix: "%",
      subtitle: "typing rhythm stability",
      accent: "#525252",
    },
  ];

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 flex items-center justify-center"
      style={{ background: "rgba(5,5,5,0.85)" }}
    >
      <div className="w-full max-w-5xl px-8">
        {/* Title */}
        <div className="text-center mb-10">
          <h2
            className="font-heading text-3xl md:text-4xl font-bold mb-2"
            style={{ color: "#E5E5E5" }}
          >
            Results
          </h2>
          <p className="font-ui text-xs uppercase tracking-widest" style={{ color: "#525252" }}>
            Test Complete
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {panelData.map((panel, i) => (
            <div
              key={i}
              ref={(el) => {
                if (el) panelsRef.current[i] = el;
              }}
              className="stat-panel p-5 rounded border"
              style={{
                background: "rgba(17,17,17,0.6)",
                borderColor: "#262626",
                backdropFilter: "blur(10px)",
              }}
            >
              <div className="flex items-center gap-2 mb-3" style={{ color: "#525252" }}>
                {panel.icon}
                <span className="font-ui text-xs uppercase tracking-widest">
                  {panel.label}
                </span>
              </div>
              <div
                className="big-number font-heading text-4xl md:text-5xl font-bold tabular-nums"
                data-value={panel.value}
                style={{ color: panel.accent }}
              >
                0{panel.suffix || ""}
              </div>
              <div
                className="font-ui text-xs mt-2"
                style={{ color: "#525252" }}
              >
                {panel.subtitle}
              </div>
            </div>
          ))}
        </div>

        {/* Restart Button */}
        <div className="text-center mt-10">
          <button
            onClick={onRestart}
            className="inline-flex items-center gap-3 px-8 py-3 rounded border font-ui text-xs uppercase tracking-widest transition-all duration-200 hover:bg-[rgba(38,38,38,0.5)]"
            style={{
              color: "#E5E5E5",
              borderColor: "#525252",
              background: "rgba(17,17,17,0.6)",
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Restart Test
          </button>
          <p className="font-ui text-xs mt-4" style={{ color: "#525252" }}>
            Press Enter or Tab to restart
          </p>
        </div>
      </div>
    </div>
  );
}
