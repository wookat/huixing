import { EventEmitter } from "node:events";

export type SquadBusEvent =
  | { type: "message"; postId: string; messageId: number; senderId: string | null }
  | { type: "message_deleted"; postId: string; messageId: number }
  | { type: "member_update"; postId: string; event: string; userId?: string }
  | { type: "announcement_update"; postId: string; announcement: string };

class SquadEventBus {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(0);
  }

  publish(event: SquadBusEvent): void {
    this.emitter.emit(`squad:${event.postId}`, event);
  }

  subscribe(postId: string, listener: (event: SquadBusEvent) => void): () => void {
    const channel = `squad:${postId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }
}

export const squadBus = new SquadEventBus();
