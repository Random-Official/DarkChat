import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  SkipForward,
  LogOut,
  Send,
  User,
  Radio,
  MessageCircle,
  ArrowLeft,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Video,
  VideoOff,
} from "lucide-react";
import FluidBackground from "@/sections/FluidBackground";
import { useRealChat } from "@/hooks/useRealChat";

export default function ChatPage() {
  const navigate = useNavigate();
  const {
    chatState,
    messages,
    strangerName,
    isStrangerTyping,
    onlineCount,
    startMatching,
    skipStranger,
    endChat,
    sendMessage,
    setTyping,
    isConnected,
  } = useRealChat();

  const [inputText, setInputText] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isMicOff, setIsMicOff] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStrangerTyping]);

  // Focus input on connect
  useEffect(() => {
    if (chatState === "connected") {
      inputRef.current?.focus();
    }
  }, [chatState]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    sendMessage(inputText);
    setInputText("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (e.target.value.length > 0) {
      setTyping();
    }
  };

  const getStatusColor = () => {
    switch (chatState) {
      case "connected":
        return "#22c55e";
      case "matching":
        return "#eab308";
      default:
        return "#991B1B";
    }
  };

  const getStatusText = () => {
    switch (chatState) {
      case "matching":
        return "Finding someone...";
      case "connected":
        return `Talking to ${strangerName}`;
      case "skipped":
        return "Skipped";
      case "disconnected":
        return `${strangerName} left`;
      default:
        return isConnected ? "Connected" : "Reconnecting...";
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col" style={{ background: "#050505" }}>
      <FluidBackground />

      {/* Connection Status Bar */}
      {!isConnected && (
        <div
          className="relative z-50 flex items-center justify-center py-2"
          style={{ background: "rgba(234,179,8,0.15)", borderBottom: "1px solid rgba(234,179,8,0.3)" }}
        >
          <span className="font-ui text-xs uppercase tracking-widest" style={{ color: "#eab308" }}>
            Reconnecting to server...
          </span>
        </div>
      )}

      {/* Top Bar */}
      <header
        className="relative z-30 flex items-center justify-between px-4 md:px-6 py-3 border-b"
        style={{ borderColor: "#262626", background: "rgba(5,5,5,0.85)", backdropFilter: "blur(12px)" }}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => { endChat(); navigate("/"); }}
            className="flex items-center gap-2 p-2 rounded transition-colors duration-200 hover:bg-[rgba(38,38,38,0.5)]"
            style={{ color: "#525252" }}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 100 100" className="w-5 h-5">
              <path
                d="M50 10 L90 90 L10 90 Z"
                fill="none"
                stroke="#E5E5E5"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-heading text-sm font-bold" style={{ color: "#E5E5E5" }}>
              VOIDCHAT
            </span>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span
              className="absolute inline-flex h-full w-full rounded-full animate-ping opacity-75"
              style={{ background: getStatusColor() }}
            />
            <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: getStatusColor() }} />
          </span>
          <span className="font-ui text-xs uppercase tracking-widest" style={{ color: "#525252" }}>
            {getStatusText()}
          </span>
        </div>

        {/* Online count */}
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5" style={{ color: "#525252" }} />
          <span className="font-ui text-xs" style={{ color: "#525252" }}>
            {onlineCount.toLocaleString()} online
          </span>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Video Area */}
        <div className="flex-1 flex flex-col p-3 gap-3">
          {/* Stranger Video */}
          <div
            className="flex-1 relative rounded-lg overflow-hidden border"
            style={{ borderColor: "#262626", background: "rgba(17,17,17,0.8)", minHeight: "200px" }}
          >
            {chatState === "matching" ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="relative mb-4">
                  <div
                    className="w-16 h-16 rounded-full border-2 border-t-transparent animate-spin"
                    style={{ borderColor: "#333333", borderTopColor: "transparent" }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Radio className="w-6 h-6" style={{ color: "#525252" }} />
                  </div>
                </div>
                <p className="font-heading text-lg font-semibold mb-1" style={{ color: "#E5E5E5" }}>
                  Finding someone...
                </p>
                <p className="font-ui text-xs" style={{ color: "#525252" }}>
                  Connecting you to a random stranger
                </p>
              </div>
            ) : (
              <>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div
                    className="w-20 h-20 rounded-full flex items-center justify-center mb-3"
                    style={{ background: "rgba(38,38,38,0.6)", border: "1px solid #333333" }}
                  >
                    <User className="w-10 h-10" style={{ color: "#525252" }} />
                  </div>
                  <p className="font-heading text-base font-medium" style={{ color: "#E5E5E5" }}>
                    {strangerName || "Stranger"}
                  </p>
                  {chatState === "connected" && (
                    <p className="font-ui text-xs mt-1" style={{ color: "#22c55e" }}>
                      Connected
                    </p>
                  )}
                  {chatState === "disconnected" && (
                    <p className="font-ui text-xs mt-1" style={{ color: "#991B1B" }}>
                      Disconnected
                    </p>
                  )}
                </div>

                {/* Stranger name tag */}
                {strangerName && (
                  <div className="absolute top-3 left-3 px-3 py-1.5 rounded flex items-center gap-2" style={{ background: "rgba(5,5,5,0.7)" }}>
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: getStatusColor() }} />
                    </span>
                    <span className="font-ui text-xs" style={{ color: "#E5E5E5" }}>
                      {strangerName}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* My Video */}
          <div
            className="h-28 md:h-32 relative rounded-lg overflow-hidden border"
            style={{ borderColor: "#262626", background: "rgba(17,17,17,0.8)" }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center mb-1"
                style={{ background: "rgba(38,38,38,0.6)", border: "1px solid #333333" }}
              >
                <User className="w-6 h-6" style={{ color: "#525252" }} />
              </div>
              <p className="font-ui text-xs" style={{ color: "#525252" }}>
                You
              </p>
            </div>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2">
              <button
                onClick={() => setIsMicOff(!isMicOff)}
                className="p-1.5 rounded-full transition-colors duration-200"
                style={{
                  background: isMicOff ? "rgba(153,27,27,0.6)" : "rgba(38,38,38,0.6)",
                  color: "#E5E5E5",
                }}
              >
                {isMicOff ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsVideoOff(!isVideoOff)}
                className="p-1.5 rounded-full transition-colors duration-200"
                style={{
                  background: isVideoOff ? "rgba(153,27,27,0.6)" : "rgba(38,38,38,0.6)",
                  color: "#E5E5E5",
                }}
              >
                {isVideoOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={skipStranger}
              disabled={chatState === "matching"}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded font-heading text-sm font-semibold uppercase tracking-widest transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: "#E5E5E5",
                color: "#050505",
              }}
            >
              <SkipForward className="w-4 h-4" />
              Skip
            </button>
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="flex items-center justify-center p-3.5 rounded border transition-all duration-200"
              style={{
                borderColor: "#262626",
                color: isMuted ? "#991B1B" : "#525252",
                background: "rgba(17,17,17,0.6)",
              }}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => { endChat(); navigate("/"); }}
              className="flex items-center justify-center p-3.5 rounded border transition-all duration-200 hover:bg-[rgba(153,27,27,0.15)]"
              style={{
                borderColor: "#262626",
                color: "#991B1B",
                background: "rgba(17,17,17,0.6)",
              }}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chat Panel */}
        <div
          className="flex flex-col border-t md:border-t-0 md:border-l"
          style={{ borderColor: "#262626", background: "rgba(5,5,5,0.7)" }}
        >
          {/* Chat Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "#262626" }}>
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4" style={{ color: "#525252" }} />
              <span className="font-ui text-xs uppercase tracking-widest" style={{ color: "#525252" }}>
                Chat
              </span>
            </div>
            <span className="font-ui text-xs tabular-nums" style={{ color: "#333333" }}>
              {messages.length} msg{messages.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-[200px] md:min-h-0 md:w-80 lg:w-96">
            {messages.length === 0 && chatState === "connected" && (
              <div className="flex flex-col items-center justify-center h-full py-12">
                <MessageCircle className="w-8 h-8 mb-3" style={{ color: "#333333" }} />
                <p className="font-ui text-xs text-center" style={{ color: "#333333" }}>
                  Say something to start the conversation
                </p>
              </div>
            )}

            {messages.length === 0 && chatState === "matching" && (
              <div className="flex flex-col items-center justify-center h-full py-12">
                <Radio className="w-8 h-8 mb-3 animate-pulse" style={{ color: "#333333" }} />
                <p className="font-ui text-xs text-center" style={{ color: "#333333" }}>
                  Waiting for a stranger to join...
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-lg ${
                    msg.sender === "me" ? "rounded-br-sm" : "rounded-bl-sm"
                  }`}
                  style={{
                    background: msg.sender === "me" ? "#E5E5E5" : "rgba(38,38,38,0.7)",
                    color: msg.sender === "me" ? "#050505" : "#E5E5E5",
                  }}
                >
                  <p className="font-ui text-sm leading-relaxed">{msg.text}</p>
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isStrangerTyping && (
              <div className="flex justify-start">
                <div
                  className="px-4 py-3 rounded-lg rounded-bl-sm"
                  style={{ background: "rgba(38,38,38,0.7)" }}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: "#525252", animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: "#525252", animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: "#525252", animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}

            {/* Disconnected notice */}
            {chatState === "disconnected" && (
              <div className="flex justify-center py-4">
                <div
                  className="px-4 py-2 rounded text-center"
                  style={{ background: "rgba(153,27,27,0.15)", border: "1px solid #333333" }}
                >
                  <p className="font-ui text-xs" style={{ color: "#991B1B" }}>
                    {strangerName} has left the chat
                  </p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="px-4 py-3 border-t" style={{ borderColor: "#262626" }}>
            {chatState === "disconnected" ? (
              <button
                onClick={startMatching}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded font-heading text-sm font-semibold uppercase tracking-widest transition-all duration-200 hover:scale-[1.02]"
                style={{ background: "#E5E5E5", color: "#050505" }}
              >
                <SkipForward className="w-4 h-4" />
                Find New Match
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder={chatState === "matching" ? "Finding someone..." : "Type a message..."}
                  disabled={chatState !== "connected"}
                  className="flex-1 px-4 py-3 rounded font-ui text-sm outline-none transition-colors duration-200 placeholder:uppercase placeholder:tracking-widest"
                  style={{
                    background: "rgba(17,17,17,0.8)",
                    color: "#E5E5E5",
                    border: "1px solid #262626",
                  }}
                />
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim() || chatState !== "connected"}
                  className="p-3 rounded transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
                  style={{
                    background: inputText.trim() ? "#E5E5E5" : "rgba(38,38,38,0.5)",
                    color: inputText.trim() ? "#050505" : "#525252",
                  }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
