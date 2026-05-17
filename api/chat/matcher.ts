import type { WebSocket } from "ws";

export interface ChatClient {
  id: string;
  ws: WebSocket;
  partnerId: string | null;
  name: string;
  isTyping: boolean;
}

export type WsMessage =
  | { type: "match_request" }
  | { type: "match_found"; partnerName: string }
  | { type: "message"; text: string }
  | { type: "typing"; isTyping: boolean }
  | { type: "skip" }
  | { type: "partner_message"; text: string; partnerName: string }
  | { type: "partner_typing"; isTyping: boolean }
  | { type: "partner_left" }
  | { type: "error"; message: string }
  | { type: "waiting" }
  | { type: "ping" }
  | { type: "pong" };

const NAMES = [
  "Alex", "Jordan", "Sam", "Casey", "Taylor", "Morgan",
  "Riley", "Quinn", "Avery", "Blake", "Cameron", "Drew",
  "Emery", "Finley", "Gray", "Harper", "Indigo", "Jamie",
  "Kai", "Logan", "Madison", "Nico", "Oakley", "Parker",
];

function pickName(): string {
  return NAMES[Math.floor(Math.random() * NAMES.length)];
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

class Matcher {
  private clients = new Map<string, ChatClient>();
  private waitingQueue: string[] = [];

  addClient(ws: WebSocket): string {
    const id = makeId();
    const client: ChatClient = {
      id,
      ws,
      partnerId: null,
      name: pickName(),
      isTyping: false,
    };
    this.clients.set(id, client);
    return id;
  }

  removeClient(id: string) {
    const client = this.clients.get(id);
    if (!client) return;

    // Remove from waiting queue
    this.waitingQueue = this.waitingQueue.filter((cid) => cid !== id);

    // Notify partner if paired
    if (client.partnerId) {
      const partner = this.clients.get(client.partnerId);
      if (partner) {
        partner.partnerId = null;
        this.send(partner.ws, { type: "partner_left" });
      }
    }

    this.clients.delete(id);
  }

  requestMatch(id: string) {
    const client = this.clients.get(id);
    if (!client) return;

    // If already has a partner, disconnect first
    if (client.partnerId) {
      const oldPartner = this.clients.get(client.partnerId);
      if (oldPartner) {
        oldPartner.partnerId = null;
        this.send(oldPartner.ws, { type: "partner_left" });
      }
      client.partnerId = null;
    }

    // Remove from queue if already waiting
    this.waitingQueue = this.waitingQueue.filter((cid) => cid !== id);

    // Try to find a match
    if (this.waitingQueue.length > 0) {
      const partnerId = this.waitingQueue.shift()!;
      const partner = this.clients.get(partnerId);
      if (!partner || partner.ws.readyState !== 1) {
        // Partner disconnected, try again
        this.waitingQueue.push(id);
        this.send(client.ws, { type: "waiting" });
        return;
      }

      // Pair them
      client.partnerId = partnerId;
      partner.partnerId = id;

      this.send(client.ws, { type: "match_found", partnerName: partner.name });
      this.send(partner.ws, { type: "match_found", partnerName: client.name });
    } else {
      // No one waiting, add to queue
      this.waitingQueue.push(id);
      this.send(client.ws, { type: "waiting" });
    }
  }

  skip(id: string) {
    this.requestMatch(id);
  }

  sendMessage(id: string, text: string) {
    const client = this.clients.get(id);
    if (!client || !client.partnerId) return;

    const partner = this.clients.get(client.partnerId);
    if (!partner) return;

    this.send(partner.ws, {
      type: "partner_message",
      text,
      partnerName: client.name,
    });
  }

  setTyping(id: string, isTyping: boolean) {
    const client = this.clients.get(id);
    if (!client || !client.partnerId) return;

    const partner = this.clients.get(client.partnerId);
    if (!partner) return;

    this.send(partner.ws, { type: "partner_typing", isTyping });
  }

  getOnlineCount(): number {
    let count = 0;
    for (const client of this.clients.values()) {
      if (client.ws.readyState === 1) count++;
    }
    return count;
  }

  private send(ws: WebSocket, msg: WsMessage) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(msg));
    }
  }

  handleMessage(id: string, data: WsMessage) {
    switch (data.type) {
      case "match_request":
        this.requestMatch(id);
        break;
      case "message":
        this.sendMessage(id, data.text);
        break;
      case "typing":
        this.setTyping(id, data.isTyping);
        break;
      case "skip":
        this.skip(id);
        break;
      case "ping":
        {
          const client = this.clients.get(id);
          if (client) this.send(client.ws, { type: "pong" });
        }
        break;
    }
  }
}

export const matcher = new Matcher();
