const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { RoomManager } = require("./roomManager");
const { GameState, STAMINA_COST, POTION_STAMINA, STAMINA_REGEN_INTERVAL, ITEM_SPAWN_INTERVAL, POTION_SPAWN_INTERVAL } = require("./gameState");
const { simulateArrow } = require("./physics");
const { levels } = require("./levels");

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

const roomManager = new RoomManager();

function startGameIntervals(roomId) {
  const room = roomManager.getRoom(roomId);
  if (!room || !room.gameState) return;
  const gs = room.gameState;

  // Stamina regen interval
  const regenId = setInterval(() => {
    const r = roomManager.getRoom(roomId);
    if (!r || !r.gameState) { clearInterval(regenId); return; }
    r.gameState.regenStamina();
    io.to(roomId).emit("stateUpdate", { players: r.gameState.getPlayersData() });
  }, STAMINA_REGEN_INTERVAL);
  gs.intervals.push(regenId);

  // Item spawn interval (more frequent now)
  const itemId = setInterval(() => {
    const r = roomManager.getRoom(roomId);
    if (!r || !r.gameState) { clearInterval(itemId); return; }
    r.gameState.expireItems();
    if (r.gameState.shouldSpawnItem()) {
      const item = r.gameState.spawnItem();
      if (item) {
        io.to(roomId).emit("stateUpdate", {
          players: r.gameState.getPlayersData(),
          skyItems: r.gameState.getItemsWithAge(),
        });
      }
    }
  }, ITEM_SPAWN_INTERVAL);
  gs.intervals.push(itemId);

  // Potion spawn interval (more frequent now)
  const potId = setInterval(() => {
    const r = roomManager.getRoom(roomId);
    if (!r || !r.gameState) { clearInterval(potId); return; }
    if (r.gameState.shouldSpawnPotion()) {
      const pot = r.gameState.spawnPotion();
      io.to(roomId).emit("stateUpdate", {
        players: r.gameState.getPlayersData(),
        potions: r.gameState.potions,
      });
    }
  }, POTION_SPAWN_INTERVAL);
  gs.intervals.push(potId);
}

io.on("connection", (socket) => {
  console.log(`🏹 Player connected: ${socket.id}`);

  socket.on("createRoom", (callback) => {
    const roomId = roomManager.createRoom(socket.id);
    socket.join(roomId);
    callback({ roomId });
    console.log(`Room ${roomId} created by ${socket.id}`);
  });

  socket.on("joinRoom", ({ roomId }, callback) => {
    const upperRoomId = roomId.toUpperCase();
    const room = roomManager.getRoom(upperRoomId);
    if (!room) return callback({ error: "Room not found" });
    if (room.players.length >= 2) return callback({ error: "Room is full" });

    roomManager.addPlayer(upperRoomId, socket.id);
    socket.join(upperRoomId);
    callback({ success: true });

    const levelIndex = Math.floor(Math.random() * levels.length);
    const level = levels[levelIndex];
    const gameState = new GameState(room.players[0], room.players[1], level, levelIndex);
    room.gameState = gameState;

    const p1Socket = room.players[0];
    const p2Socket = room.players[1];
    const startData = {
      level: levelIndex,
      levelData: level,
      players: gameState.getPlayersData(),
      destructibles: gameState.destructibles,
      potions: gameState.potions,
      skyItems: gameState.getItemsWithAge(),
    };
    io.to(p1Socket).emit("gameStart", { ...startData, playerNumber: 1 });
    io.to(p2Socket).emit("gameStart", { ...startData, playerNumber: 2 });

    startGameIntervals(upperRoomId);
    console.log(`Game started in room ${upperRoomId} — Level: ${level.name}`);
  });

  // REAL-TIME: Any player can shoot anytime if they have stamina
  socket.on("shoot", ({ angle, power, fireType = "none" }) => {
    const roomId = roomManager.getPlayerRoom(socket.id);
    if (!roomId) return;
    const room = roomManager.getRoom(roomId);
    if (!room || !room.gameState) return;

    const gs = room.gameState;
    const playerNum = gs.getPlayerNumber(socket.id);
    if (!playerNum) return;

    // Only check stamina — no turn restrictions
    if (!gs.canShoot(playerNum, fireType)) {
      socket.emit("notEnoughStamina");
      return;
    }

    gs.deductStamina(playerNum, fireType);

    // Update item/potion positions before arrow simulation (they fall slowly)
    gs.expireItems();

    const player = gs.players[playerNum];
    const startX = player.x;
    const startY = player.y - 40;

    let vx = Math.cos(angle) * power;
    let vy = Math.sin(angle) * power;

    const result = simulateArrow(startX, startY, vx, vy, gs.level, gs.destructibles, gs.players, gs.potions, fireType, playerNum, gs.skyItems);

    let finalDamage = result.damage;
    if (result.hitPlayer) {
      finalDamage = gs.applyDamage(result.hitPlayer, result.damage, playerNum);
    }
    if (result.destroyedObjects) {
      result.destroyedObjects.forEach((id) => gs.removeDestructible(id));
    }
    if (result.potionHitEvents) {
      result.potionHitEvents.forEach((ev) => {
        gs.removePotion(ev.id);
        gs.addStamina(playerNum, POTION_STAMINA);
      });
    }

    const itemEffects = [];
    if (result.itemHitEvents) {
      result.itemHitEvents.forEach((ev) => {
        const effect = gs.applyItemEffect(ev.id, playerNum);
        if (effect) itemEffects.push(effect);
      });
    }

    // Emit arrow flight with destroy/damage/hit events for inline visual effects
    io.to(roomId).emit("arrowFlight", {
      trajectory: result.trajectory,
      hitPlayer: result.hitPlayer,
      damage: finalDamage,
      destroyedObjects: result.destroyedObjects,
      destroyEvents: result.destroyEvents || [],
      damageEvents: result.damageEvents || [],
      potionHitEvents: result.potionHitEvents || [],
      itemHitEvents: result.itemHitEvents || [],
      hitPosition: result.hitPosition,
      itemEffects,
      fireType,
      shooterNum: playerNum,
    });

    // Send immediate state update so stamina/HP are in sync
    io.to(roomId).emit("stateUpdate", {
      players: gs.getPlayersData(),
      destructibles: gs.destructibles,
      potions: gs.potions,
      skyItems: gs.getItemsWithAge(),
    });

    // Check for winner
    const winner = gs.checkWinner();
    if (winner) {
      const animDuration = result.trajectory.length * (1000 / 60) + 600;
      setTimeout(() => {
        io.to(roomId).emit("gameOver", { winner, players: gs.getPlayersData() });
        gs.clearIntervals();
        roomManager.removeRoom(roomId);
      }, animDuration);
    }
  });

  socket.on("disconnect", () => {
    const roomId = roomManager.getPlayerRoom(socket.id);
    if (roomId) {
      const room = roomManager.getRoom(roomId);
      if (room && room.gameState) room.gameState.clearIntervals();
      io.to(roomId).emit("playerDisconnected");
      roomManager.removeRoom(roomId);
    }
    console.log(`Player disconnected: ${socket.id}`);
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`🏹 Archer Fighters server running on http://localhost:${PORT}`);
});
