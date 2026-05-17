import { useState, useRef, useCallback, useEffect } from "react";

export type ChatState = "idle" | "matching" | "connected" | "skipped" | "disconnected";

export interface Message {
  id: string;
  text: string;
  sender: "me" | "stranger";
  timestamp: number;
}

const BOT_NAMES = ["Alex", "Jordan", "Sam", "Casey", "Taylor", "Morgan", "Riley", "Quinn", "Avery", "Blake"];

const BOT_MESSAGES: Record<string, string[]> = {
  intro: [
    "Hey! How's it going?",
    "Yo, what's up?",
    "Hi there! What are you up to?",
    "Hello! Nice to meet you",
    "Hey hey! What's new?",
    "Hiiii! How's your day?",
    "Sup! Where you from?",
    "Hey! Random question - what's your favorite movie?",
  ],
  reply: [
    "That's cool! Tell me more",
    "Haha same here honestly",
    "Really? That's interesting",
    "Nice! I feel that",
    "Yeah I get what you mean",
    "No way! For real?",
    "Haha you're funny",
    "That's wild! Never thought about it that way",
    "Mood honestly",
    "I can relate to that so hard",
  ],
  question: [
    "What do you do for fun?",
    "What music are you into?",
    "Do you have any pets?",
    "What's your favorite food?",
    "Where are you from?",
    "What are you watching these days?",
    "Do you play any games?",
    "What's something you're passionate about?",
  ],
  reaction: [
    "Oh wow!",
    "That's awesome",
    "Haha nice",
    "Same energy",
    "I feel that",
    "Big facts",
    "lol fr",
    "Sounds fun!",
    "Bet",
    "That's fire",
  ],
  goodbye: [
    "Hey I gotta go, was nice talking to you!",
    "Alright I should head out, take care!",
    "Gotta bounce! Catch you later maybe",
    "It was fun chatting! See ya",
    "Peace out! This was cool",
  ],
};

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function useChatBot() {
  const [chatState, setChatState] = useState<ChatState>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [strangerName, setStrangerName] = useState("");
  const [isStrangerTyping, setIsStrangerTyping] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1247);
  const [matchCount, setMatchCount] = useState(0);

  const botTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const messageCountRef = useRef(0);
  const stateRef = useRef<ChatState>("idle");

  useEffect(() => {
    stateRef.current = chatState;
  }, [chatState]);

  const clearAllTimers = useCallback(() => {
    botTimers.current.forEach(clearTimeout);
    botTimers.current = [];
  }, []);

  const addMessage = useCallback((text: string, sender: "me" | "stranger") => {
    const msg: Message = {
      id: makeId(),
      text,
      sender,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, msg]);
  }, []);

  const scheduleBotMessage = useCallback(
    (delay: number, text: string) => {
      const timer = setTimeout(() => {
        if (stateRef.current !== "connected") return;
        setIsStrangerTyping(true);
        const typingTime = Math.min(2000, text.length * 80 + 300);
        const typingTimer = setTimeout(() => {
          if (stateRef.current !== "connected") return;
          setIsStrangerTyping(false);
          addMessage(text, "stranger");
          messageCountRef.current++;
        }, typingTime);
        botTimers.current.push(typingTimer);
      }, delay);
      botTimers.current.push(timer);
    },
    [addMessage]
  );

  const startMatching = useCallback(() => {
    clearAllTimers();
    setMessages([]);
    setChatState("matching");
    messageCountRef.current = 0;
    setMatchCount((c) => c + 1);

    // Simulate matching delay
    const matchDelay = 1500 + Math.random() * 2000;
    const timer = setTimeout(() => {
      const name = pickRandom(BOT_NAMES);
      setStrangerName(name);
      setChatState("connected");

      // Send intro message after a short delay
      const introMsg = pickRandom(BOT_MESSAGES.intro);
      scheduleBotMessage(800 + Math.random() * 1200, introMsg);
    }, matchDelay);
    botTimers.current.push(timer);
  }, [clearAllTimers, scheduleBotMessage]);

  const skipStranger = useCallback(() => {
    clearAllTimers();
    setIsStrangerTyping(false);
    setChatState("skipped");

    // Brief pause then rematch
    const timer = setTimeout(() => {
      startMatching();
    }, 800);
    botTimers.current.push(timer);
  }, [clearAllTimers, startMatching]);

  const endChat = useCallback(() => {
    clearAllTimers();
    setIsStrangerTyping(false);
    setChatState("idle");
    setMessages([]);
  }, [clearAllTimers]);

  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      addMessage(text.trim(), "me");
      messageCountRef.current++;

      // Bot responds based on message count
      const count = messageCountRef.current;
      const delay = 1000 + Math.random() * 2000;

      if (count >= 8 && Math.random() > 0.5) {
        // Goodbye
        scheduleBotMessage(delay + 500, pickRandom(BOT_MESSAGES.goodbye));
        const dcTimer = setTimeout(() => {
          setChatState("disconnected");
        }, delay + 3000);
        botTimers.current.push(dcTimer);
      } else if (count % 3 === 0) {
        // Ask a question
        scheduleBotMessage(delay, pickRandom(BOT_MESSAGES.question));
      } else if (count % 2 === 0) {
        // Reaction
        scheduleBotMessage(delay, pickRandom(BOT_MESSAGES.reaction));
      } else {
        // Generic reply
        scheduleBotMessage(delay, pickRandom(BOT_MESSAGES.reply));
      }
    },
    [addMessage, scheduleBotMessage]
  );

  // Update online count periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setOnlineCount((c) => c + Math.floor(Math.random() * 7) - 3);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return {
    chatState,
    messages,
    strangerName,
    isStrangerTyping,
    onlineCount,
    matchCount,
    startMatching,
    skipStranger,
    endChat,
    sendMessage,
  };
}
