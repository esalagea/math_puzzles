/* The games room: one plug-in format, so adding a game means adding one file.
 *
 * A game is an object with this shape (see docs/decisions.md, sections 2, 5 and 6):
 *
 *   {
 *     id:    'chasse-nombres',       unique, also the storage key
 *     name:  'La chasse aux nombres',
 *     blurb: 'one line: what the child does',
 *     roundText: 'une manche = 60 secondes',   what one round IS, in the game's own words
 *     price: 3,                      stars for ONE round, declared here and nowhere else
 *     fresh():  -> a new state object (JSON-safe), called when there is nothing saved
 *     mount(host, api): draw into `host`; `api` gives the game everything it may touch
 *   }
 *
 * The api handed to mount():
 *   api.state        the game's own state (already loaded, already fresh if needed)
 *   api.save()       persist it now
 *   api.finish(text) the round is over: reports a result line
 *
 * A round is never resumed (docs/decisions.md, section 4): a game keeps its round state in
 * memory, saves only what it wants to remember between visits (in `progress`), and quitting
 * ends the round. The envelope still has a `paused` slot, unused for now.
 *
 * A game may never touch the star balance. Only the room pays, and only when a round
 * starts. That is the rule that keeps the currency honest.
 *
 * Storage: every game gets one JSON blob under `ffjm-game-<id>`, shaped
 *   { v: <game's own version>, progress: {...}, paused: {...}|null }
 * This shell owns that envelope; the game owns what goes inside progress and paused.
 */
(function (root) {
  const KEY_PREFIX = 'ffjm-game-';
  const ENVELOPE_V = 1;

  function storageKey(id) { return KEY_PREFIX + id; }

  // Read one game's blob. Anything unreadable, from another version, or shaped wrong is
  // treated as absent: a game must never crash on an old save.
  function readGame(game, storage) {
    try {
      const raw = JSON.parse(storage.getItem(storageKey(game.id)));
      if (!raw || raw.v !== ENVELOPE_V || typeof raw.progress !== 'object' || raw.progress === null) return null;
      return { v: ENVELOPE_V, progress: raw.progress, paused: raw.paused || null };
    } catch (e) { return null; }
  }

  function writeGame(game, storage, blob) {
    try { storage.setItem(storageKey(game.id), JSON.stringify(blob)); } catch (e) { /* storage blocked */ }
  }

  function clearGame(game, storage) {
    try { storage.removeItem(storageKey(game.id)); } catch (e) { /* ignore */ }
  }

  // Load (or start) a game's state. `blob.progress` is permanent; `blob.paused` is the
  // round in progress, if any.
  function loadGame(game, storage) {
    const saved = readGame(game, storage);
    const blob = saved || { v: ENVELOPE_V, progress: game.fresh(), paused: null };
    return {
      blob,
      save() { writeGame(game, storage, blob); },
      reset() { blob.progress = game.fresh(); blob.paused = null; writeGame(game, storage, blob); }
    };
  }

  const Games = {};
  const registry = [];
  function register(game) {
    if (!game || !game.id) throw new Error('a game needs an id');
    if (registry.some(g => g.id === game.id)) throw new Error('duplicate game id ' + game.id);
    registry.push(game);
    return game;
  }
  Games.register = register;
  Games.all = () => registry.slice();
  Games.byId = id => registry.find(g => g.id === id) || null;
  Games.loadGame = loadGame;
  Games.clearGame = clearGame;
  Games.storageKey = storageKey;
  Games.ENVELOPE_V = ENVELOPE_V;

  if (typeof module !== 'undefined' && module.exports) module.exports = Games;
  else root.Games = Games;
})(typeof window !== 'undefined' ? window : globalThis);
