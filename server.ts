interface Client {
  id: string;
  username: string;
  ws: any;
}

const rooms = new Map<string, Client[]>();

const server = Bun.serve({
  fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === "/webrtc") {
      console.log(`WebRTC connection upgrade!`);
      const username = url.searchParams.get("username") || "Anonymous";
      const room = url.searchParams.get("room") || "general";
      const clientId = username;

      const success = server.upgrade(req, { data: { username, room, clientId } });
      return success
        ? undefined
        : new Response("WebSocket upgrade error", { status: 400 });
    }

    return new Response("WebRTC ICE Candidate Exchange Server");
  },
  websocket: {
    data: {} as { username: string; room: string; clientId: string },

    open(ws) {
      const { username, room, clientId } = ws.data;

      if (!rooms.has(room)) {
        rooms.set(room, []);
      }

      const roomClients = rooms.get(room)!;
      const newClient: Client = {
        id: clientId,
        username,
        ws
      };

      roomClients.push(newClient);

      console.log(`Client ${username} (${clientId}) joined room ${room}`);

      ws.send(JSON.stringify({
        type: 'client-id',
        clientId,
        room
      }));

      // Send list of existing clients
      const existingClients = roomClients
        .filter(c => c.id !== clientId)
        .map(c => ({ id: c.id, username: c.username }));

      ws.send(JSON.stringify({
        type: 'existing-clients',
        clients: existingClients
      }));

      const joinMessage = JSON.stringify({
        type: 'client-joined',
        client: { id: clientId, username }
      });

      roomClients.forEach(client => {
        if (client.id !== clientId) {
          client.ws.send(joinMessage);
        }
      });
    },

    message(ws, message) {
      const { room, clientId } = ws.data;

      try {
        const data = JSON.parse(message.toString());
        const roomClients = rooms.get(room);

        if (!roomClients) return;

        const currentClient = roomClients.find(c => c.id === clientId);
        if (!currentClient) return;

        switch (data.type) {
          case 'ice-candidate':
            const targetClientId = data.targetClientId;

            const candidateMessage = JSON.stringify({
              type: 'ice-candidate',
              fromClientId: clientId,
              fromUsername: currentClient.username,
              candidate: data.candidate,
              targetClientId: targetClientId
            });

            if (targetClientId) {
              const targetClient = roomClients.find(c => c.id === targetClientId);
              if (targetClient) {
                targetClient.ws.send(candidateMessage);
                console.log(`Forwarded ICE candidate from ${currentClient.username} to ${targetClient.username}`);
              }
            } else {
              roomClients.forEach(client => {
                if (client.id !== clientId) {
                  client.ws.send(candidateMessage);
                }
              });
              console.log(`Broadcasted ICE candidate from ${currentClient.username} to all clients`);
            }
            break;

          case 'get-clients':
            const clients = roomClients
              .filter(c => c.id !== clientId)
              .map(c => ({ id: c.id, username: c.username }));

            ws.send(JSON.stringify({
              type: 'clients-response',
              clients
            }));
            break;

          case 'offer':
          case 'answer':
            const targetId = data.targetClientId;
            const forwardMessage = JSON.stringify({
              type: data.type,
              fromClientId: clientId,
              fromUsername: currentClient.username,
              sdp: data.sdp,
              targetClientId: targetId
            });

            if (targetId) {
              const targetClient = roomClients.find(c => c.id === targetId);
              if (targetClient) {
                targetClient.ws.send(forwardMessage);
              }
            } else {
              roomClients.forEach(client => {
                if (client.id !== clientId) {
                  client.ws.send(forwardMessage);
                }
              });
            }
            break;

          default:
            console.log(`Unknown message type: ${data.type}`);
        }
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    },

    close(ws) {
      const { username, room, clientId } = ws.data;

      const roomClients = rooms.get(room);
      if (!roomClients) return;

      const clientIndex = roomClients.findIndex(c => c.id === clientId);
      if (clientIndex >= 0) {
        roomClients.splice(clientIndex, 1);

        console.log(`Client ${username} (${clientId}) left room ${room}`);

        const leaveMessage = JSON.stringify({
          type: 'client-left',
          clientId,
          username
        });

        roomClients.forEach(client => {
          client.ws.send(leaveMessage);
        });

        if (roomClients.length === 0) {
          rooms.delete(room);
        }
      }
    },
  },
});

console.log(`Listening on ${server.hostname}:${server.port}`);
