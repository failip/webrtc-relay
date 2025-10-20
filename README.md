# WebRTC Relay Server

A simple WebRTC relay server built with Bun that allows clients to connect to
rooms, exchange ICE candidates, and facilitate peer-to-peer connections.

## Features

- **Room-based connections**: Clients connect to named rooms
- **UUID assignment**: Each client gets a unique identifier
- **ICE candidate relay**: Clients can send and receive ICE candidates from
  other clients in the same room
- **Real-time notifications**: Clients are notified when others join or leave
  the room
- **Client discovery**: Clients can request a list of all connected clients in
  their room

## API

### Connection

Connect to the server using WebSocket with username and room parameters:

```javascript
const ws = new WebSocket(
  "ws://localhost:3000/webrtc?username=YourName&room=general",
);
```

### Message Types

#### Client → Server

1. **ICE Candidate**
   ```json
   {
     "type": "ice-candidate",
     "candidate": {
       "candidate": "candidate string",
       "sdpMid": "0",
       "sdpMLineIndex": 0
     },
     "targetClientId": "optional-target-client-id"
   }
   ```

2. **WebRTC Offer**
   ```json
   {
     "type": "offer",
     "sdp": "offer sdp string",
     "targetClientId": "optional-target-client-id"
   }
   ```

3. **WebRTC Answer**
   ```json
   {
     "type": "answer",
     "sdp": "answer sdp string",
     "targetClientId": "optional-target-client-id"
   }
   ```

4. **Get Connected Clients**
   ```json
   {
     "type": "get-clients"
   }
   ```

#### Server → Client

1. **Client ID Assignment**
   ```json
   {
     "type": "client-id",
     "clientId": "uuid-string",
     "room": "room-name"
   }
   ```

2. **Existing Clients List** (sent on connection)
   ```json
   {
     "type": "existing-clients",
     "clients": [
       { "id": "uuid-string", "username": "username" }
     ]
   }
   ```

3. **ICE Candidate from Another Client**
   ```json
   {
     "type": "ice-candidate",
     "fromClientId": "uuid-string",
     "fromUsername": "username",
     "candidate": {
       "candidate": "candidate string",
       "sdpMid": "0",
       "sdpMLineIndex": 0
     },
     "targetClientId": "optional-target-client-id"
   }
   ```

4. **WebRTC Offer from Another Client**
   ```json
   {
     "type": "offer",
     "fromClientId": "uuid-string",
     "fromUsername": "username",
     "sdp": "offer sdp string",
     "targetClientId": "optional-target-client-id"
   }
   ```

5. **WebRTC Answer from Another Client**
   ```json
   {
     "type": "answer",
     "fromClientId": "uuid-string",
     "fromUsername": "username",
     "sdp": "answer sdp string",
     "targetClientId": "optional-target-client-id"
   }
   ```

6. **Clients List Response**
   ```json
   {
     "type": "clients-response",
     "clients": [
       { "id": "uuid-string", "username": "username" }
     ]
   }
   ```

7. **Client Joined Notification**
   ```json
   {
     "type": "client-joined",
     "client": {
       "id": "uuid-string",
       "username": "username"
     }
   }
   ```

8. **Client Left Notification**
   ```json
   {
     "type": "client-left",
     "clientId": "uuid-string",
     "username": "username"
   }
   ```

## Usage

### Start the Server

```bash
bun run server.ts
```

The server will start on port 3000.

### Connect a Client

1. Open `client.html` in multiple browser windows
2. Enter the same room name in all windows
3. Click "Connect" in each window
4. Use the buttons to test WebRTC functionality:
   - "Create Offer" - Creates a WebRTC offer
   - "Create Answer" - Creates a WebRTC answer
   - "Send ICE Candidate" - Sends ICE candidates to other clients
   - "Get Connected Clients" - Lists all clients in the room

### Using with WebRTC

The server facilitates the WebRTC signaling process:

1. Clients connect to the same room
2. One client creates an offer using `createOffer()`
3. ICE candidates are automatically relayed between clients
4. Clients can exchange offers/answers through custom messages
5. WebRTC peer connection is established directly between clients

## Files

- `server.ts` - Main WebRTC relay server
- `client.html` - Test client with WebRTC functionality
- `Dockerfile` - Container configuration
- `README.md` - This documentation

## Dependencies

- **Bun** - Runtime and WebSocket server
- **WebRTC API** - For peer-to-peer connections (client-side)

## Architecture

```
Client A ←→ WebSocket ←→ Server ←→ WebSocket ←→ Client B
                                      ↕
                               Room Management
                               UUID Assignment
                               ICE Relay
```

The server acts as a signaling server, relaying messages between clients but not
participating in the actual media/data transfer, which happens directly between
peers via WebRTC.
