import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@krabbelketen/shared";
import { RoomManager } from "./RoomManager";
import type { Room, RoomEmitter } from "./Room";
import { config } from "./config";

/** Data die we per socket onthouden. */
export interface SocketData {
  room?: string;
}

export type GameServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

type GameSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

/**
 * Vertaalt socket-events naar acties op de rooms en terug.
 * Dit is de enige plek die Socket.IO kent; de spel-logica blijft er los van.
 */
export class SocketServer {
  private readonly rooms = new RoomManager();

  constructor(private readonly io: GameServer) {
    io.on("connection", (socket) => this.onConnection(socket));
    this.startSweeper();
  }

  /** Ruim periodiek rooms op die te lang stil zijn, zodat spelcodes vrijkomen. */
  private startSweeper(): void {
    setInterval(() => {
      this.rooms.sweepExpired(Date.now(), (room) => this.closeRoom(room.code));
    }, config.sweepIntervalMs);
  }

  /**
   * Stuur wie er nog is naar het beginscherm en maak de verbindingen los, zodat
   * ze niets meekrijgen van een nieuwe room met dezelfde spelcode.
   */
  private closeRoom(code: string): void {
    this.io.to(code).emit("closed", { reason: "idle" });
    for (const id of this.io.sockets.adapter.rooms.get(code) ?? []) {
      const socket = this.io.sockets.sockets.get(id);
      if (socket) socket.data.room = undefined;
    }
    this.io.socketsLeave(code);
  }

  private emitterFor(code: string): RoomEmitter {
    return {
      sendPhase: (socketId, payload) => this.io.to(socketId).emit("phase", payload),
      sendPassing: (message) => this.io.to(code).emit("passing", { message }),
      sendPage: (payload) => this.io.to(code).emit("page", payload),
      sendReveal: (payload) => this.io.to(code).emit("reveal", payload),
    };
  }

  /** Stuur een (net) verbonden speler het scherm dat bij de huidige stand hoort. */
  private sendCurrentState(socket: GameSocket, room: Room): void {
    if (room.status === "waiting") {
      // Iedereen ziet de bijgewerkte lijst (naam is niet langer "(weg)").
      this.io.to(room.code).emit("waiting", room.waitingPayload());
    } else if (room.status === "playing") {
      room.resendStateTo(socket.id);
    } else {
      const reveal = room.currentReveal();
      if (reveal) socket.emit("reveal", reveal);
    }
  }

  private onConnection(socket: GameSocket): void {
    socket.on("join", ({ name, room, avatar, clientId, reading, resume, create, mustExist }) => {
      const cleanName = (name || "Naamloos").trim().slice(0, 20) || "Naamloos";
      const code = create
        ? this.rooms.create().code
        : (room || "TEST").trim().toUpperCase().slice(0, 8) || "TEST";
      // Avatar-id opschonen: alleen letters/cijfers, kort. Leeg -> "a01".
      const cleanAvatar = (avatar || "").replace(/[^a-z0-9]/gi, "").slice(0, 8) || "a01";
      // Client-id opschonen. Ontbreekt die, dan val terug op de socket-id: dan
      // gedraagt de speler zich als voorheen (geen reconnect over een refresh heen).
      const id = (clientId || "").replace(/[^a-z0-9-]/gi, "").slice(0, 64) || socket.id;

      // Zelf een code ingetypt: een tikfout mag geen nieuwe, lege room opleveren.
      if (mustExist === true && !this.rooms.get(code)) {
        socket.emit("closed", { reason: "unknown", room: code });
        return;
      }

      // Na lange tijd terug: alleen als er in de room nog gespeeld wordt. Anders
      // begin je opnieuw, in plaats van in een room die al af is.
      const known = this.rooms.get(code);
      if (resume === true && (!known || known.isQuiet(Date.now()))) {
        socket.emit("closed", { reason: "over" });
        return;
      }

      const r = this.rooms.getOrCreate(code);
      const existing = r.getPlayer(id);

      if (existing) {
        // Reconnect: dezelfde speler op een nieuwe verbinding. Toegestaan, óók
        // terwijl er gespeeld wordt.
        r.reconnect(id, socket.id, cleanName, cleanAvatar, reading === true);
        socket.join(code);
        socket.data.room = code;
        // Geen touch: een toestel dat steeds even wakker wordt, houdt een verlaten
        // room anders eindeloos open.
        socket.emit("joined", { room: code, name: cleanName, nr: existing.nr });
        this.sendCurrentState(socket, r);
        this.sendTurner(r);
        return;
      }

      // Nieuwe speler: alleen toegestaan zolang de lobby nog wacht.
      if (r.status !== "waiting") {
        socket.emit(
          "info",
          "Dit potje is al bezig. Wacht tot het klaar is of kies een andere spelcode.",
        );
        return;
      }

      socket.join(code);
      socket.data.room = code;
      const player = r.addPlayer(id, socket.id, cleanName, cleanAvatar, reading === true);
      r.touch(Date.now());

      socket.emit("joined", { room: code, name: cleanName, nr: player.nr });
      this.io.to(code).emit("waiting", r.waitingPayload());
    });

    socket.on("setDifficulty", ({ difficulty }) => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      const player = r?.getPlayerBySocket(socket.id);
      if (!r || !player || !r.isLeader(player.id)) return;
      // Veiligheidsklep: val terug op "eenvoudig" bij een onbekende waarde.
      const safe = difficulty === "geavanceerd" ? "geavanceerd" : "eenvoudig";
      r.setDifficulty(safe);
      r.touch(Date.now());
      // Iedereen in de lobby ziet meteen dezelfde keuze.
      this.io.to(code).emit("waiting", r.waitingPayload());
    });

    socket.on("setCategories", ({ categories }) => {
      this.act(socket, (room, id) => {
        if (!room.isLeader(id)) return;
        room.setCategories(categories);
        this.sendWaiting(room);
      });
    });

    socket.on("start", () => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      const player = r?.getPlayerBySocket(socket.id);
      if (!r || !player || !r.isLeader(player.id)) return;
      r.touch(Date.now());
      r.requestStart(player.id, this.emitterFor(code));
      this.sendWaiting(r);
    });

    socket.on("cancelStart", () => {
      this.act(socket, (room, id) => room.cancelStart(id) && this.sendWaiting(room));
    });

    socket.on("extendStart", () => {
      this.act(socket, (room, id) => room.extendStart(id) && this.sendWaiting(room));
    });

    socket.on("makeLeader", ({ nr }) => {
      this.changeLeader(socket, (room, id) => room.makeLeader(id, nr));
    });

    socket.on("takeLead", () => {
      this.changeLeader(socket, (room, id) => room.takeLead(id));
    });

    socket.on("submit", ({ value }) => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      if (!r) return;
      r.touch(Date.now());
      // Inzendingen worden op stabiele speler-id bijgehouden, niet op socket-id.
      const player = r.getPlayerBySocket(socket.id);
      if (player) r.submit(player.id, value);
    });

    socket.on("unsubmit", () => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      if (!r) return;
      r.touch(Date.now());
      const player = r.getPlayerBySocket(socket.id);
      if (player) r.unsubmit(player.id);
    });

    socket.on("nextPage", ({ from }) => {
      this.act(socket, (room, id) => room.nextPage(id, from));
    });

    socket.on("pause", ({ paused }) => {
      this.act(socket, (room, id) => room.pause(id, paused === true));
    });

    socket.on("react", ({ reaction, page }) => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      const player = r?.getPlayerBySocket(socket.id);
      if (!r || !player) return;
      r.touch(Date.now());
      const shown = r.react(player.id, reaction, page, Date.now());
      if (shown) this.io.to(code).emit("reaction", shown);
    });

    // "Terug naar de lobby" vanaf het onthullingsscherm. Mag een lopend potje
    // niet onderbreken; de spelers die nog kijken laten we met rust (de client
    // blijft op de onthulling tot ze zelf teruggaan).
    socket.on("newgame", () => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      if (!r || r.status === "playing") return;
      r.touch(Date.now());
      const player = r.getPlayerBySocket(socket.id);
      if (player) r.backToLobby(player.id);
      this.sendWaiting(r);
      this.sendTurner(r);
    });

    // Bewust verlaten (knop): anders dan een disconnect halen we de speler echt
    // weg en verwachten we hem niet terug — de client wist ook zijn opgeslagen
    // sessie, dus een refresh joint niet opnieuw.
    socket.on("leave", () => {
      const code = socket.data.room;
      socket.data.room = undefined;
      if (!code) return;
      socket.leave(code);
      const r = this.rooms.get(code);
      if (!r) return;

      const player = r.getPlayerBySocket(socket.id);
      if (player) r.removePlayer(player.id);

      if (r.isEmpty) {
        // Niemand meer over: stop een eventueel lopend potje en ruim de room op.
        r.dispose();
        this.rooms.delete(code);
      } else if (r.status === "waiting") {
        // Alleen in de wachtkamer werken we de lijst bij; tijdens een potje of op
        // de onthulling laten we de anderen met rust (het snapshot loopt door).
        this.io.to(code).emit("waiting", r.waitingPayload());
      }
      this.sendTurner(r);
    });

    socket.on("disconnect", () => {
      const code = socket.data.room;
      if (!code) return;
      const r = this.rooms.get(code);
      if (!r) return;

      // Bewust géén touch: wegvallen is geen activiteit die de room open moet
      // houden. Een verlaten room verstrijkt vanzelf via de opruimer.
      // De plek blijft nog vrij: in de wachtkamer even (voor een refresh), tijdens
      // een potje tot het einde, zodat de ketens kloppen; ontbrekende inzendingen
      // worden automatisch opgevuld.
      const player = r.getPlayerBySocket(socket.id);
      if (!player) return;
      r.playerGone(player.id);
      this.sendWaiting(r);
      this.sendTurner(r);
      setTimeout(() => this.dropGone(r), config.lobbyGraceMs + 50);
    });
  }

  /** Kijk na de bedenktijd of weggevallen spelers terug zijn. */
  private dropGone(room: Room): void {
    if (this.rooms.get(room.code) !== room) return; // intussen opgeruimd
    // Ook als er niemand meer is blijft de room nog even bestaan: wie de code deelt
    // in een andere app, verliest daar de verbinding. De opruimer doet de rest.
    room.dropGone();
    this.sendWaiting(room);
    this.sendTurner(room);
  }

  /** Voer iets uit namens de speler achter deze verbinding. */
  private act(socket: GameSocket, action: (room: Room, playerId: string) => unknown): void {
    const room = socket.data.room && this.rooms.get(socket.data.room);
    const player = room && room.getPlayerBySocket(socket.id);
    if (!room || !player) return;
    room.touch(Date.now());
    action(room, player.id);
  }

  /** Werk de wachtkamer bij; het potje kan intussen begonnen zijn. */
  private sendWaiting(room: Room): void {
    if (room.status === "waiting") this.io.to(room.code).emit("waiting", room.waitingPayload());
  }

  /** Laat wie nog in de boekjes zit weten wie mag versnellen of pauzeren. */
  private sendTurner(room: Room): void {
    if (room.status !== "playing") this.io.to(room.code).emit("turner", room.turner);
  }

  private changeLeader(socket: GameSocket, change: (room: Room, id: string) => boolean): void {
    const room = socket.data.room && this.rooms.get(socket.data.room);
    const player = room && room.getPlayerBySocket(socket.id);
    if (!room || !player || !change(room, player.id)) return;
    room.touch(Date.now());
    this.sendWaiting(room);
    this.sendTurner(room);
  }
}
