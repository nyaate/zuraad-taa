# ZURTA — Socket.IO Event Specification

## Client → Server
| Event | Payload | Description |
|---|---|---|
| `room:create` | `{ nickname, avatarColor, settings }` | Creates a room and returns `sessionToken` + `roomCode` |
| `room:join` | `{ roomCode, nickname, avatarColor }` | Joins an existing room by 6-char code |
| `player:ready` | `{ ready: boolean }` | Toggles player ready status in Lobby |
| `room:settings` | `{ settings }` | Host updates room settings in Lobby |
| `game:start` | `{}` | Host starts the game (requires >= 3 players or configurable min) |
| `word:select` | `{ wordId }` | Active drawer picks one of the 3 offered words |
| `drawing:stroke` | `{ roundId, stroke }` | Active drawer streams a vector stroke |
| `drawing:undo` | `{ roundId }` | Active drawer removes their last stroke |
| `drawing:clear` | `{ roundId }` | Active drawer clears the canvas |
| `hint:reveal` | `{ roundId }` | Active drawer reveals the next hint |
| `guess:submit` | `{ roundId, text }` | Guesser submits a guess (rate-limited) |
| `game:rematch` | `{}` | Host resets the room back to Lobby for another game |
| `player:reconnect` | `{ roomCode, sessionToken }` | Re-authenticates a disconnected player and syncs full state |

## Server → Client
| Event | Description |
|---|---|
| `room:state` | Full sanitized room & game snapshot (never contains secret word for non-drawers) |
| `round:start` | Announces `WORD_SELECTION` phase and sends `wordChoices` **only** to the active drawer |
| `drawing:update` | Broadcasts stroke/undo/clear updates to other players |
| `guess:result` | Broadcasts guess chat item (masks exact secret word text on correct guess) |
| `timer:update` | Syncs server timer `{ startedAt, endsAt, serverTime }` |
| `hint:update` | Broadcasts unlocked hint text (e.g. category or masked letters) |
| `round:reveal` | Reveals the secret word, round scores, and prepares next round or results |
| `game:result` | Final podium, leaderboard, and round drawing recaps |
