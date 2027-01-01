import { Room } from "./Room";
import { randomRoomCode } from "./roomCode";

/** Houdt alle rooms bij, op spelcode. */
export class RoomManager {
  private readonly rooms = new Map<string, Room>();

  /** Een nieuwe room met een code die nog niet in gebruik is. */
  create(nextCode: () => string = randomRoomCode): Room {
    let code = nextCode();
    while (this.rooms.has(code)) code = nextCode();
    return this.getOrCreate(code);
  }

  getOrCreate(code: string): Room {
    let room = this.rooms.get(code);
    if (!room) {
      room = new Room(code);
      this.rooms.set(code, room);
    }
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  delete(code: string): void {
    this.rooms.delete(code);
  }

  /**
   * Sluit alle verlopen rooms (zie Room.isExpired). Voor elke room wordt eerst
   * onClose aangeroepen (om de spelers te waarschuwen), waarna de timers worden
   * gestopt en de room verdwijnt.
   */
  sweepExpired(now: number, onClose: (room: Room) => void): void {
    for (const [code, room] of this.rooms) {
      if (room.isExpired(now)) {
        onClose(room);
        room.dispose();
        this.rooms.delete(code);
      }
    }
  }
}
