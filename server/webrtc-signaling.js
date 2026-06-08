import { WebSocketServer } from 'ws';

const PORT = process.env.SIGNALING_PORT || 5179;
const wss = new WebSocketServer({ port: PORT });
const rooms = new Map();

const getRoomClients = (room) => {
  if (!rooms.has(room)) {
    rooms.set(room, new Set());
  }
  return rooms.get(room);
};

const broadcastToRoom = (room, sender, data) => {
  const clients = rooms.get(room);
  if (!clients) return;

  const payload = JSON.stringify(data);
  for (const client of clients) {
    if (client !== sender && client.readyState === client.OPEN) {
      client.send(payload);
    }
  }
};

wss.on('connection', (socket) => {
  socket.room = null;
  socket.userId = null;

  socket.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (message.type === 'join') {
      socket.room = message.room;
      socket.userId = message.userId;
      const clients = getRoomClients(message.room);
      clients.add(socket);

      broadcastToRoom(message.room, socket, {
        type: 'peer-joined',
        userId: message.userId
      });
      return;
    }

    if (message.type === 'leave' && socket.room) {
      const clients = rooms.get(socket.room);
      clients?.delete(socket);

      broadcastToRoom(socket.room, socket, {
        type: 'peer-left',
        userId: socket.userId
      });
      return;
    }

    if (socket.room) {
      broadcastToRoom(socket.room, socket, message);
    }
  });

  socket.on('close', () => {
    if (!socket.room) return;
    const clients = rooms.get(socket.room);
    clients?.delete(socket);
    if (clients && clients.size === 0) {
      rooms.delete(socket.room);
    }

    broadcastToRoom(socket.room, socket, {
      type: 'peer-left',
      userId: socket.userId
    });
  });
});

console.log(`WebRTC signaling server running on ws://localhost:${PORT}`);
