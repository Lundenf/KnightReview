// =========================================================================
// A direct connection between two devices that know the same code.
// Nothing here touches the page or knows about chess. The devices find each other through public servers
// (Trystero); after that, messages go straight from one to the other.
//
//   const link = new FriendLink('K7QM', { onStatus, onMessage });
//   link.send({ any: 'data' })    returns false if nobody is connected
//   link.refuse()                 if the wrong device connected
//   link.close()
//
// onStatus(status, detail): 'looking', 'connected' (detail: { again }), 'lost' or 'blocked'. After 'lost' it keeps trying.
// Messages can get lost when a connection drops, so send everything that matters again after each 'connected'.
// =========================================================================
class FriendLink {
  static APP = 'lundenf/knightreview';
  static LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0, O, 1, I or L, which look alike
  static LENGTH = 4;
  static BEAT = 2000;    // how often each device says it is still there
  static SILENCE = 8000; // no sign of life for this long means the connection is gone

  static newCode() {
    const letters = [];
    while (letters.length < FriendLink.LENGTH) {
      const [n] = crypto.getRandomValues(new Uint8Array(1));
      if (n < 248) letters.push(FriendLink.LETTERS[n % 31]); // 248 = 8 x 31, so every letter is as likely
    }
    return letters.join('');
  }
  // Accepts what people type: lower case, spaces, no dash. Returns null if it can't be a code.
  // Games from before v4.30 have 8 letters and a dash (K7QM-2XWP).
  static readCode(text) {
    const letters = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (![...letters].every(c => FriendLink.LETTERS.includes(c))) return null;
    if (letters.length === 8) return letters.slice(0, 4) + '-' + letters.slice(4);
    return letters.length === FriendLink.LENGTH ? letters : null;
  }

  constructor(code, { onStatus = () => {}, onMessage = () => {}, relays = null, rtc = {} } = {}) {
    Object.assign(this, { code, onStatus, onMessage, relays, rtc }); // rtc: extra connection settings for Trystero
    this.peer = null;       // the friend's device, while connected
    this.heard = 0;         // when it last gave a sign of life
    this.before = false;    // connected at least once?
    this.closed = false;
    this.refused = new Set();
    this.asked = 0;         // when we last asked for a sign of life, until it is answered
    this.joining = null;
    this.onShow = () => { if (!document.hidden) this.wake(); };
    document.addEventListener('visibilitychange', this.onShow);
    window.addEventListener('online', this.onShow);
    this.timer = setInterval(() => this.beat(), FriendLink.BEAT);
    this.onStatus('looking');
    this.join();
  }

  get connected() { return !!this.peer; }

  // ---- Finding the friend ----
  // Joins the room for this code, leaving it first if needed. One at a time.
  join() {
    return this.joining ??= this.rejoin().catch(e => console.warn('FriendLink:', e)).finally(() => { this.joining = null; });
  }
  async rejoin() {
    const old = this.room;
    this.room = null;
    // A connection that iOS has frozen may never finish closing
    if (old) await Promise.race([old.leave(), new Promise(done => setTimeout(done, 1500))]).catch(() => {});
    if (this.closed) return;
    this.joined = Date.now();
    const room = Trystero.joinRoom({
      appId: FriendLink.APP, password: this.code, identity: 'none',
      // Send the connection details in one message. Public servers limit how many they take, and a lost address can be the one that works
      trickleIce: false, ...this.rtc,
      relayConfig: { warnOnRelayFailure: false, ...(this.relays && { urls: this.relays }) }
    }, this.code);
    this.room = room;
    const mine = run => (...args) => { if (room === this.room) run(...args); };
    this.action = room.makeAction('msg');
    this.action.onMessage(mine((data, { peerId }) => this.receive(data, peerId)));
    room.onPeerJoin(mine(({ peerId }) => this.found(peerId)));
    room.onPeerLeave(mine(({ peerId }) => { if (peerId === this.peer) this.lose(); }));
    room.onError(mine(e => { if (e.code === 'peer-connect-failed' && !this.peer) { this.onStatus('blocked'); this.join(); } }));
  }
  found(peer) {
    if (this.refused.has(peer)) return;
    const again = this.before;
    this.peer = peer; // the newest one: a friend who comes back may still have an old connection hanging around
    this.heard = Date.now();
    this.asked = 0;
    this.before = true;
    this.onStatus('connected', { again });
  }
  // Turns away the device we are connected to, and looks for the right one again
  refuse() {
    const peer = this.peer;
    this.refused.add(peer);
    setTimeout(() => { if (this.peer === peer) { this.lose(); this.join(); } }, 300); // let the last message out first
  }
  lose() {
    if (!this.peer) return;
    this.peer = null;
    this.joined = Date.now(); // leave the room open for a while: the friend is the one coming back
    if (!this.closed) this.onStatus('lost');
  }

  // ---- Talking ----
  post(kind, data = null) {
    if (!this.peer) return false;
    this.action.send({ kind, data }, { target: this.peer }).catch(() => {});
    return true;
  }
  send(data) { return this.post('data', data); }
  receive({ kind, data }, peer) {
    if (peer !== this.peer) return;
    this.heard = Date.now();
    if (kind === 'data') this.onMessage(data);
    else if (kind === 'ask') this.post('answer', data);
    else if (kind === 'answer' && data === this.asked) this.asked = 0;
  }

  // ---- Staying connected ----
  beat() {
    const now = Date.now();
    this.post('beat'); // also from a hidden tab, or the friend would think we left
    if (document.hidden) return;
    if (this.peer) {
      if (now - this.heard > FriendLink.SILENCE) { this.lose(); this.join(); }
    } else if (now - this.joined > 60000) this.join(); // the public servers may have dropped us
  }
  // Back from the background: ask for a sign of life, and start over if none comes
  wake() {
    if (this.closed) return;
    if (!this.peer) { if (Date.now() - this.joined > 3000) this.join(); return; }
    // Older messages may still be waiting to be read, so only an answer to this question counts
    const asked = this.asked = this.heard = Date.now();
    this.post('ask', asked);
    setTimeout(() => { if (this.peer && this.asked === asked) { this.lose(); this.join(); } }, 3000);
  }

  // How the two devices are connected: 'same network', 'internet' or 'unknown', and the round trip in milliseconds
  async route() {
    const connection = this.peer && this.room.getPeers()[this.peer]?.connection;
    if (!connection) return null;
    const stats = [...(await connection.getStats()).values()];
    const pair = stats.find(s => s.type === 'candidate-pair' && s.state === 'succeeded' && (s.nominated || s.selected));
    if (!pair) return null;
    const find = id => stats.find(s => s.id === id) || {};
    const here = find(pair.localCandidateId), there = find(pair.remoteCandidateId);
    // Behind the same router the address is a private one. Browsers may hide it; then only the type is left to go by
    const either = type => here.candidateType === type || there.candidateType === type;
    const near = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|f[cde]|::1$)/i.test(there.address || '');
    const kind = near || (here.candidateType === 'host' && there.candidateType === 'host') ? 'same network' : either('srflx') || there.address ? 'internet' : 'unknown';
    return { kind, ms: Math.round((pair.currentRoundTripTime || 0) * 1000) };
  }

  close() {
    this.closed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onShow);
    window.removeEventListener('online', this.onShow);
    this.peer = null;
    this.room?.leave().catch(() => {});
  }
}
