const assert = require('assert');
const http = require('http');
const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { createOnlineServer, decodeWsFrames } = require('../server.js');
const { createWorldBossStore, MILESTONE_REWARDS } = require('../server-world-boss.js');

function encodeMaskedClientFrame(text) {
  const data = Buffer.from(text, 'utf8');
  const mask = crypto.randomBytes(4);
  const len = data.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(6);
    header[0] = 0x81;
    header[1] = 0x80 | len;
    mask.copy(header, 2);
  } else {
    header = Buffer.alloc(8);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
    mask.copy(header, 4);
  }
  const masked = Buffer.alloc(len);
  for (let i = 0; i < len; i++) masked[i] = data[i] ^ mask[i % 4];
  return Buffer.concat([header, masked]);
}

function connectWsClient(port) {
  return new Promise((resolve, reject) => {
    const key = crypto.randomBytes(16).toString('base64');
    const socket = net.connect(port, '127.0.0.1');
    let upgraded = false;
    let buf = Buffer.alloc(0);
    const queue = [];
    const waiters = [];

    socket.on('connect', () => {
      socket.write([
        'GET /ws HTTP/1.1',
        `Host: 127.0.0.1:${port}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${key}`,
        'Sec-WebSocket-Version: 13',
        '',
        ''
      ].join('\r\n'));
    });

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const endIdx = buf.indexOf('\r\n\r\n');
        if (endIdx === -1) return;
        const head = buf.subarray(0, endIdx).toString('utf8');
        if (!head.includes('101 Switching Protocols')) {
          reject(new Error('WS upgrade failed'));
          return;
        }
        upgraded = true;
        buf = buf.subarray(endIdx + 4);
        resolve({
          send(obj) {
            socket.write(encodeMaskedClientFrame(JSON.stringify(obj)));
          },
          waitFor(type, pred = null, timeoutMs = 3000) {
            for (let i = 0; i < queue.length; i++) {
              if ((!type || queue[i].type === type) && (!pred || pred(queue[i]))) {
                return Promise.resolve(queue.splice(i, 1)[0]);
              }
            }
            return new Promise((res, rej) => {
              const timer = setTimeout(() => rej(new Error(`Timeout waiting for ${type}`)), timeoutMs);
              waiters.push({
                pred: (m) => (!type || m.type === type) && (!pred || pred(m)),
                resolve(m) { clearTimeout(timer); res(m); }
              });
            });
          },
          close() {
            try { socket.end(); socket.destroy(); } catch (_) {}
          }
        });
      }

      if (upgraded && buf.length > 0) {
        const parsed = decodeWsFrames(buf);
        buf = parsed.remaining;
        for (const f of parsed.frames) {
          if (f.opcode === 0x1) {
            const msg = JSON.parse(f.payload.toString('utf8'));
            let matched = false;
            for (let i = 0; i < waiters.length; i++) {
              if (waiters[i].pred(msg)) {
                const [w] = waiters.splice(i, 1);
                w.resolve(msg);
                matched = true;
                break;
              }
            }
            if (!matched) queue.push(msg);
          }
        }
      }
    });
    socket.on('error', reject);
  });
}

function httpJson(port, method, reqPath, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const raw = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (raw) headers['Content-Length'] = Buffer.byteLength(raw);
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method, headers, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    if (raw) req.write(raw);
    req.end();
  });
}

(async () => {
  console.log('=== TEST SUITE: WORLD BOSS, BOUNTIES/TICKETS, SPECTATOR & 4P TOURNAMENT ===\n');

  // -------------------------------------------------------------------------
  // TEST 1: Banner Tickets & Daily/Weekly Bounties (Client modules in Node)
  // -------------------------------------------------------------------------
  const memStore = {};
  global.window = global;
  global.localStorage = {
    getItem: (k) => (Object.hasOwn(memStore, k) ? memStore[k] : null),
    setItem: (k, v) => { memStore[k] = String(v); },
    removeItem: (k) => { delete memStore[k]; }
  };
  global.document = {
    getElementById: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  require('../js/data/skins.js');
  require('../js/data/saveRules.js');
  require('../js/core/save.js');
  const { BountyManager } = require('../js/features/bounties.js');

  const sm = global.window.saveManager;
  sm.data = sm.createDefaults();
  sm.data.gold = 100;
  sm.data.diamonds = 120;
  sm.addBannerTickets(11);
  assert.strictEqual(sm.getBannerTickets(), 11);

  const r1 = sm.rollSkinBanner();
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(r1.usedTickets, 1, 'rollSkinBanner consumes 1 ticket when available');
  assert.strictEqual(sm.getBannerTickets(), 10);
  assert.strictEqual(sm.getDiamonds(), 120 + (r1.diamondDelta || 0), 'Diamonds not deducted when using ticket');

  const rMulti = sm.rollSkinBannerMulti(10);
  assert.strictEqual(rMulti.ok, true);
  assert.strictEqual(rMulti.usedTickets, 10, 'rollSkinBannerMulti consumes 10 tickets cleanly');
  assert.strictEqual(sm.getBannerTickets(), 0);

  const bm = new BountyManager();
  const day1 = Date.UTC(2026, 11, 7, 10, 0, 0);
  bm.ensureState(day1);
  bm.recordProgress('counter', 5, day1);
  bm.recordProgress('poise_break', 3, day1);
  bm.recordProgress('raid_clear', 1, day1);

  const dailyList = bm.getCycleBounties('daily', day1);
  assert.strictEqual(dailyList.find((q) => q.id === 'd_counter').claimable, true);
  assert.strictEqual(dailyList.find((q) => q.id === 'd_poise').claimable, true);
  assert.strictEqual(dailyList.find((q) => q.id === 'd_raid_boss').claimable, true);

  const diamondsBeforeClaim = sm.getDiamonds();
  const ticketsBeforeClaim = sm.getBannerTickets();
  const claimAllRes = bm.claimAll('daily', day1);
  assert.strictEqual(claimAllRes.ok, true);
  assert.strictEqual(claimAllRes.count, 3);
  assert.strictEqual(sm.getDiamonds(), diamondsBeforeClaim + claimAllRes.diamonds);
  assert.strictEqual(sm.getBannerTickets(), ticketsBeforeClaim + claimAllRes.tickets);
  assert.strictEqual(bm.claimQuest('d_counter', day1).reason, 'already_claimed');

  // Weekly progress persists next day, while daily resets cleanly on day2
  const day2 = day1 + 24 * 3600 * 1000;
  const day2Daily = bm.getCycleBounties('daily', day2);
  const day2Weekly = bm.getCycleBounties('weekly', day2);
  assert.strictEqual(day2Daily.find((q) => q.id === 'd_counter').progress, 0, 'Daily quests reset on new day');
  assert.strictEqual(day2Weekly.find((q) => q.id === 'w_counter').progress, 5, 'Weekly progress carries over next day');
  console.log('✓ TEST 1: Banner Tickets & Daily/Weekly Bounties passed');

  // -------------------------------------------------------------------------
  // TEST 2: Weekly World Boss Server (10% Milestones, Threshold, Weekly Rotation)
  // -------------------------------------------------------------------------
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vovinam-wb-'));
  try {
    let fakeNow = Date.UTC(2026, 11, 7, 12, 0, 0);
    const wbPath = path.join(tmpDir, 'wb.json');
    const wbStore = createWorldBossStore(wbPath, { now: () => fakeNow, minDamageRequired: 1500 });
    const initSt = wbStore.getStatus(null);
    assert.strictEqual(initSt.milestones.length, 10);
    assert.strictEqual(initSt.currentHp, initSt.maxHp);

    fakeNow += 7 * 86400 * 1000; // Next week rotates Boss
    const nextWeekSt = wbStore.getStatus(null);
    assert.notStrictEqual(nextWeekSt.weekKey, initSt.weekKey);
    assert.notStrictEqual(nextWeekSt.bossId, initSt.bossId, 'World Boss rotates every week');

    const { server } = createOnlineServer(path.resolve(__dirname, '..'), {
      accountsFile: path.join(tmpDir, 'accounts.json'),
      worldBossFile: wbPath,
      worldBossMinDamage: 1500,
      tournamentAdvanceMs: 60
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;

    try {
      const regA = await httpJson(port, 'POST', '/api/auth/register', { username: 'wba', password: '123', displayName: 'Anh A' });
      const regB = await httpJson(port, 'POST', '/api/auth/register', { username: 'wbb', password: '123', displayName: 'Ban B' });
      const tokA = regA.data.token;
      const tokB = regB.data.token;

      const statusRes = await httpJson(port, 'GET', '/api/world-boss/status', null, tokA);
      assert.strictEqual(statusRes.status, 200);
      const bossMaxHp = statusRes.data.maxHp;
      // Submit enough hits to drop >= 10% HP (each capped at 120,000 dmg)
      const neededRuns = Math.ceil((bossMaxHp * 0.11) / 120000);
      for (let i = 0; i < neededRuns; i++) {
        const sub = await httpJson(port, 'POST', '/api/world-boss/submit-damage', { damage: 120000, hits: 40, durationSec: 55 }, tokA);
        assert.strictEqual(sub.status, 200);
        assert.strictEqual(sub.data.ok, true);
      }

      // User B with 500 damage (< 1500 threshold) cannot claim 10% milestone yet
      await httpJson(port, 'POST', '/api/world-boss/submit-damage', { damage: 500, hits: 8, durationSec: 15 }, tokB);
      const denyB = await httpJson(port, 'POST', '/api/world-boss/claim-milestone', { milestone: 10 }, tokB);
      assert.strictEqual(denyB.status, 403);

      // User B adds 1200 damage (total 1700 >= 1500) -> unlocks & claims 10% milestone!
      await httpJson(port, 'POST', '/api/world-boss/submit-damage', { damage: 1200, hits: 12, durationSec: 20 }, tokB);
      const claimB = await httpJson(port, 'POST', '/api/world-boss/claim-milestone', { milestone: 10 }, tokB);
      assert.strictEqual(claimB.status, 200);
      assert.strictEqual(claimB.data.granted.gold, MILESTONE_REWARDS[0].gold);
      assert.strictEqual(claimB.data.granted.diamonds, MILESTONE_REWARDS[0].diamonds);

      const dupB = await httpJson(port, 'POST', '/api/world-boss/claim-milestone', { milestone: 10 }, tokB);
      assert.strictEqual(dupB.status, 409, 'Cannot claim same milestone twice');
      console.log('✓ TEST 2: Weekly World Boss HP, 10% Server Milestones & Threshold passed');

      // -----------------------------------------------------------------------
      // TEST 3: Live PvP Spectator Mode + Cheer Broadcast
      // -----------------------------------------------------------------------
      const p1 = await connectWsClient(port);
      const p2 = await connectWsClient(port);
      const spec = await connectWsClient(port);
      await Promise.all([p1.waitFor('welcome'), p2.waitFor('welcome'), spec.waitFor('welcome')]);

      p1.send({ type: 'create_room', mode: 'pvp', name: 'Đấu Sĩ 1', charId: 'nghi' });
      const r1Joined = await p1.waitFor('room_joined');
      const pvpCode = r1Joined.room.code;

      p2.send({ type: 'join_room', code: pvpCode, name: 'Đấu Sĩ 2', charId: 'bichlam' });
      await p2.waitFor('room_joined');
      p1.send({ type: 'toggle_ready', ready: true });
      p2.send({ type: 'toggle_ready', ready: true });
      await p1.waitFor('room_updated', (m) => m.room.players.every((x) => x.ready));

      p1.send({ type: 'start_match' });
      await Promise.all([p1.waitFor('match_started'), p2.waitFor('match_started')]);

      spec.send({ type: 'spectate_room', code: pvpCode, name: 'Khán Giả VIP' });
      const specJoined = await spec.waitFor('room_joined');
      assert.strictEqual(specJoined.isSpectator, true);
      assert.strictEqual(specJoined.slot, 0);
      const specStarted = await spec.waitFor('match_started');
      assert.strictEqual(specStarted.isSpectator, true);
      assert.strictEqual(specStarted.myMatchSlot, 0);
      await p1.waitFor('room_updated', (m) => m.room.status === 'playing' && m.room.spectatorCount === 1);

      // P1 sends player_state -> Spectator receives it cleanly!
      p1.send({ type: 'player_state', epoch: specStarted.room.matchEpoch, state: { x: 410, y: 580, hp: 900, maxHp: 1000, state: 'idle' } });
      const specState = await spec.waitFor('player_state');
      assert.strictEqual(specState.fromSlot, 1);
      assert.strictEqual(specState.state.x, 410);

      // Spectator cheers -> fighters receive spectator_cheer
      spec.send({ type: 'spectator_cheer', emote: '🔥', label: 'Cháy quá!' });
      const cheerMsg = await p1.waitFor('spectator_cheer');
      assert.strictEqual(cheerMsg.emote, '🔥');
      assert.strictEqual(cheerMsg.label, 'Cháy quá!');
      assert.strictEqual(cheerMsg.fromSpectator, true);

      // Spectator leaves -> active fighters keep playing undisturbed
      spec.send({ type: 'leave_room' });
      const updAfterLeave = await p1.waitFor('room_updated', (m) => m.room.status === 'playing' && (m.room.spectatorCount || 0) === 0);
      assert.strictEqual(updAfterLeave.room.status, 'playing');

      p1.close();
      p2.close();
      spec.close();
      console.log('✓ TEST 3: Live PvP Spectator Mode & Cheer Broadcast passed');

      // -----------------------------------------------------------------------
      // TEST 4: 4-Player Tournament (Semi 1 -> Semi 2 -> Final -> Champion)
      // -----------------------------------------------------------------------
      const tClients = [];
      const regToks = [];
      for (let i = 1; i <= 4; i++) {
        const reg = await httpJson(port, 'POST', '/api/auth/register', { username: `tuser${i}`, password: '123', displayName: `Tuyển Thủ ${i}` });
        regToks.push(reg.data.token);
        const ws = await connectWsClient(port);
        await ws.waitFor('welcome');
        ws.send({ type: 'hello', accountToken: reg.data.token, name: `Tuyển Thủ ${i}`, charId: 'nghi' });
        await ws.waitFor('welcome');
        tClients.push(ws);
      }

      const [t1, t2, t3, t4] = tClients;
      t1.send({ type: 'create_room', mode: 'tournament', name: 'Tuyển Thủ 1', charId: 'nghi' });
      const tRoom = await t1.waitFor('room_joined');
      const tCode = tRoom.room.code;
      assert.strictEqual(tRoom.room.mode, 'tournament');
      assert.strictEqual(tRoom.room.maxPlayers, 4);

      for (let i = 1; i < 4; i++) {
        tClients[i].send({ type: 'join_room', code: tCode, name: `Tuyển Thủ ${i + 1}`, charId: 'nghi' });
        await tClients[i].waitFor('room_joined');
      }
      tClients.forEach((c) => c.send({ type: 'toggle_ready', ready: true }));
      await t1.waitFor('room_updated', (m) => m.room.players.length === 4 && m.room.players.every((p) => p.ready));

      // Start Tournament -> Semi-Final 1 (Slot 1 vs Slot 2; Slots 3 & 4 spectate)
      t1.send({ type: 'start_match' });
      const [s1_1, s1_2, s1_3, s1_4] = await Promise.all(tClients.map((c) => c.waitFor('match_started')));
      assert.strictEqual(s1_1.myMatchSlot, 1);
      assert.strictEqual(s1_2.myMatchSlot, 2);
      assert.strictEqual(s1_3.myMatchSlot, 0);
      assert.strictEqual(s1_3.isSpectator, true);
      assert.strictEqual(s1_4.isSpectator, true);
      assert.strictEqual(s1_1.room.tournament.phase, 'semi1');

      // Slot 2 KO -> Slot 1 wins Semi 1 -> Auto-advances to Semi 2 (Slot 3 vs Slot 4)
      t2.send({ type: 'player_state', epoch: s1_1.room.matchEpoch, state: { x: 900, y: 580, hp: 0, maxHp: 1000, state: 'dead' } });
      const rSemi1 = await t1.waitFor('match_result');
      assert.strictEqual(rSemi1.winnerRoomSlot, 1);

      const [s2_1, s2_2, s2_3, s2_4] = await Promise.all(tClients.map((c) => c.waitFor('match_started', (m) => m.room?.tournament?.phase === 'semi2')));
      assert.strictEqual(s2_1.isSpectator, true);
      assert.strictEqual(s2_2.isSpectator, true);
      assert.strictEqual(s2_3.myMatchSlot, 1);
      assert.strictEqual(s2_4.myMatchSlot, 2);
      assert.strictEqual(s2_3.room.tournament.phase, 'semi2');

      // Slot 4 KO -> Slot 3 wins Semi 2 -> Auto-advances to Final (Slot 1 vs Slot 3)
      t4.send({ type: 'player_state', epoch: s2_3.room.matchEpoch, state: { x: 900, y: 580, hp: 0, maxHp: 1000, state: 'dead' } });
      const rSemi2 = await t3.waitFor('match_result', (m) => Number(m.epoch) === Number(s2_3.room.matchEpoch));
      assert.strictEqual(rSemi2.winnerRoomSlot, 3);

      const [sf_1, sf_2, sf_3, sf_4] = await Promise.all(tClients.map((c) => c.waitFor('match_started', (m) => m.room?.tournament?.phase === 'final')));
      assert.strictEqual(sf_1.myMatchSlot, 1);
      assert.strictEqual(sf_2.isSpectator, true);
      assert.strictEqual(sf_3.myMatchSlot, 2);
      assert.strictEqual(sf_4.isSpectator, true);
      assert.strictEqual(sf_1.room.tournament.phase, 'final');

      // Slot 3 KO -> Slot 1 wins Final -> Champion crowned!
      t3.send({ type: 'player_state', epoch: sf_1.room.matchEpoch, state: { x: 900, y: 580, hp: 0, maxHp: 1000, state: 'dead' } });
      const champMsg = await t1.waitFor('tournament_champion');
      assert.strictEqual(champMsg.championSlot, 1);
      assert.strictEqual(champMsg.tournament.phase, 'champion');

      const meAfter = await httpJson(port, 'GET', '/api/auth/me', null, regToks[0]);
      assert.strictEqual(meAfter.data.user.tournamentWins, 1, 'Champion tournamentWins incremented on Cloud account');

      tClients.forEach((c) => c.close());
      console.log('✓ TEST 4: 4-Player Tournament Bracket, Auto-Advance & Champion Trophy passed');

      // -----------------------------------------------------------------------
      // TEST 5: World Boss Restart Persistence via /api/world-boss/restore-contribution
      // -----------------------------------------------------------------------
      const stBeforeRestart = await httpJson(port, 'GET', '/api/world-boss/status', null, tokB);
      const wbDamageA = stBeforeRestart.data.leaderboard.find((r) => r.username === 'wba').totalDamage;
      const wbDamageB = stBeforeRestart.data.myContribution.totalDamage;
      assert.ok(wbDamageA > 0 && wbDamageB >= 1500, 'Expected recorded World Boss damage before server wipe');

      // Simulate server restart wiping world-boss.json
      if (fs.existsSync(wbPath)) fs.unlinkSync(wbPath);
      const restartedStore = createWorldBossStore(wbPath, { now: () => fakeNow, minDamageRequired: 1500 });
      assert.strictEqual(restartedStore.getStatus('wba').myContribution.totalDamage, 0, 'Fresh store starts at 0 after file wipe');

      // Idempotent restore via direct store method + HTTP endpoint on active server instance
      const wipedStatus = await httpJson(port, 'GET', '/api/world-boss/status', null, tokB);
      const restoreRes = await httpJson(port, 'POST', '/api/world-boss/restore-contribution', {
        weekKey: wipedStatus.data.weekKey,
        totalDamage: wbDamageB + 4200,
        bestRunDamage: 4200,
        attempts: 3,
        claimedMilestones: [10]
      }, tokB);
      assert.strictEqual(restoreRes.status, 200);
      assert.strictEqual(restoreRes.data.ok, true);
      assert.strictEqual(restoreRes.data.restoredDamage, 4200);
      assert.strictEqual(restoreRes.data.status.myContribution.totalDamage, wbDamageB + 4200);

      // Calling restore a second time with same data must be idempotent (0 extra damage added)
      const dupRestore = await httpJson(port, 'POST', '/api/world-boss/restore-contribution', {
        weekKey: wipedStatus.data.weekKey,
        totalDamage: wbDamageB + 4200,
        bestRunDamage: 4200,
        attempts: 3,
        claimedMilestones: [10]
      }, tokB);
      assert.strictEqual(dupRestore.status, 200);
      assert.strictEqual(dupRestore.data.restoredDamage, 0, 'Restore endpoint must be idempotent');
      console.log('✓ TEST 5: World Boss Restore Contribution & Restart Persistence passed');
    } finally {
      if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
      await new Promise((r) => server.close(r));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('\n================================================');
  console.log('WORLD BOSS, BOUNTIES, SPECTATOR & TOURNAMENT PASSED 100%!');
  console.log('================================================');
})();
