const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const saveRules = require('./js/data/saveRules');
const storyMeta = require('./js/world/story');
const { catalog: giftCatalog, giftAdminAuthorized, listGiftCodes, redeemGiftCode, updateGiftCodes } = require('./server-gifts');
const { newContactTracker, rememberPose, rememberProjectile, validateContact, resolvePvpHitAck, getAuthoritativeMaxHp, newCoopState, recordCoopCombatAction, reconcileCoopEnemies, evaluateCoopVictory } = require('./server-pvp');
const { createWorldBossStore } = require('./server-world-boss');

const PORT = Number(process.env.PORT) || 3000;
const EXPLICIT_HOST = process.env.HOST ? String(process.env.HOST).trim() : '';
const HOST = EXPLICIT_HOST || '0.0.0.0';
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.zip': 'application/zip'
};

// ============================================================================
// RFC 6455 WEBSOCKET FRAMING (PURE NODE.JS, ZERO EXTERNAL DEPENDENCIES)
// ============================================================================
function encodeWsFrame(payload, opcode = 0x1) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload || ''), 'utf8');
  const len = data.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeUInt32BE(0, 2);
    header.writeUInt32BE(len, 6);
  }
  return Buffer.concat([header, data]);
}

const MAX_WS_PAYLOAD_BYTES = 65536;
const MAX_WS_RECV_BUF_BYTES = 131072;

function sanitizeDisplayText(raw, fallback = '', maxLen = 24) {
  const cleaned = String(raw == null ? '' : raw)
    .replace(/[\x00-\x1f\x7f<>]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function decodeWsFrames(buffer, maxPayload = MAX_WS_PAYLOAD_BYTES) {
  const frames = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const firstByte = buffer[offset];
    const secondByte = buffer[offset + 1];
    const opcode = firstByte & 0x0f;
    const isMasked = (secondByte & 0x80) !== 0;
    let payloadLen = secondByte & 0x7f;
    let cursor = offset + 2;

    if (payloadLen === 126) {
      if (cursor + 2 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(cursor);
      cursor += 2;
    } else if (payloadLen === 127) {
      if (cursor + 8 > buffer.length) break;
      const hi = buffer.readUInt32BE(cursor);
      const lo = buffer.readUInt32BE(cursor + 4);
      payloadLen = hi * 4294967296 + lo;
      cursor += 8;
    }

    if (!Number.isFinite(payloadLen) || payloadLen < 0 || payloadLen > maxPayload) {
      return { frames: [], remaining: Buffer.alloc(0), error: 'PAYLOAD_TOO_LARGE' };
    }

    const maskLen = isMasked ? 4 : 0;
    if (cursor + maskLen + payloadLen > buffer.length) break;

    let payload;
    if (isMasked) {
      const mask = buffer.subarray(cursor, cursor + 4);
      cursor += 4;
      payload = Buffer.alloc(payloadLen);
      for (let i = 0; i < payloadLen; i++) {
        payload[i] = buffer[cursor + i] ^ mask[i % 4];
      }
    } else {
      payload = Buffer.from(buffer.subarray(cursor, cursor + payloadLen));
    }

    offset = cursor + payloadLen;
    frames.push({ opcode, payload });
  }

  return {
    frames,
    remaining: buffer.subarray(offset)
  };
}

// ============================================================================
// SERVER TẠO PHÒNG, TÀI KHOẢN CLOUD SAVE & RELAY MULTIPLAYER (1V1 PVP & 2P CO-OP)
// ============================================================================
const AUTH_SECRET = process.env.VOV_AUTH_SECRET || crypto.createHash('sha256').update(__dirname + '_vovinam_auth_v5').digest('hex');

function normalizeUsername(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function createAuthHelpers(accountsFilePath) {
  let cache = null;
  const giftCodes = Object.create(null);

  function loadAccounts() {
    if (cache) return cache;
    try {
      if (fs.existsSync(accountsFilePath)) {
        const parsed = JSON.parse(fs.readFileSync(accountsFilePath, 'utf8'));
        if (parsed && typeof parsed === 'object') {
          cache = parsed;
          Object.assign(giftCodes, cache['@giftCodes']);
          delete cache['@giftCodes'];
          return cache;
        }
      }
    } catch (_) {}
    cache = {};
    return cache;
  }

  function flushAccounts(atomic = false) {
    if (!cache) return;
    try {
      fs.mkdirSync(path.dirname(accountsFilePath), { recursive: true });
      const target = atomic ? accountsFilePath + '.tmp' : accountsFilePath;
      const data = Object.keys(giftCodes).length ? { ...cache, '@giftCodes': giftCodes } : cache;
      fs.writeFileSync(target, JSON.stringify(data, null, 2), 'utf8');
      if (atomic) fs.renameSync(target, accountsFilePath);
    } catch (error) {
      if (atomic) throw error;
    }
  }

  function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
    const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
    return `${salt}:${hash}`;
  }

  function verifyPassword(password, stored) {
    if (!stored || !stored.includes(':')) return false;
    const [salt, expectedHex] = stored.split(':');
    const actual = crypto.scryptSync(String(password), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  }

  function signToken(username) {
    const payload = Buffer.from(JSON.stringify({ u: username, iat: Date.now() }), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  function verifyToken(token) {
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const [payload, sig] = token.split('.');
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    try {
      return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch (_) {
      return null;
    }
  }

  function sanitizePublicUser(acc) {
    const sv = (acc && acc.save && typeof acc.save === 'object') ? acc.save : {};
    return {
      username: acc.username,
      displayName: acc.displayName || acc.username,
      pvpWins: Number(acc.pvpWins || 0),
      pvpMatches: Number(acc.pvpMatches || 0),
      tournamentWins: Number(acc.tournamentWins || 0),
      currentStage: Number(sv.currentStage || 1),
      gold: Number(sv.gold || 0),
      diamonds: Number(sv.diamonds || 0),
      unlockedCount: Array.isArray(sv.unlockedCharacters) ? sv.unlockedCharacters.length : 1,
      completedCount: Array.isArray(sv.completedStages) ? sv.completedStages.length : 0,
      updatedAt: acc.updatedAt || acc.createdAt
    };
  }

  function computeSaveScore(save) {
    if (!save || typeof save !== 'object') return -1;
    const stages = Array.isArray(save.completedStages) ? save.completedStages.length : 0;
    const chars = Array.isArray(save.unlockedCharacters) ? save.unlockedCharacters.length : 0;
    const purchases = Array.isArray(save.shopPurchases) ? save.shopPurchases.length : 0;
    const endings = Array.isArray(save.endings) ? save.endings.length : 0;
    const curStage = Number(save.currentStage || 1);
    const gold = Number(save.gold || 0);
    const diamonds = Number(save.diamonds || 0);
    const tickets = Number(save.bannerTickets || 0);
    return stages * 10000 + curStage * 1000 + chars * 500 + purchases * 250 + endings * 200 + tickets * 500 + diamonds * 20 + gold;
  }

  return { loadAccounts, flushAccounts, giftCodes, hashPassword, verifyPassword, signToken, verifyToken, sanitizePublicUser, computeSaveScore };
}

function readJsonBody(req, maxBytes = 128 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (_) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(obj));
}

function createOnlineServer(rootDir = __dirname, options = {}) {
  const rooms = new Map();
  const clients = new Map();
  const disconnectedSessions = new Map();
  let nextClientId = 1;
  let lastLobbyRoomsSig = '';
  let lastPlayersSig = '';
  const dataDir = process.env.VOV_DATA_DIR || path.join(rootDir, 'data');
  const accountsFile = options.accountsFile || path.join(dataDir, 'accounts.json');
  const auth = createAuthHelpers(accountsFile);
  const worldBoss = createWorldBossStore(
    options.worldBossFile || path.join(path.dirname(accountsFile), 'world-boss.json'),
    { now: options.worldBossNow, minDamageRequired: options.worldBossMinDamage }
  );
  const giftAdminKey = options.giftAdminKey ?? process.env.VOV_GIFT_ADMIN_KEY;
  const pvpRoundMs = options.pvpRoundMs ?? 99000;
  const tournamentAdvanceMs = options.tournamentAdvanceMs ?? 4000;
  const reconnectGraceMs = options.reconnectGraceMs ?? 15000;
  const lastCampaignStage = saveRules.lastCampaignStage;
  const knownCharacters = new Set([...giftCatalog.characters.map(([id]) => id), 'danhthuan', 'daotu']);
  const knownPurchases = new Set([
    ...giftCatalog.characters.map(([id]) => id),
    ...giftCatalog.skins.flatMap(([key]) => [key, key.split('_').at(-1)]),
    'skin_hoanganh_sonphu', 'sonphu',
    'skin_dinhan_bachhac', 'bachhac',
    'skin_dunghai_truongbach', 'truongbach',
    'skin_giangmanh_macy', 'macy',
    'skin_danhthuan_thudam', 'thudam',
    'skin_daotu_cyberpunk', 'cyberpunk',
    'skin_dinhan_loigiap', 'loigiap'
  ]);
  const knownEndings = new Set(storyMeta.endings.map(ending => ending.id));

  function validateCloudSave(save) {
    if (!save || typeof save !== 'object' || Array.isArray(save)) throw new Error('Dữ liệu lưu không hợp lệ.');
    const limits = { version: [1, saveRules.version], currentStage: [1, lastCampaignStage],
      gold: [0, saveRules.currencyLimit], diamonds: [0, saveRules.currencyLimit],
      bannerTickets: [0, saveRules.bannerTicketLimit || 99999], skinBannerRolls: [0, saveRules.bannerPity - 1] };
    for (const [key, [min, max]] of Object.entries(limits)) {
      if (Object.hasOwn(save, key) && (!Number.isInteger(save[key]) || save[key] < min || save[key] > max)) {
        throw new Error(`Giá trị ${key} không hợp lệ.`);
      }
    }
    if (Object.hasOwn(save, 'completedStages') && (!Array.isArray(save.completedStages) ||
        save.completedStages.length > lastCampaignStage || new Set(save.completedStages).size !== save.completedStages.length ||
        save.completedStages.some(stage => !Number.isInteger(stage) || stage < 1 || stage > lastCampaignStage))) {
      throw new Error('Danh sách màn đã hoàn thành không hợp lệ.');
    }
    const allowedIds = { unlockedCharacters: knownCharacters, shopPurchases: knownPurchases, endings: knownEndings };
    for (const [key, allowed] of Object.entries(allowedIds)) {
      if (!Object.hasOwn(save, key)) continue;
      if (!Array.isArray(save[key]) || save[key].some(value => typeof value !== 'string')) throw new Error(`Danh sách ${key} không hợp lệ.`);
      save[key] = [...new Set(save[key].filter((id) => {
        if (allowed.has(id)) return true;
        if (key === 'shopPurchases') {
          const skinMatch = /^skin_([a-z0-9]+)_[a-z0-9_]+$/.exec(id);
          if (skinMatch && knownCharacters.has(skinMatch[1])) return true;
        }
        return false;
      }))];
    }
    if (save.currentStage > 1) {
      const completed = new Set(save.completedStages || []);
      let unlocked = 1;
      while (completed.has(unlocked) && storyMeta.mainOrder[unlocked]?.next) unlocked = storyMeta.mainOrder[unlocked].next;
      if (save.currentStage > unlocked) save.currentStage = unlocked;
    }
    if (Object.hasOwn(save, 'raidMaterials') && save.raidMaterials && typeof save.raidMaterials === 'object' && !Array.isArray(save.raidMaterials)) {
      for (const [matKey, matVal] of Object.entries(save.raidMaterials)) {
        if (!Number.isInteger(matVal) || matVal < 0 || matVal > 999999) {
          save.raidMaterials[matKey] = Math.max(0, Math.min(999999, Math.round(Number(matVal) || 0)));
        }
      }
    }
    if (Object.hasOwn(save, 'economySeq')) {
      save.economySeq = Math.max(0, Math.min(1e9, Math.round(Number(save.economySeq) || 0)));
    }
    if (Object.hasOwn(save, 'economyUpdatedAt')) {
      save.economyUpdatedAt = Math.max(0, Math.min(9e15, Math.round(Number(save.economyUpdatedAt) || 0)));
    }
    if (Object.hasOwn(save, 'worldBossContribution') && save.worldBossContribution && typeof save.worldBossContribution === 'object' && !Array.isArray(save.worldBossContribution)) {
      const cleanedWb = {};
      for (const [wk, entry] of Object.entries(save.worldBossContribution).slice(-6)) {
        if (typeof wk !== 'string' || wk.length > 24 || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const claimedArr = Array.isArray(entry.claimedMilestones)
          ? [...new Set(entry.claimedMilestones.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 10 && n <= 100 && n % 10 === 0))]
          : [];
        cleanedWb[wk] = {
          totalDamage: Math.max(0, Math.min(1e8, Math.round(Number(entry.totalDamage) || 0))),
          bestRunDamage: Math.max(0, Math.min(120000, Math.round(Number(entry.bestRunDamage) || 0))),
          attempts: Math.max(0, Math.min(500, Math.round(Number(entry.attempts) || 0))),
          claimedMilestones: claimedArr
        };
      }
      save.worldBossContribution = cleanedWb;
    }
    return save;
  }

  function getFighterMatchSlot(room, client) {
    if (!room || !client || client.isSpectator) return 0;
    if (room.mode === 'tournament') {
      const idx = Array.isArray(room.activeMatchSlots) ? room.activeMatchSlots.indexOf(client.slot) : -1;
      return idx >= 0 ? idx + 1 : 0;
    }
    return Number(client.slot) || 0;
  }

  function serializeTournament(room) {
    const t = room && room.tournament;
    if (!t) return null;
    const findName = (slotNum) => {
      const p = room.players.find((x) => x.slot === slotNum);
      return p ? p.name : (slotNum ? `Võ Sĩ ${slotNum}` : null);
    };
    return {
      phase: t.phase,
      activeMatchSlots: Array.isArray(room.activeMatchSlots) ? [...room.activeMatchSlots] : null,
      championSlot: t.championSlot || null,
      championName: t.championSlot ? findName(t.championSlot) : (t.championName || null),
      semi1: { ...t.semi1, p1Name: findName(t.semi1.p1Slot), p2Name: findName(t.semi1.p2Slot), winnerName: findName(t.semi1.winnerSlot) },
      semi2: { ...t.semi2, p1Name: findName(t.semi2.p1Slot), p2Name: findName(t.semi2.p2Slot), winnerName: findName(t.semi2.winnerSlot) },
      final: { ...t.final, p1Name: findName(t.final.p1Slot), p2Name: findName(t.final.p2Slot), winnerName: findName(t.final.winnerSlot) }
    };
  }

  function sendMatchEventToRoom(room, eventType = 'match_started') {
    const serialized = serializeRoom(room);
    for (const p of room.players) {
      const myMatchSlot = getFighterMatchSlot(room, p);
      sendWs(p, {
        type: eventType,
        room: serialized,
        myMatchSlot,
        isSpectator: room.mode === 'tournament' && myMatchSlot === 0
      });
    }
    for (const s of (room.spectators || [])) {
      sendWs(s, { type: eventType, room: serialized, myMatchSlot: 0, isSpectator: true });
    }
  }

  function beginTournamentBracket(room, phase, slotA, slotB) {
    if (!room || room.mode !== 'tournament' || !room.tournament) return;
    clearTimeout(room.tournamentTimer);
    room.tournamentTimer = null;
    room.tournament.phase = phase;
    room.activeMatchSlots = [slotA, slotB];
    room.scores = { p1: 0, p2: 0 };
    beginRound(room);
    sendMatchEventToRoom(room, 'match_started');
    broadcastRoomsToLobby();
    broadcastOnlinePlayers();
  }

  function finishPvpRound(room, winnerSlot, reason = 'ko') {
    if (!room || room.status !== 'playing') return;
    clearTimeout(room.roundTimer);
    room.roundTimer = null;
    room.status = 'round_over';
    room.scores[winnerSlot === 1 ? 'p1' : 'p2']++;
    const accounts = auth.loadAccounts();
    const [first, second] = room.roundAccounts || [];
    if (first && second && first !== second && Object.hasOwn(accounts, first) && Object.hasOwn(accounts, second)) {
      for (const [index, username] of [first, second].entries()) {
        const account = accounts[username];
        account.pvpMatches = Number(account.pvpMatches || 0) + 1;
        if (index + 1 === winnerSlot) account.pvpWins = Number(account.pvpWins || 0) + 1;
      }
      auth.flushAccounts();
    }

    if (room.mode === 'tournament' && room.tournament && Array.isArray(room.activeMatchSlots)) {
      const t = room.tournament;
      const wRoomSlot = room.activeMatchSlots[winnerSlot - 1] || null;
      const wPlayer = room.players.find((p) => p.slot === wRoomSlot);
      if (t.phase === 'semi1') {
        t.semi1.winnerSlot = wRoomSlot;
        t.final.p1Slot = wRoomSlot;
        t.phase = 'between_semi2';
      } else if (t.phase === 'semi2') {
        t.semi2.winnerSlot = wRoomSlot;
        t.final.p2Slot = wRoomSlot;
        t.phase = 'between_final';
      } else if (t.phase === 'final') {
        t.final.winnerSlot = wRoomSlot;
        t.phase = 'champion';
        t.championSlot = wRoomSlot;
        t.championName = wPlayer ? wPlayer.name : null;
        if (wPlayer && wPlayer.accountUsername && Object.hasOwn(accounts, wPlayer.accountUsername)) {
          accounts[wPlayer.accountUsername].tournamentWins = Number(accounts[wPlayer.accountUsername].tournamentWins || 0) + 1;
          auth.flushAccounts();
        }
      }

      broadcastRoom(room, {
        type: 'match_result',
        winnerSlot,
        winnerRoomSlot: wRoomSlot,
        winnerName: wPlayer ? wPlayer.name : null,
        reason,
        scores: { ...room.scores },
        tournament: serializeTournament(room),
        epoch: room.matchEpoch
      });

      if (t.phase === 'between_semi2') {
        room.tournamentTimer = setTimeout(() => {
          if (rooms.get(room.code) !== room || room.players.length < 4) return;
          beginTournamentBracket(room, 'semi2', t.semi2.p1Slot, t.semi2.p2Slot);
        }, tournamentAdvanceMs);
        room.tournamentTimer.unref();
      } else if (t.phase === 'between_final') {
        room.tournamentTimer = setTimeout(() => {
          if (rooms.get(room.code) !== room || room.players.length < 4) return;
          beginTournamentBracket(room, 'final', t.final.p1Slot, t.final.p2Slot);
        }, tournamentAdvanceMs);
        room.tournamentTimer.unref();
      } else if (t.phase === 'champion') {
        broadcastRoom(room, {
          type: 'tournament_champion',
          championSlot: t.championSlot,
          championName: t.championName,
          tournament: serializeTournament(room),
          room: serializeRoom(room)
        });
      }
      return;
    }

    broadcastRoom(room, { type: 'match_result', winnerSlot, reason, scores: { ...room.scores }, epoch: room.matchEpoch });
  }

  function finalizeCoopStage(room, result, req = {}) {
    if (!room || room.status !== 'playing') return;
    if (room.coopState && room.coopState.ended) return;
    if (room.coopState) {
      room.coopState.ended = true;
      room.coopState.victoryReq = null;
    }
    room.status = 'round_over';
    const wantsVictory = result === 'victory';
    const authTimeSec = room.coopState && room.coopState.startedAt
      ? Math.max(1, Math.round((Date.now() - room.coopState.startedAt) / 1000))
      : 1;
    const authRank = wantsVictory
      ? (authTimeSec <= 90 ? 'S' : (authTimeSec <= 150 ? 'A' : (authTimeSec <= 240 ? 'B' : 'C')))
      : null;
    broadcastRoom(room, {
      type: 'coop_stage_ended',
      epoch: room.matchEpoch,
      result: wantsVictory ? 'victory' : 'defeat',
      fromSlot: req.fromSlot || 1,
      raidId: room.raidId || req.raidId || null,
      diffId: room.diffId || req.diffId || 'normal',
      timeSec: authTimeSec,
      rank: authRank
    });
  }

  function beginRound(room) {
    room.status = 'playing';
    room.latestHp = {};
    const activeSlotsPre = (room.mode === 'tournament' && Array.isArray(room.activeMatchSlots))
      ? room.activeMatchSlots
      : [1, 2];
    const p1Pre = room.players.find((p) => p.slot === activeSlotsPre[0]);
    const p2Pre = room.players.find((p) => p.slot === activeSlotsPre[1]);
    const maxHp1 = getAuthoritativeMaxHp(p1Pre?.charId);
    const maxHp2 = getAuthoritativeMaxHp(p2Pre?.charId);
    room.authHp = {
      1: { hp: maxHp1, maxHp: maxHp1, healWindowStart: 0, healWindowUsed: 0, totalHealed: 0, lastAckSeq: 0, lastStateSeq: 0 },
      2: { hp: maxHp2, maxHp: maxHp2, healWindowStart: 0, healWindowUsed: 0, totalHealed: 0, lastAckSeq: 0, lastStateSeq: 0 }
    };
    room.latestHp[1] = { hp: maxHp1, maxHp: maxHp1 };
    room.latestHp[2] = { hp: maxHp2, maxHp: maxHp2 };
    room.coopState = newCoopState(options.coopLedger);
    room.pendingPvpHits = new Map();
    if (room.disconnectedHolds) {
      for (const hold of room.disconnectedHolds.values()) {
        if (hold && hold.timer) clearTimeout(hold.timer);
      }
      room.disconnectedHolds.clear();
    } else {
      room.disconnectedHolds = new Map();
    }
    room.matchEpoch = (room.matchEpoch || 1) + 1;
    if (room.mode !== 'pvp' && room.mode !== 'tournament') return;
    room.pvpContacts = newContactTracker();
    const activeSlots = (room.mode === 'tournament' && Array.isArray(room.activeMatchSlots))
      ? room.activeMatchSlots
      : [1, 2];
    const f1 = room.players.find((p) => p.slot === activeSlots[0]);
    const f2 = room.players.find((p) => p.slot === activeSlots[1]);
    room.roundAccounts = [f1?.accountUsername || null, f2?.accountUsername || null];
    room.roundTimer = setTimeout(() => {
      if (room.status !== 'playing' || !f1 || !f2) return;
      const ratio = (slot) => {
        const snapshot = room.latestHp[slot];
        return snapshot?.hp === 0 ? 0 : (snapshot?.maxHp ? snapshot.hp / snapshot.maxHp : 1);
      };
      finishPvpRound(room, ratio(1) >= ratio(2) ? 1 : 2, 'timeout');
    }, pvpRoundMs);
    room.roundTimer.unref();
  }

  function sendWs(client, dataObj) {
    if (!client || !client.socket || client.socket.destroyed) return;
    try {
      const json = typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj);
      client.socket.write(encodeWsFrame(json, 0x1));
    } catch (_) {}
  }

  function serializeRoom(room) {
    if (!room) return null;
    return {
      code: room.code,
      roomName: room.roomName || `Võ Đài #${room.code}`,
      mode: room.mode,
      stageId: room.stageId,
      raidId: room.raidId || null,
      diffId: room.diffId || 'normal',
      isPrivate: !!room.isPrivate,
      hasPassword: Boolean(room.password),
      isQuickMatch: !!room.isQuickMatch,
      quickMatched: !!room.quickMatched,
      status: room.status,
      maxPlayers: room.mode === 'tournament' ? 4 : 2,
      scores: { p1: room.scores.p1, p2: room.scores.p2 },
      players: room.players.map((p) => ({
        id: p.id,
        slot: p.slot,
        name: p.name,
        charId: p.charId,
        skinId: p.skinId,
        allyId: p.allyId || 'auto',
        ready: !!p.ready
      })),
      spectators: (room.spectators || []).map((s) => ({
        id: s.id,
        name: s.name || 'Khán giả'
      })),
      spectatorCount: (room.spectators || []).length,
      activeMatchSlots: room.activeMatchSlots ? [...room.activeMatchSlots] : null,
      tournament: room.mode === 'tournament' ? serializeTournament(room) : null,
      matchEpoch: room.matchEpoch || 1
    };
  }

  function getPublicRoomsList() {
    const out = [];
    for (const room of rooms.values()) {
      out.push({
        code: room.code,
        roomName: room.roomName || `Võ Đài #${room.code}`,
        mode: room.mode,
        stageId: room.stageId,
        raidId: room.raidId || null,
        diffId: room.diffId || 'normal',
        isPrivate: !!room.isPrivate,
        hasPassword: Boolean(room.password),
        status: room.status,
        playerCount: room.players.length,
        maxPlayers: room.mode === 'tournament' ? 4 : 2,
        spectatorCount: (room.spectators || []).length,
        canSpectate: room.mode === 'pvp' || room.mode === 'tournament',
        hostName: room.players[0] ? room.players[0].name : 'Võ Sĩ'
      });
    }
    return out;
  }

  function getOnlinePlayersList() {
    const out = [];
    for (const c of clients.values()) {
      const r = c.roomCode ? rooms.get(c.roomCode) : null;
      out.push({
        id: c.id,
        accountUsername: c.accountUsername || null,
        name: c.name || 'Võ Sĩ',
        charId: c.charId || 'nghi',
        skinId: c.skinId || 'default',
        allyId: c.allyId || 'auto',
        status: c.roomCode ? (c.isSpectator ? 'spectating' : 'in_room') : (c.isSearching ? 'searching' : 'lobby'),
        roomCode: c.roomCode || null,
        canSpectate: !!(r && (r.mode === 'pvp' || r.mode === 'tournament'))
      });
    }
    return out;
  }

  function broadcastOnlinePlayers(force = false) {
    const list = getOnlinePlayersList();
    const json = JSON.stringify({ type: 'online_players', players: list });
    if (!force && json === lastPlayersSig) return;
    lastPlayersSig = json;
    const frame = encodeWsFrame(json, 0x1);
    for (const c of clients.values()) {
      if (!c || !c.socket || c.socket.destroyed) continue;
      try { c.socket.write(frame); } catch (_) {}
    }
  }

  function broadcastRoomsToLobby(force = false) {
    const list = getPublicRoomsList();
    const json = JSON.stringify({ type: 'rooms_list', rooms: list });
    if (!force && json === lastLobbyRoomsSig) return;
    lastLobbyRoomsSig = json;
    const frame = encodeWsFrame(json, 0x1);
    for (const c of clients.values()) {
      if (!c.roomCode && c.socket && !c.socket.destroyed) {
        try { c.socket.write(frame); } catch (_) {}
      }
    }
  }

  function broadcastRoom(room, payload, excludeId = null) {
    if (!room) return;
    const isVolatile = !!(payload && (payload.type === 'player_state' || payload.type === 'coop_enemies_sync'));
    const json = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const frame = encodeWsFrame(json, 0x1);
    const targets = [...room.players, ...(room.spectators || [])];
    for (const p of targets) {
      if (excludeId !== null && p.id === excludeId) continue;
      if (!p || !p.socket || p.socket.destroyed) continue;
      if (isVolatile && (p.socket.writableLength || 0) > 32768) continue;
      try { p.socket.write(frame); } catch (_) {}
    }
  }

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!rooms.has(code)) return code;
    }
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function finalizePlayerRemoval(room, oldCode, clientId, reason = 'left') {
    if (!room) return;
    clearTimeout(room.roundTimer);
    room.roundTimer = null;
    clearTimeout(room.tournamentTimer);
    room.tournamentTimer = null;
    room.players = room.players.filter((p) => p.id !== clientId);
    if (room.players.length === 0) {
      if (room.disconnectedHolds) {
        for (const hold of room.disconnectedHolds.values()) {
          if (hold && hold.timer) clearTimeout(hold.timer);
        }
        room.disconnectedHolds.clear();
      }
      for (const spec of (room.spectators || [])) {
        spec.roomCode = null;
        spec.isSpectator = false;
        sendWs(spec, { type: 'spectate_ended', reason: 'room_closed' });
      }
      rooms.delete(oldCode);
    } else {
      room.status = 'waiting';
      room.matchEpoch++;
      room.quickMatched = false;
      room.tournament = null;
      room.activeMatchSlots = null;
      room.players.forEach((p, idx) => {
        p.slot = idx + 1;
        p.rematchReady = false;
      });
      broadcastRoom(room, {
        type: 'peer_left',
        reason,
        room: serializeRoom(room)
      });
      broadcastRoom(room, {
        type: 'room_updated',
        room: serializeRoom(room)
      });
    }
    broadcastRoomsToLobby();
  }

  function leaveCurrentRoom(client, reason = 'left') {
    if (!client || !client.roomCode) return;
    const room = rooms.get(client.roomCode);
    const oldCode = client.roomCode;
    const wasSpectator = !!client.isSpectator;
    const prevSlot = client.slot;
    const prevFighterSlot = room ? getFighterMatchSlot(room, client) : 0;

    if (wasSpectator) {
      client.roomCode = null;
      client.slot = 0;
      client.ready = false;
      client.rematchReady = false;
      client.isSpectator = false;
      if (!room) return;
      room.spectators = (room.spectators || []).filter((s) => s.id !== client.id);
      broadcastRoom(room, { type: 'room_updated', room: serializeRoom(room) });
      broadcastRoomsToLobby();
      return;
    }

    // Mất kết nối tạm thời giữa hiệp đang chơi: giữ slot trong thời gian chờ reconnectGraceMs để người chơi nối lại trọn vẹn hiệp đấu
    if (reason === 'disconnect' && room && room.status === 'playing' && client.sessionToken && room.players.length >= 2 && reconnectGraceMs > 0) {
      room.disconnectedHolds = room.disconnectedHolds || new Map();
      client._disconnected = true;
      const token = client.sessionToken;
      const holdEpoch = room.matchEpoch;
      const holdEntry = {
        token,
        clientId: client.id,
        roomCode: oldCode,
        slot: prevSlot,
        fighterSlot: prevFighterSlot,
        matchEpoch: holdEpoch,
        name: client.name,
        charId: client.charId,
        skinId: client.skinId,
        allyId: client.allyId,
        accountUsername: client.accountUsername || null,
        expiresAt: Date.now() + reconnectGraceMs,
        timer: null
      };
      holdEntry.timer = setTimeout(() => {
        if (!room.disconnectedHolds || room.disconnectedHolds.get(token) !== holdEntry) return;
        room.disconnectedHolds.delete(token);
        disconnectedSessions.delete(token);
        if (rooms.get(oldCode) !== room) return;
        if (room.status === 'playing' && room.matchEpoch === holdEpoch && (room.mode === 'pvp' || room.mode === 'tournament') && (prevFighterSlot === 1 || prevFighterSlot === 2)) {
          finishPvpRound(room, prevFighterSlot === 1 ? 2 : 1, 'disconnect');
        }
        finalizePlayerRemoval(room, oldCode, holdEntry.clientId, 'disconnect');
      }, reconnectGraceMs);
      if (typeof holdEntry.timer.unref === 'function') holdEntry.timer.unref();
      room.disconnectedHolds.set(token, holdEntry);
      broadcastRoom(room, {
        type: 'peer_disconnected',
        slot: prevSlot,
        name: client.name,
        graceMs: reconnectGraceMs,
        reason: 'disconnect',
        epoch: room.matchEpoch
      }, client.id);
      return;
    }

    // Chủ động rời trận hoặc timeout giữa hiệp PvP đang đấu -> xử thắng forfeit/timeout duy nhất 1 lần trước khi dọn phòng
    if (room && room.status === 'playing' && (room.mode === 'pvp' || room.mode === 'tournament') && (prevFighterSlot === 1 || prevFighterSlot === 2)) {
      const endReason = reason === 'left' ? 'forfeit' : (reason === 'timeout' ? 'timeout' : 'disconnect');
      finishPvpRound(room, prevFighterSlot === 1 ? 2 : 1, endReason);
    }

    client.roomCode = null;
    client.slot = 0;
    client.ready = false;
    client.rematchReady = false;
    client.isSpectator = false;
    if (!room) return;
    finalizePlayerRemoval(room, oldCode, client.id, reason);
  }

  function isCharAllowedForPvp(client, charId) {
    if (!client || !client.accountUsername) return true;
    const accs = auth.loadAccounts();
    const acc = accs[client.accountUsername];
    if (!acc || !acc.save || !Array.isArray(acc.save.unlockedCharacters)) return true;
    const cid = String(charId || 'nghi').trim();
    if (cid === 'nghi') return true;
    return acc.save.unlockedCharacters.includes(cid);
  }

  function isSkinAllowedForAccount(client, charId, skinId) {
    const sid = String(skinId || 'default').trim();
    if (!sid || sid === 'default' || sid === 'vovinam') return true;
    if (!client || !client.accountUsername) return true;
    const accs = auth.loadAccounts();
    const acc = accs[client.accountUsername];
    if (!acc || !acc.save) return false;
    const cid = String(charId || 'nghi').trim();
    const purchases = Array.isArray(acc.save.shopPurchases) ? acc.save.shopPurchases : [];
    const unlockedSkins = Array.isArray(acc.save.unlockedSkins) ? acc.save.unlockedSkins : [];
    const compositeKey = `skin_${cid}_${sid}`;
    return purchases.includes(compositeKey) || purchases.includes(sid) || unlockedSkins.includes(sid) || unlockedSkins.includes(compositeKey);
  }

  function createRoomForClient(client, msg = {}) {
    leaveCurrentRoom(client);
    const customCode = typeof msg.code === 'string'
      ? msg.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
      : '';
    const code = (customCode && !rooms.has(customCode)) ? customCode : generateRoomCode();
    const mode = ['coop', 'raid', 'tournament'].includes(msg.mode) ? msg.mode : 'pvp';
    const rawStage = Math.max(1, Math.min(lastCampaignStage, Number(msg.stageId) || 1));
    const maxUnlocked = Number.isFinite(Number(msg.maxUnlockedStage))
      ? Math.max(1, Math.min(lastCampaignStage, Number(msg.maxUnlockedStage)))
      : 20;
    const stageId = mode === 'coop' ? Math.min(rawStage, maxUnlocked) : rawStage;
    const raidId = mode === 'raid' ? sanitizeDisplayText(msg.raidId, 'thuy_cac', 32) : null;
    const diffId = mode === 'raid' && ['normal', 'elite', 'nightmare'].includes(msg.diffId) ? msg.diffId : 'normal';
    const isQM = !!msg.fromQuickMatch;

    client.name = sanitizeDisplayText(msg.name, client.name || 'Võ Sĩ 1', 24);
    client.charId = sanitizeDisplayText(msg.charId, client.charId || 'nghi', 24);
    const reqSkin1 = sanitizeDisplayText(msg.skinId, client.skinId || 'default', 24);
    client.skinId = isSkinAllowedForAccount(client, client.charId, reqSkin1) ? reqSkin1 : 'default';
    client.allyId = sanitizeDisplayText(msg.allyId, client.allyId || 'auto', 24);
    client.roomCode = code;
    client.slot = 1;
    client.isSpectator = false;
    client.ready = isQM;
    client.isSearching = isQM;
    client.rematchReady = false;

    const cleanRoomName = sanitizeDisplayText(
      msg.roomName,
      mode === 'raid' ? `Đột Kích Raid của ${client.name}` : (mode === 'tournament' ? `Giải Đấu 4P của ${client.name}` : `Võ Đài của ${client.name}`),
      32
    );
    const isPrivate = !!msg.isPrivate;
    const password = (isPrivate && typeof msg.password === 'string') ? msg.password.trim().slice(0, 12) : '';

    const room = {
      code,
      roomName: cleanRoomName,
      mode,
      stageId,
      raidId,
      diffId,
      isPrivate,
      password,
      isQuickMatch: isQM,
      quickMatched: false,
      status: 'waiting',
      matchEpoch: 1,
      latestHp: {},
      scores: { p1: 0, p2: 0 },
      players: [client],
      spectators: [],
      tournament: null,
      activeMatchSlots: null
    };
    rooms.set(code, room);
    sendWs(client, { type: 'room_joined', slot: 1, room: serializeRoom(room) });
    broadcastRoomsToLobby();
    broadcastOnlinePlayers();
    return room;
  }

  function joinRoomForClient(client, room, msg = {}) {
    leaveCurrentRoom(client);
    const viaQM = !!msg.fromQuickMatch || !!room.isQuickMatch;
    client.name = sanitizeDisplayText(msg.name, client.name || 'Võ Sĩ 2', 24);
    client.charId = sanitizeDisplayText(msg.charId, client.charId || 'bichlam', 24);
    const reqSkin2 = sanitizeDisplayText(msg.skinId, client.skinId || 'default', 24);
    client.skinId = isSkinAllowedForAccount(client, client.charId, reqSkin2) ? reqSkin2 : 'default';
    client.allyId = sanitizeDisplayText(msg.allyId, client.allyId || 'auto', 24);
    client.roomCode = room.code;
    client.isSpectator = false;
    client.ready = viaQM;
    client.isSearching = false;
    client.rematchReady = false;
    room.players.forEach((p) => {
      p.isSearching = false;
      if (viaQM) p.ready = true;
    });
    if (viaQM) room.quickMatched = true;
    const maxSlots = room.mode === 'tournament' ? 4 : 2;
    if (Number(msg.preferredSlot) === 1 && room.players.length === 1) {
      room.players[0].slot = 2;
      client.slot = 1;
      room.players.unshift(client);
    } else {
      let nextSlot = 1;
      while (nextSlot <= maxSlots && room.players.some((p) => p.slot === nextSlot)) nextSlot++;
      client.slot = nextSlot;
      room.players.push(client);
    }

    const payload = serializeRoom(room);
    sendWs(client, { type: 'room_joined', slot: client.slot, room: payload });
    broadcastRoom(room, { type: 'room_updated', room: payload }, client.id);
    broadcastRoomsToLobby();
    broadcastOnlinePlayers();
    return room;
  }

  function handleMessage(client, rawText) {
    const nowMsg = Date.now();
    if (!client._msgWindowStart || (nowMsg - client._msgWindowStart) > 1000) {
      client._msgWindowStart = nowMsg;
      client._msgWindowCount = 0;
    }
    client._msgWindowCount += 1;
    if (client._msgWindowCount > 140) return;

    let msg;
    try {
      msg = JSON.parse(rawText);
    } catch (_) {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'hello': {
        const username = auth.verifyToken(msg.accountToken)?.u;
        client.accountUsername = username && Object.hasOwn(auth.loadAccounts(), username) ? username : null;
        if (msg.name) client.name = sanitizeDisplayText(msg.name, client.name, 24);
        if (msg.charId) client.charId = sanitizeDisplayText(msg.charId, client.charId, 24);
        if (msg.skinId) {
          const reqSkin = sanitizeDisplayText(msg.skinId, client.skinId, 24);
          if (!isSkinAllowedForAccount(client, client.charId, reqSkin)) {
            sendWs(client, { type: 'error_msg', message: '🔒 Trang phục chưa được mở khóa trên tài khoản này!' });
            return;
          }
          client.skinId = reqSkin;
        }
        if (msg.allyId) client.allyId = sanitizeDisplayText(msg.allyId, client.allyId, 24);
        sendWs(client, {
          type: 'welcome',
          clientId: client.id,
          sessionToken: client.sessionToken,
          rooms: getPublicRoomsList(),
          players: getOnlinePlayersList()
        });
        broadcastOnlinePlayers();
        break;
      }

      case 'resume_session': {
        const token = typeof msg.sessionToken === 'string' ? msg.sessionToken.trim() : '';
        // 1. Kiểm tra ghế đang giữ giữa hiệp (reconnectGraceMs) — khôi phục nguyên trạng hiệp đang đấu
        if (token) {
          for (const room of rooms.values()) {
            const hold = room.disconnectedHolds && room.disconnectedHolds.get(token);
            if (hold && hold.expiresAt > Date.now()) {
              if (hold.timer) clearTimeout(hold.timer);
              room.disconnectedHolds.delete(token);
              disconnectedSessions.delete(token);
              client.name = hold.name || client.name;
              client.charId = hold.charId || client.charId;
              client.skinId = hold.skinId || client.skinId;
              client.allyId = hold.allyId || client.allyId;
              client.accountUsername = hold.accountUsername || client.accountUsername || null;
              client.roomCode = room.code;
              client.slot = hold.slot;
              client.isSpectator = false;
              client.ready = true;
              client.rematchReady = false;
              client._disconnected = false;
              const idx = room.players.findIndex((p) => p.id === hold.clientId || p.slot === hold.slot);
              if (idx >= 0) room.players[idx] = client;
              else room.players.push(client);
              const resumedRoom = serializeRoom(room);
              sendWs(client, {
                type: 'session_resumed',
                room: resumedRoom,
                slot: client.slot,
                inProgress: room.status === 'playing',
                matchEpoch: room.matchEpoch,
                latestHp: room.latestHp || {}
              });
              broadcastRoom(room, {
                type: 'peer_reconnected',
                slot: client.slot,
                name: client.name,
                room: resumedRoom
              }, client.id);
              broadcastOnlinePlayers();
              return;
            }
          }
        }
        // 2. Fallback: phiên mất kết nối ở phòng chờ (waiting)
        const prev = token ? disconnectedSessions.get(token) : null;
        if (token) disconnectedSessions.delete(token);
        if (prev && prev.expiresAt > Date.now() && prev.roomCode) {
          const room = rooms.get(prev.roomCode);
          if (room && room.players.length > 0 && room.players.length < 2) {
            client.name = prev.name || client.name;
            client.charId = prev.charId || client.charId;
            client.skinId = prev.skinId || client.skinId;
            client.allyId = prev.allyId || client.allyId;
            joinRoomForClient(client, room, { fromQuickMatch: !!room.isQuickMatch, preferredSlot: prev.slot });
            const resumedRoom = serializeRoom(room);
            sendWs(client, { type: 'session_resumed', room: resumedRoom, slot: client.slot, inProgress: false });
            broadcastRoom(room, { type: 'room_updated', room: resumedRoom }, client.id);
            break;
          }
        }
        sendWs(client, { type: 'session_expired', roomCode: msg.roomCode || null });
        break;
      }

      case 'list_rooms': {
        sendWs(client, { type: 'rooms_list', rooms: getPublicRoomsList() });
        break;
      }

      case 'list_online_players': {
        sendWs(client, { type: 'online_players', players: getOnlinePlayersList() });
        break;
      }

      case 'create_room': {
        const reqMode = ['coop', 'raid', 'tournament'].includes(msg.mode) ? msg.mode : 'pvp';
        const reqChar = sanitizeDisplayText(msg.charId, client.charId || 'nghi', 24);
        if ((reqMode === 'pvp' || reqMode === 'tournament') && !isCharAllowedForPvp(client, reqChar)) {
          sendWs(client, { type: 'error_msg', message: '🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được mở phòng PvP / Giải đấu!' });
          return;
        }
        createRoomForClient(client, msg);
        break;
      }

      case 'join_room': {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendWs(client, { type: 'error_msg', message: `Không tìm thấy phòng "${code}"!` });
          return;
        }
        if ((room.mode === 'pvp' || room.mode === 'tournament') && !isCharAllowedForPvp(client, msg.charId || client.charId || 'nghi')) {
          sendWs(client, { type: 'error_msg', message: '🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được vào phòng PvP / Giải đấu!' });
          return;
        }
        const maxP = room.mode === 'tournament' ? 4 : 2;
        if (room.players.length >= maxP) {
          sendWs(client, { type: 'error_msg', message: `Phòng "${code}" đã đủ ${maxP} người!` });
          return;
        }
        if (room.status !== 'waiting') {
          sendWs(client, { type: 'error_msg', message: `Phòng "${code}" đang thi đấu!` });
          return;
        }
        if (room.isPrivate && room.password && !msg.viaInvite) {
          const supplied = String(msg.password || '').trim();
          if (supplied !== room.password) {
            sendWs(client, {
              type: 'error_msg',
              errorCode: 'WRONG_PASSWORD',
              roomCode: room.code,
              message: supplied ? `Mật khẩu phòng "#${code}" không đúng!` : `Phòng "#${code}" là phòng riêng tư — vui lòng nhập mật khẩu!`
            });
            return;
          }
        }
        joinRoomForClient(client, room, msg);
        break;
      }

      case 'spectate_room': {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendWs(client, { type: 'error_msg', message: `Không tìm thấy phòng "${code}" để xem!` });
          return;
        }
        if (room.mode !== 'pvp' && room.mode !== 'tournament') {
          sendWs(client, { type: 'error_msg', message: 'Chỉ hỗ trợ xem trực tiếp các phòng 1v1 PvP & Giải Đấu 4 Người!' });
          return;
        }
        if (room.isPrivate && room.password && !msg.viaFriend) {
          const supplied = String(msg.password || '').trim();
          if (supplied !== room.password) {
            sendWs(client, { type: 'error_msg', message: `Phòng "#${code}" yêu cầu mật khẩu để xem!` });
            return;
          }
        }
        room.spectators = room.spectators || [];
        if (room.spectators.length >= 8) {
          sendWs(client, { type: 'error_msg', message: `Khán đài phòng "#${code}" đã đầy (8/8 khán giả)!` });
          return;
        }
        leaveCurrentRoom(client);
        client.name = sanitizeDisplayText(msg.name, client.name || 'Khán giả', 24);
        client.roomCode = room.code;
        client.slot = 0;
        client.isSpectator = true;
        client.ready = false;
        room.spectators.push(client);
        const serialized = serializeRoom(room);
        sendWs(client, { type: 'room_joined', slot: 0, isSpectator: true, room: serialized });
        if (room.status === 'playing' || room.status === 'round_over') {
          sendWs(client, { type: 'match_started', room: serialized, myMatchSlot: 0, isSpectator: true });
        }
        broadcastRoom(room, { type: 'room_updated', room: serialized }, client.id);
        broadcastRoomsToLobby();
        broadcastOnlinePlayers();
        break;
      }

      case 'spectator_cheer': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room) return;
        const now = Date.now();
        if (client._lastCheerAt && now - client._lastCheerAt < 350) return;
        client._lastCheerAt = now;
        const allowedEmotes = new Set(['❤️', '🔥', '👏', '⚡', '😂', '🏆', '🥁', '💥']);
        const emote = allowedEmotes.has(msg.emote) ? msg.emote : '👏';
        const label = sanitizeDisplayText(msg.label, '', 24);
        broadcastRoom(room, {
          type: 'spectator_cheer',
          senderName: client.name || 'Khán giả',
          emote,
          label,
          fromSpectator: !!client.isSpectator,
          at: now
        });
        break;
      }

      case 'quick_match': {
        const targetMode = ['coop', 'raid', 'tournament'].includes(msg.mode) ? msg.mode : 'pvp';
        const reqChar = sanitizeDisplayText(msg.charId, client.charId || 'nghi', 24);
        if ((targetMode === 'pvp' || targetMode === 'tournament') && !isCharAllowedForPvp(client, reqChar)) {
          sendWs(client, { type: 'error_msg', message: '🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được tìm trận PvP / Giải đấu!' });
          return;
        }
        const reqMax = Number.isFinite(Number(msg.maxUnlockedStage))
          ? Math.max(1, Math.min(lastCampaignStage, Number(msg.maxUnlockedStage)))
          : null;
        const reqRaidId = targetMode === 'raid' && msg.raidId ? String(msg.raidId) : null;
        const maxNeeded = targetMode === 'tournament' ? 4 : 2;
        let found = null;
        for (const room of rooms.values()) {
          if (room.status === 'waiting' && !room.isPrivate && room.players.length < maxNeeded && room.mode === targetMode && !room.players.some((p) => p.id === client.id)) {
            if (targetMode === 'coop' && reqMax !== null && (Number(room.stageId) || 1) > reqMax) continue;
            if (targetMode === 'raid' && reqRaidId && room.raidId && room.raidId !== reqRaidId) continue;
            found = room;
            break;
          }
        }
        if (found) {
          joinRoomForClient(client, found, { ...msg, fromQuickMatch: targetMode !== 'tournament' });
        } else {
          createRoomForClient(client, { ...msg, fromQuickMatch: targetMode !== 'tournament', isPrivate: false });
        }
        break;
      }

      case 'cancel_quick_match': {
        if (client.roomCode) {
          const r = rooms.get(client.roomCode);
          if (r && r.players.length >= 2) {
            client.isSearching = false;
            sendWs(client, { type: 'room_joined', slot: client.slot, room: serializeRoom(r), cancelRejected: true });
            broadcastOnlinePlayers();
            break;
          }
          if (r && r.players.length <= 1) {
            leaveCurrentRoom(client);
          }
        }
        client.isSearching = false;
        sendWs(client, { type: 'search_cancelled' });
        broadcastOnlinePlayers();
        break;
      }

      case 'update_lobby': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (msg.name) client.name = sanitizeDisplayText(msg.name, client.name, 24);
        if (msg.charId) {
          const nextChar = sanitizeDisplayText(msg.charId, client.charId, 24);
          const nextMode = (client.slot === 1 && ['pvp', 'coop', 'raid', 'tournament'].includes(msg.mode))
            ? msg.mode
            : (room ? room.mode : 'pvp');
          if (room && (nextMode === 'pvp' || nextMode === 'tournament') && !isCharAllowedForPvp(client, nextChar)) {
            sendWs(client, { type: 'error_msg', message: '🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được dùng trong PvP / Giải đấu!' });
            return;
          }
          client.charId = nextChar;
        }
        if (msg.skinId) {
          const reqSkin = sanitizeDisplayText(msg.skinId, client.skinId, 24);
          if (!isSkinAllowedForAccount(client, client.charId, reqSkin)) {
            sendWs(client, { type: 'error_msg', message: '🔒 Trang phục chưa được mở khóa trên tài khoản này!' });
            return;
          }
          client.skinId = reqSkin;
        }
        if (msg.allyId) client.allyId = sanitizeDisplayText(msg.allyId, client.allyId, 24);
        if (typeof msg.ready === 'boolean') client.ready = msg.ready;
        if (!room) {
          broadcastOnlinePlayers();
          return;
        }
        if (client.slot === 1) {
          if (['pvp', 'coop', 'raid', 'tournament'].includes(msg.mode)) room.mode = msg.mode;
          if (msg.stageId) room.stageId = Math.max(1, Math.min(lastCampaignStage, Number(msg.stageId) || 1));
          if (room.mode === 'raid') {
            if (msg.raidId) room.raidId = sanitizeDisplayText(msg.raidId, room.raidId || 'thuy_cac', 32);
            if (['normal', 'elite', 'nightmare'].includes(msg.diffId)) room.diffId = msg.diffId;
          }
          if (typeof msg.roomName === 'string' && msg.roomName.trim()) {
            room.roomName = sanitizeDisplayText(msg.roomName, room.roomName, 32);
          }
        }
        broadcastRoom(room, { type: 'room_updated', room: serializeRoom(room) });
        broadcastRoomsToLobby();
        broadcastOnlinePlayers();
        break;
      }

      case 'toggle_ready': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        client.ready = typeof msg.ready === 'boolean' ? msg.ready : !client.ready;
        if (!room) return;
        broadcastRoom(room, { type: 'room_updated', room: serializeRoom(room) });
        break;
      }

      case 'send_invite': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room) {
          sendWs(client, { type: 'error_msg', message: 'Hãy vào hoặc tạo phòng trước khi mời người chơi khác!' });
          return;
        }
        const targetId = Number(msg.targetClientId);
        const target = clients.get(targetId);
        if (!target || target.id === client.id) {
          sendWs(client, { type: 'error_msg', message: 'Không tìm thấy võ sĩ đang online này!' });
          return;
        }
        sendWs(target, {
          type: 'room_invite',
          roomCode: room.code,
          roomName: room.roomName,
          hostName: client.name,
          mode: room.mode,
          stageId: room.stageId,
          raidId: room.raidId || null,
          diffId: room.diffId || 'normal',
          isPrivate: !!room.isPrivate
        });
        sendWs(client, { type: 'invite_sent', targetName: target.name });
        break;
      }

      case 'start_match': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room) return;
        const canRestartTournament = room.mode === 'tournament' && room.status === 'round_over' && room.tournament?.phase === 'champion';
        if (room.status !== 'waiting' && !canRestartTournament) {
          sendWs(client, { type: 'error_msg', message: 'Trận đấu đang diễn ra!' });
          return;
        }
        if (client.slot !== 1) {
          sendWs(client, { type: 'error_msg', message: 'Chỉ Chủ phòng (P1) mới có quyền bắt đầu trận!' });
          return;
        }
        const needed = room.mode === 'tournament' ? 4 : 2;
        if (room.players.length < needed) {
          sendWs(client, { type: 'error_msg', message: `Cần đủ ${needed} người chơi trong phòng để bắt đầu!` });
          return;
        }
        if (room.players.some((p) => !p.ready)) {
          sendWs(client, { type: 'error_msg', message: `Cả ${needed} võ sĩ cần nhấn SẴN SÀNG trước khi khai chiến!` });
          return;
        }
        if ((room.mode === 'pvp' || room.mode === 'tournament') && room.players.some((p) => !isCharAllowedForPvp(p, p.charId))) {
          sendWs(client, { type: 'error_msg', message: '🔒 Có võ sĩ chưa sở hữu nhân vật đã chọn — không thể bắt đầu PvP / Giải đấu!' });
          return;
        }
        room.players.forEach((p) => { p.rematchReady = false; p.isSearching = false; });
        if (room.mode === 'tournament') {
          room.tournament = {
            phase: 'semi1',
            semi1: { p1Slot: 1, p2Slot: 2, winnerSlot: null },
            semi2: { p1Slot: 3, p2Slot: 4, winnerSlot: null },
            final: { p1Slot: null, p2Slot: null, winnerSlot: null },
            championSlot: null,
            championName: null
          };
          beginTournamentBracket(room, 'semi1', 1, 2);
          break;
        }
        beginRound(room);
        sendMatchEventToRoom(room, 'match_started');
        broadcastRoomsToLobby();
        broadcastOnlinePlayers();
        break;
      }

      case 'leave_room': {
        client.isSearching = false;
        leaveCurrentRoom(client, 'left');
        sendWs(client, { type: 'rooms_list', rooms: getPublicRoomsList() });
        broadcastOnlinePlayers();
        break;
      }

      case 'ping_check': {
        sendWs(client, { type: 'pong_check', t: msg.t || Date.now() });
        break;
      }

      case 'match_result': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || (room.mode !== 'pvp' && room.mode !== 'tournament') || room.status !== 'playing' || msg.epoch !== room.matchEpoch) return;
        const fSlot = getFighterMatchSlot(room, client);
        if (fSlot !== 1 && fSlot !== 2) return;
        if (msg.reason === 'timeout' || (msg.winnerSlot !== 1 && msg.winnerSlot !== 2)) return;
        const loserSlot = msg.winnerSlot === 1 ? 2 : 1;
        if (room.latestHp[loserSlot]?.hp !== 0) return;
        finishPvpRound(room, msg.winnerSlot);
        break;
      }

      case 'coop_stage_ended': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== 'playing') return;
        if (room.mode !== 'coop' && room.mode !== 'raid') return;
        if (Number.isFinite(Number(msg.epoch)) && room.matchEpoch && Number(msg.epoch) !== Number(room.matchEpoch)) {
          return;
        }
        const wantsVictory = msg.result === 'victory';
        if (room.coopState && room.coopState.ended) return;
        if (wantsVictory) {
          // Chỉ Host (slot 1) được yêu cầu báo thắng; kết quả do SỔ CÁI SÁT THƯƠNG của server quyết định, không phải lời khai của Host
          if (client.slot !== 1) return;
          const req = { at: Date.now(), raidId: msg.raidId || null, diffId: msg.diffId || null, fromSlot: client.slot };
          if (!evaluateCoopVictory(room.coopState, Date.now()).ok) {
            // Chưa đủ bằng chứng (vd. boss chết tức thì / chưa giao chiến đủ lâu): chờ tối đa victoryPendingMs, server tự kết thúc khi sổ cái đạt
            if (room.coopState) room.coopState.victoryReq = req;
            return;
          }
          finalizeCoopStage(room, 'victory', req);
          break;
        }
        finalizeCoopStage(room, 'defeat', { raidId: msg.raidId || null, diffId: msg.diffId || null, fromSlot: client.slot });
        break;
      }

      case 'rematch_request': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room) {
          sendWs(client, { type: 'error_msg', message: 'Bạn không còn ở trong phòng đấu!' });
          return;
        }
        const needed = room.mode === 'tournament' ? 4 : 2;
        if (room.players.length < needed) {
          sendWs(client, { type: 'error_msg', message: 'Đối thủ/Đồng đội đã rời phòng — không thể đấu lại!' });
          return;
        }
        if (client.isSpectator) return;
        client.rematchReady = true;
        broadcastRoom(room, { type: 'rematch_request', fromSlot: client.slot }, client.id);
        if (room.players.every((p) => p.rematchReady)) {
          room.players.forEach((p) => { p.rematchReady = false; p.ready = true; });
          if (room.mode === 'tournament') {
            room.tournament = {
              phase: 'semi1',
              semi1: { p1Slot: 1, p2Slot: 2, winnerSlot: null },
              semi2: { p1Slot: 3, p2Slot: 4, winnerSlot: null },
              final: { p1Slot: null, p2Slot: null, winnerSlot: null },
              championSlot: null,
              championName: null
            };
            beginTournamentBracket(room, 'semi1', 1, 2);
            break;
          }
          beginRound(room);
          sendMatchEventToRoom(room, 'rematch_start');
        }
        break;
      }

      case 'pvp_hit': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== 'playing' || msg.epoch !== room.matchEpoch) return;
        const fSlot = getFighterMatchSlot(room, client);
        if (fSlot !== 1 && fSlot !== 2) return;
        if ((room.mode === 'coop' || room.mode === 'raid') && (client.slot !== 1 || msg.fromCoopProjectile !== true)) return;
        const now = Date.now();
        if (!client._hitWindowStart || (now - client._hitWindowStart) > 1000) {
          client._hitWindowStart = now;
          client._hitWindowCount = 0;
        }
        client._hitWindowCount += 1;
        if (client._hitWindowCount > 28) {
          if (Number.isFinite(Number(msg.hitSeq))) {
            sendWs(client, {
              type: 'pvp_hit_ack',
              epoch: msg.epoch || room.matchEpoch || 1,
              hitSeq: Number(msg.hitSeq),
              accepted: false,
              appliedDmg: 0,
              reason: 'rate_limit'
            });
          }
          return;
        }
        if (room.mode === 'pvp' || room.mode === 'tournament') {
          const hit = validateContact(room.pvpContacts, fSlot, msg, now, client.charId === 'vinhtam');
          if (hit.packet) {
            hit.packet.fromSlot = fSlot;
            if (!hit.isRetry && (hit.packet.damage || 0) > 0 && room.pendingPvpHits) {
              const enemySlot = fSlot === 1 ? 2 : 1;
              room.pendingPvpHits.set(`${enemySlot}:${hit.packet.hitSeq}`, { ...hit.packet, at: now });
              if (room.pendingPvpHits.size > 64) {
                const oldestKey = room.pendingPvpHits.keys().next().value;
                room.pendingPvpHits.delete(oldestKey);
              }
            }
            broadcastRoom(room, hit.packet, client.id);
          } else if (Number.isSafeInteger(msg.hitSeq)) {
            const enemySlot = fSlot === 1 ? 2 : 1;
            const enemySnap = room.latestHp && room.latestHp[enemySlot];
            const rejectAck = {
              type: 'pvp_hit_ack', epoch: room.matchEpoch, hitSeq: msg.hitSeq,
              accepted: false, appliedDmg: 0, reason: hit.reason
            };
            if (enemySnap && Number.isFinite(enemySnap.hp)) {
              rejectAck.newHp = enemySnap.hp;
              rejectAck.isDead = enemySnap.hp <= 0;
            }
            sendWs(client, rejectAck);
          }
          return;
        }
        msg.damage = Math.max(0, Math.min(600, Number(msg.damage) || 0));
        msg.fromSlot = fSlot;
        broadcastRoom(room, msg, client.id);
        break;
      }

      case 'chat_emote': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room) return;
        msg.senderName = sanitizeDisplayText(msg.senderName, client.name || 'Võ Sĩ', 24);
        msg.text = sanitizeDisplayText(msg.text, '', 90);
        if (!msg.text) return;
        msg.fromSlot = client.slot;
        broadcastRoom(room, msg, client.id);
        break;
      }

      case 'player_state':
      case 'pvp_hit_ack':
      case 'pvp_guard_hit':
      case 'coop_hit_enemy':
      case 'coop_hit_ack':
      case 'coop_enemies_sync':
      case 'coop_player_downed':
      case 'vfx_event': {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room) return;
        const fSlot = getFighterMatchSlot(room, client);
        if (fSlot !== 1 && fSlot !== 2) return;
        if (Number.isFinite(Number(msg.epoch)) && room.matchEpoch && Number(msg.epoch) !== Number(room.matchEpoch)) {
          return;
        }
        if (msg.type === 'coop_enemies_sync') {
          if (client.slot !== 1) return;
          if (room.coopState && Number.isFinite(Number(msg.syncSeq))) {
            const sSeq = Number(msg.syncSeq);
            if (sSeq <= room.coopState.lastSyncSeq) return;
            room.coopState.lastSyncSeq = sSeq;
            room.coopState.syncCount++;
          }
          if (room.coopState && Array.isArray(msg.enemies)) {
            // Sổ cái sát thương: kẹp HP quái theo ngân sách sát thương khả dĩ & ghi có để xác nhận hạ gục (không tin Host)
            reconcileCoopEnemies(room.coopState, msg.enemies, Date.now(), msg.cleared === true);
            msg.cleared = !!(msg.cleared === true && room.coopState.lastAliveCount === 0);
          }
          // Host đã yêu cầu báo thắng nhưng chưa đủ bằng chứng: server tự quyết định kết thúc ngay khi sổ cái xác nhận
          if (room.coopState && room.coopState.victoryReq && !room.coopState.ended) {
            const req = room.coopState.victoryReq;
            if (Date.now() - req.at > room.coopState.cfg.victoryPendingMs) {
              room.coopState.victoryReq = null;
            } else if (evaluateCoopVictory(room.coopState, Date.now()).ok) {
              broadcastRoom(room, msg, client.id);
              finalizeCoopStage(room, 'victory', req);
              return;
            }
          }
        } else if (msg.type === 'coop_hit_enemy') {
          if (client.slot !== 2) return;
          if (room.coopState && Number.isSafeInteger(msg.hitSeq)) {
            if (room.coopState.seenHitSeqs.has(msg.hitSeq)) return;
            room.coopState.seenHitSeqs.add(msg.hitSeq);
            if (room.coopState.seenHitSeqs.size > 256) {
              const oldest = room.coopState.seenHitSeqs.values().next().value;
              room.coopState.seenHitSeqs.delete(oldest);
            }
          }
          if ((room.mode === 'coop' || room.mode === 'raid') && room.status === 'playing') {
            recordCoopCombatAction(room.coopState, client.slot, msg, Date.now(), 'coop_hit');
          }
        } else if (msg.type === 'coop_hit_ack') {
          if (client.slot !== 1) return;
        } else if ((room.mode === 'coop' || room.mode === 'raid') && room.status === 'playing' &&
            (msg.type === 'player_state' || msg.type === 'vfx_event')) {
          recordCoopCombatAction(room.coopState, client.slot, msg, Date.now(), msg.type === 'vfx_event' ? 'vfx' : 'state');
        }

        if ((room.mode === 'pvp' || room.mode === 'tournament') && room.status === 'playing' && msg.epoch === room.matchEpoch) {
          const last = room.latestHp[fSlot];
          const authSlot = room.authHp && room.authHp[fSlot];
          if (msg.type === 'player_state') {
            if (authSlot && Number.isFinite(msg.state?.seq) && msg.state.seq <= authSlot.lastStateSeq) {
              return;
            }
            if (authSlot && Number.isFinite(msg.state?.seq)) {
              authSlot.lastStateSeq = msg.state.seq;
            }
            rememberPose(room.pvpContacts, fSlot, msg.state, Date.now());
          }
          if (msg.type === 'vfx_event') rememberProjectile(room.pvpContacts, fSlot, msg, Date.now());
          if (msg.type === 'player_state' && Number.isFinite(msg.state?.hp) && Number.isFinite(msg.state.maxHp)) {
            const nowHp = Date.now();
            const maxHp = authSlot ? authSlot.maxHp : Math.max(1, Math.min(2500, Math.round(msg.state.maxHp)));
            let hp = Math.max(0, Math.min(maxHp, Math.round(msg.state.hp)));
            if (authSlot) {
              const ackBehind = Number.isFinite(msg.state.ackHitSeq) && msg.state.ackHitSeq < (authSlot.lastAckSeq || 0);
              if (ackBehind) {
                hp = Math.min(hp, authSlot.hp);
              } else if (hp > authSlot.hp) {
                // Ngân sách hồi máu theo cửa sổ thời gian (tối đa 35 HP / 1.5s và <= 160 HP cả hiệp) — chặn spam gói tăng máu nhỏ
                if (!authSlot.healWindowStart || (nowHp - authSlot.healWindowStart) >= 1500) {
                  authSlot.healWindowStart = nowHp;
                  authSlot.healWindowUsed = 0;
                }
                const delta = hp - authSlot.hp;
                const remWindow = Math.max(0, 35 - (authSlot.healWindowUsed || 0));
                const remRound = Math.max(0, 160 - (authSlot.totalHealed || 0));
                const allowedHeal = Math.min(delta, remWindow, remRound);
                authSlot.healWindowUsed = (authSlot.healWindowUsed || 0) + allowedHeal;
                authSlot.totalHealed = (authSlot.totalHealed || 0) + allowedHeal;
                hp = Math.min(maxHp, authSlot.hp + allowedHeal);
                authSlot.hp = hp;
              } else {
                authSlot.hp = hp;
              }
            }
            room.latestHp[fSlot] = { hp, maxHp };
            msg.state.hp = hp;
            msg.state.maxHp = maxHp;
          } else if (msg.type === 'pvp_hit_ack') {
            if (authSlot && Number.isFinite(msg.hitSeq)) {
              authSlot.lastAckSeq = Math.max(authSlot.lastAckSeq || 0, Number(msg.hitSeq));
            }
            const hitKey = Number.isFinite(msg.hitSeq) ? `${fSlot}:${Number(msg.hitSeq)}` : null;
            const pending = (hitKey && room.pendingPvpHits) ? room.pendingPvpHits.get(hitKey) : null;
            if (hitKey && room.pendingPvpHits) room.pendingPvpHits.delete(hitKey);
            if (Number.isFinite(msg.newHp) || pending || (msg.isDead === true && msg.newHp === 0)) {
              const maxHp = authSlot?.maxHp || last?.maxHp || 1000;
              const resolved = resolvePvpHitAck(room.pvpContacts, fSlot, authSlot, pending, msg, Date.now());
              room.latestHp[fSlot] = { hp: resolved.newHp, maxHp };
              msg.newHp = resolved.newHp;
              msg.isDead = resolved.isDead;
              if (pending && resolved.newHp < (authSlot?.maxHp || 1000) && msg.accepted === false && resolved.newHp !== last?.hp) {
                msg.accepted = true;
              }
            }
          } else if (msg.type === 'pvp_guard_hit') {
            msg.damage = Math.max(1, Math.min(250, Math.round(Number(msg.damage) || 0)));
            msg.knockbackX = Math.max(-48, Math.min(48, Number(msg.knockbackX) || 0));
            msg.isKnockdown = msg.isKnockdown === true;
            msg.guardId = String(msg.guardId || '').slice(0, 48);
          }
        }
        msg.fromSlot = fSlot;
        broadcastRoom(room, msg, client.id);
        if ((room.mode === 'pvp' || room.mode === 'tournament') && room.status === 'playing' && msg.epoch === room.matchEpoch &&
            (msg.type === 'player_state' || msg.type === 'pvp_hit_ack') && room.latestHp[fSlot]?.hp === 0) {
          finishPvpRound(room, fSlot === 1 ? 2 : 1);
        }
        break;
      }
    }
  }

  const server = http.createServer(async (req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {});
      return;
    }
    if (reqPath === '/health' || reqPath === '/api/health') {
      sendJson(res, 200, { ok: true, status: 'up', rooms: rooms.size, clients: clients.size });
      return;
    }
    if (reqPath === '/api/online/rooms') {
      sendJson(res, 200, { ok: true, rooms: getPublicRoomsList() });
      return;
    }
    if (reqPath === '/api/online/info') {
      const addr = server.address();
      const activePort = (addr && addr.port) || PORT;
      const lanUrls = [];
      try {
        const nets = os.networkInterfaces();
        for (const ifaces of Object.values(nets)) {
          for (const net of ifaces || []) {
            if (net && net.family === 'IPv4' && !net.internal) {
              lanUrls.push(`http://${net.address}:${activePort}/`);
            }
          }
        }
      } catch (_) {}
      const hostHeader = (req.headers && req.headers.host) ? String(req.headers.host) : `localhost:${activePort}`;
      const proto = (req.headers && req.headers['x-forwarded-proto'] === 'https') ? 'https' : 'http';
      sendJson(res, 200, {
        ok: true,
        currentUrl: `${proto}://${hostHeader}/`,
        lanUrls,
        clientsCount: clients.size,
        roomsCount: rooms.size
      });
      return;
    }

    // --- TÀI KHOẢN & LƯU CLOUD ---
    if (reqPath === '/api/auth/register' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const rawUsername = String(body.username || '').trim();
        const username = normalizeUsername(rawUsername);
        const password = String(body.password || '');
        const displayName = String(body.displayName || rawUsername || username).trim().slice(0, 24);
        if (!/^[a-z0-9_.-]{2,24}$/.test(username)) {
          sendJson(res, 400, { ok: false, error: 'Tên tài khoản 2-24 ký tự (chữ cái, số, _, . hoặc -)' });
          return;
        }
        if (password.length < 3) {
          sendJson(res, 400, { ok: false, error: 'Mật khẩu cần ít nhất 3 ký tự' });
          return;
        }
        const accounts = auth.loadAccounts();
        if (accounts[username]) {
          sendJson(res, 409, { ok: false, error: 'Tài khoản đã tồn tại!' });
          return;
        }
        const initSave = body.save == null ? null : validateCloudSave(body.save);
        if (initSave) delete initSave.giftUpdatedAt;
        accounts[username] = {
          username,
          displayName: displayName || username,
          passwordHash: auth.hashPassword(password),
          pvpWins: 0,
          pvpMatches: 0,
          save: initSave,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        auth.flushAccounts();
        const token = auth.signToken(username);
        sendJson(res, 201, { ok: true, token, user: auth.sanitizePublicUser(accounts[username]), save: accounts[username].save });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message || 'Yêu cầu không hợp lệ' });
      }
      return;
    }

    if (reqPath === '/api/auth/login' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const username = normalizeUsername(body.username);
        const password = String(body.password || '');
        const accounts = auth.loadAccounts();
        const acc = accounts[username];
        if (!acc) {
          sendJson(res, 401, { ok: false, userNotFound: true, error: 'Tài khoản chưa tồn tại!' });
          return;
        }
        if (!auth.verifyPassword(password, acc.passwordHash)) {
          sendJson(res, 401, { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu!' });
          return;
        }
        const token = auth.signToken(username);
        sendJson(res, 200, { ok: true, token, user: auth.sanitizePublicUser(acc), save: acc.save || null, serverUpdatedAt: acc.updatedAt || acc.createdAt || null });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message || 'Yêu cầu không hợp lệ' });
      }
      return;
    }

    const getAuthAccount = () => {
      const header = String((req.headers && req.headers.authorization) || '');
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
      const claims = auth.verifyToken(token);
      if (!claims || !claims.u) return null;
      const accounts = auth.loadAccounts();
      return accounts[claims.u] || null;
    };

    if (reqPath === '/api/admin/gift-codes' && ['GET', 'POST'].includes(req.method)) {
      if (!giftAdminAuthorized(giftAdminKey, req.headers.authorization)) {
        sendJson(res, 403, { ok: false, error: 'Khóa quản trị sai hoặc máy chủ chưa cấu hình VOV_GIFT_ADMIN_KEY.' });
        return;
      }
      try {
        const body = req.method === 'POST' ? await readJsonBody(req, 8192) : null;
        auth.loadAccounts();
        if (req.method === 'POST') updateGiftCodes(auth.giftCodes, body, auth.flushAccounts);
        sendJson(res, 200, { ok: true, catalog: giftCatalog, codes: listGiftCodes(auth.giftCodes) });
      } catch (error) {
        sendJson(res, error.status || 500, { ok: false, error: error.status ? error.message : 'Máy chủ chưa lưu được Gift Code.' });
      }
      return;
    }

    if (reqPath === '/api/auth/gift-code' && req.method === 'POST') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Đăng nhập tài khoản máy chủ để nhận quà.' }); return; }
      try {
        const body = await readJsonBody(req, 2048);
        const grant = redeemGiftCode(auth.giftCodes, acc, body, auth.flushAccounts);
        sendJson(res, 200, { ok: true, ...grant, user: auth.sanitizePublicUser(acc), serverUpdatedAt: acc.updatedAt });
      } catch (error) {
        sendJson(res, error.status || 500, { ok: false, error: error.status ? error.message : 'Máy chủ chưa xử lý được Gift Code.' });
      }
      return;
    }

    if (reqPath === '/api/auth/me' && req.method === 'GET') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Chưa đăng nhập' }); return; }
      sendJson(res, 200, { ok: true, user: auth.sanitizePublicUser(acc), save: acc.save || null, serverUpdatedAt: acc.updatedAt || acc.createdAt || null });
      return;
    }

    if (reqPath === '/api/auth/friends' && ['GET', 'POST'].includes(req.method)) {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Cần đăng nhập tài khoản máy chủ.' }); return; }
      const accounts = auth.loadAccounts();
      const getLinks = () => Object.entries(acc.friendLinks || {}).flatMap(([username, state]) => {
        if (!Object.hasOwn(accounts, username) || !['incoming', 'outgoing', 'friend'].includes(state)) return [];
        return [{ username, displayName: accounts[username].displayName || username, state }];
      });
      if (req.method === 'GET') {
        sendJson(res, 200, { ok: true, links: getLinks() });
        return;
      }
      try {
        const body = await readJsonBody(req, 4096);
        const username = normalizeUsername(body.username);
        const action = body.action;
        if (username === acc.username || !/^[a-z0-9_.-]{2,24}$/.test(username) || !Object.hasOwn(accounts, username)) {
          sendJson(res, 400, { ok: false, error: 'Chọn tên tài khoản khác đang tồn tại.' });
          return;
        }
        const other = accounts[username];
        const prevMine = acc.friendLinks;
        const prevTheirs = other.friendLinks;
        const mine = Object.assign(Object.create(null), prevMine);
        const theirs = Object.assign(Object.create(null), prevTheirs);
        const state = mine[username];
        if (action === 'send' && !state && !theirs[acc.username]) {
          if (Object.keys(mine).length >= 100 || Object.keys(theirs).length >= 100) {
            sendJson(res, 409, { ok: false, error: 'Danh sách đồng môn hoặc lời mời đã đầy.' });
            return;
          }
          mine[username] = 'outgoing';
          theirs[acc.username] = 'incoming';
        } else if (action === 'accept' && state === 'incoming' && theirs[acc.username] === 'outgoing') {
          mine[username] = 'friend';
          theirs[acc.username] = 'friend';
        } else if ((action === 'decline' && state === 'incoming') || (action === 'cancel' && state === 'outgoing') || (action === 'remove' && state === 'friend')) {
          delete mine[username];
          delete theirs[acc.username];
        } else {
          sendJson(res, 409, { ok: false, error: 'Thao tác không còn hợp lệ. Hãy tải lại danh sách.' });
          return;
        }
        acc.friendLinks = mine;
        other.friendLinks = theirs;
        try {
          auth.flushAccounts(true);
        } catch (_) {
          acc.friendLinks = prevMine;
          other.friendLinks = prevTheirs;
          sendJson(res, 500, { ok: false, error: 'Máy chủ chưa lưu được danh sách đồng môn.' });
          return;
        }
        sendJson(res, 200, { ok: true, links: getLinks() });
      } catch (_) {
        sendJson(res, 400, { ok: false, error: 'Yêu cầu kết bạn không hợp lệ.' });
      }
      return;
    }

    if (reqPath === '/api/auth/save' && req.method === 'POST') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Phiên đăng nhập hết hạn' }); return; }
      try {
        const body = await readJsonBody(req);
        if (Object.hasOwn(body, 'save')) {
          const save = validateCloudSave(body.save);
          const force = !!body.force;
          const serverTs = Number(acc.updatedAt || 0);
          const hasBaseTs = body.baseUpdatedAt !== undefined && body.baseUpdatedAt !== null && Number.isFinite(Number(body.baseUpdatedAt));
          const staleTimestampConflict = !!(hasBaseTs && serverTs > Number(body.baseUpdatedAt));
          const unversionedOverwriteConflict = !!(!hasBaseTs && acc.save && auth.computeSaveScore(acc.save) > auth.computeSaveScore(save));
          const giftConflict = !!(acc.giftUpdatedAt && (!hasBaseTs || Number(body.baseUpdatedAt) < acc.giftUpdatedAt));
          if (giftConflict || (!force && acc.save && (staleTimestampConflict || unversionedOverwriteConflict))) {
            sendJson(res, 409, {
              ok: false,
              conflict: true,
              giftConflict,
              error: 'Dữ liệu Cloud mới hơn phiên hiện tại!',
              serverUpdatedAt: acc.updatedAt || null,
              user: auth.sanitizePublicUser(acc),
              save: acc.save
            });
            return;
          }
          acc.save = save;
          if (acc.giftUpdatedAt) acc.save.giftUpdatedAt = acc.giftUpdatedAt;
          else delete acc.save.giftUpdatedAt;
          acc.updatedAt = Math.max(Date.now(), serverTs + 1);
          if (body.displayName) acc.displayName = String(body.displayName).trim().slice(0, 24);
          auth.flushAccounts();
        }
        sendJson(res, 200, { ok: true, user: auth.sanitizePublicUser(acc), save: acc.save, serverUpdatedAt: acc.updatedAt || null });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message || 'Lỗi lưu Cloud' });
      }
      return;
    }

    if (reqPath === '/api/auth/pvp-win' && req.method === 'POST') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Chưa đăng nhập' }); return; }
      req.resume();
      sendJson(res, 200, { ok: true, user: auth.sanitizePublicUser(acc) });
      return;
    }

    if (reqPath === '/api/auth/leaderboard' && req.method === 'GET') {
      const accounts = auth.loadAccounts();
      const list = Object.values(accounts)
        .map((acc) => auth.sanitizePublicUser(acc))
        .sort((a, b) => b.pvpWins - a.pvpWins || a.username.localeCompare(b.username))
        .slice(0, 20);
      sendJson(res, 200, { ok: true, leaderboard: list });
      return;
    }

    // --- BOSS WORLD TOÀN SERVER (TUẦN) ---
    if (reqPath === '/api/world-boss/status' && req.method === 'GET') {
      const acc = getAuthAccount();
      sendJson(res, 200, { ok: true, ...worldBoss.getStatus(acc ? acc.username : null) });
      return;
    }

    if (reqPath === '/api/world-boss/submit-damage' && req.method === 'POST') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Cần đăng nhập tài khoản máy chủ để ghi nhận sát thương Boss World.' }); return; }
      try {
        const body = await readJsonBody(req, 4096);
        const result = worldBoss.submitDamage(acc, body);
        if (!result.ok) {
          sendJson(res, result.status || 400, { ok: false, error: result.error });
          return;
        }
        const st = result.status;
        const wsPayload = JSON.stringify({
          type: 'world_boss_updated',
          weekKey: st.weekKey,
          bossId: st.bossId,
          currentHp: st.currentHp,
          maxHp: st.maxHp,
          percentDefeated: st.percentDefeated
        });
        const frame = encodeWsFrame(wsPayload, 0x1);
        for (const c of clients.values()) {
          if (c && c.socket && !c.socket.destroyed) {
            try { c.socket.write(frame); } catch (_) {}
          }
        }
        sendJson(res, 200, { ok: true, ...result });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message || 'Yêu cầu không hợp lệ.' });
      }
      return;
    }

    if (reqPath === '/api/world-boss/restore-contribution' && req.method === 'POST') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Cần đăng nhập tài khoản máy chủ để khôi phục tiến độ Boss World.' }); return; }
      try {
        const body = await readJsonBody(req, 4096);
        const result = worldBoss.restoreContribution(acc, body);
        if (!result.ok) {
          sendJson(res, result.status || 400, { ok: false, error: result.error });
          return;
        }
        if (result.restoredDamage > 0 && result.status) {
          const st = result.status;
          const wsPayload = JSON.stringify({
            type: 'world_boss_updated',
            weekKey: st.weekKey,
            bossId: st.bossId,
            currentHp: st.currentHp,
            maxHp: st.maxHp,
            percentDefeated: st.percentDefeated
          });
          const frame = encodeWsFrame(wsPayload, 0x1);
          for (const c of clients.values()) {
            if (c && c.socket && !c.socket.destroyed) {
              try { c.socket.write(frame); } catch (_) {}
            }
          }
        }
        sendJson(res, 200, { ok: true, ...result });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message || 'Yêu cầu khôi phục Boss World không hợp lệ.' });
      }
      return;
    }

    if (reqPath === '/api/world-boss/claim-milestone' && req.method === 'POST') {
      const acc = getAuthAccount();
      if (!acc) { sendJson(res, 401, { ok: false, error: 'Cần đăng nhập tài khoản máy chủ để nhận thưởng Boss World.' }); return; }
      try {
        const body = await readJsonBody(req, 2048);
        const result = worldBoss.claimMilestone(acc, body.milestone ?? 'all', (account, granted, weekKey) => {
          if (account.save && typeof account.save === 'object') {
            account.save.gold = Math.min(saveRules.currencyLimit, Number(account.save.gold || 0) + granted.gold);
            account.save.diamonds = Math.min(saveRules.currencyLimit, Number(account.save.diamonds || 0) + granted.diamonds);
            account.save.bannerTickets = Math.min(saveRules.bannerTicketLimit || 99999, Number(account.save.bannerTickets || 0) + granted.tickets);
            if (!account.save.worldBossClaimed || typeof account.save.worldBossClaimed !== 'object') {
              account.save.worldBossClaimed = {};
            }
            const curArr = Array.isArray(account.save.worldBossClaimed[weekKey]) ? account.save.worldBossClaimed[weekKey] : [];
            account.save.worldBossClaimed[weekKey] = [...new Set([...curArr, ...granted.milestones])];
            account.updatedAt = Math.max(Date.now(), Number(account.updatedAt || 0) + 1);
            auth.flushAccounts();
          }
        });
        if (!result.ok) {
          sendJson(res, result.status || 400, { ok: false, error: result.error });
          return;
        }
        sendJson(res, 200, {
          ok: true,
          ...result,
          user: auth.sanitizePublicUser(acc),
          save: acc.save || null,
          serverUpdatedAt: acc.updatedAt || null
        });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message || 'Không thể nhận thưởng mốc.' });
      }
      return;
    }

    const cleanRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const resolvedRoot = path.resolve(rootDir);
    const filePath = path.resolve(resolvedRoot, cleanRel);
    if ([path.resolve(accountsFile), path.resolve(accountsFile + '.tmp')].some(privatePath => privatePath.toLowerCase() === filePath.toLowerCase())) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('403 Forbidden');
      return;
    }
    const relativeFile = path.relative(resolvedRoot, filePath);
    if (relativeFile === '..' || relativeFile.startsWith('..' + path.sep) || path.isAbsolute(relativeFile)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('403 Forbidden');
      return;
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        if (reqPath === '/favicon.ico') {
          res.writeHead(204, { 'Cache-Control': 'public, max-age=3600' });
          res.end();
          return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0'
      });
      res.end(data);
    });
  });

  server.on('connection', (socket) => {
    try {
      if (typeof socket.setNoDelay === 'function') socket.setNoDelay(true);
      if (typeof socket.setKeepAlive === 'function') socket.setKeepAlive(true, 15000);
    } catch (_) {}
  });

  server.on('upgrade', (req, socket) => {
    const upgradeHeader = (req.headers.upgrade || '').toLowerCase();
    const wsKey = req.headers['sec-websocket-key'];
    const reqPath = (req.url || '').split('?')[0];
    if (upgradeHeader !== 'websocket' || !wsKey || (reqPath !== '/ws' && reqPath !== '/')) {
      socket.destroy();
      return;
    }

    try {
      if (typeof socket.setNoDelay === 'function') socket.setNoDelay(true);
      if (typeof socket.setKeepAlive === 'function') socket.setKeepAlive(true, 15000);
    } catch (_) {}

    const acceptKey = crypto
      .createHash('sha1')
      .update(wsKey + WS_GUID)
      .digest('base64');

    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${acceptKey}`,
      '',
      ''
    ].join('\r\n');

    socket.write(headers);

    const client = {
      id: nextClientId++,
      sessionToken: crypto.randomBytes(12).toString('hex'),
      socket,
      name: 'Võ Sĩ',
      charId: 'nghi',
      skinId: 'default',
      allyId: 'auto',
      roomCode: null,
      slot: 0,
      ready: false,
      isSearching: false,
      rematchReady: false,
      lastPongAt: Date.now(),
      missedPongs: 0,
      recvBuf: Buffer.alloc(0)
    };
    clients.set(client.id, client);

    sendWs(client, {
      type: 'welcome',
      clientId: client.id,
      sessionToken: client.sessionToken,
      rooms: getPublicRoomsList(),
      players: getOnlinePlayersList()
    });
    broadcastOnlinePlayers();

    socket.on('data', (chunk) => {
      client.lastPongAt = Date.now();
      client.missedPongs = 0;
      if (client.recvBuf.length + chunk.length > MAX_WS_RECV_BUF_BYTES) {
        try { socket.destroy(); } catch (_) {}
        return;
      }
      client.recvBuf = Buffer.concat([client.recvBuf, chunk]);
      const parsed = decodeWsFrames(client.recvBuf, MAX_WS_PAYLOAD_BYTES);
      if (parsed.error === 'PAYLOAD_TOO_LARGE') {
        try { socket.destroy(); } catch (_) {}
        return;
      }
      client.recvBuf = parsed.remaining;

      const textQueue = [];
      for (const f of parsed.frames) {
        if (f.opcode === 0x8) {
          socket.end(encodeWsFrame(Buffer.alloc(0), 0x8));
          socket.destroy();
          return;
        }
        if (f.opcode === 0x9) {
          socket.write(encodeWsFrame(f.payload, 0xA));
          continue;
        }
        if (f.opcode === 0xA) {
          continue;
        }
        if (f.opcode === 0x1 || f.opcode === 0x0) {
          textQueue.push(f.payload.toString('utf8'));
        }
      }

      if (textQueue.length === 1) {
        handleMessage(client, textQueue[0]);
      } else if (textQueue.length > 1) {
        let lastPlayerStateIdx = -1;
        let lastCoopEnemiesIdx = -1;
        const parsedMsgs = textQueue.map((raw, idx) => {
          try {
            const msg = JSON.parse(raw);
            if (msg && msg.type === 'player_state') lastPlayerStateIdx = idx;
            else if (msg && msg.type === 'coop_enemies_sync') lastCoopEnemiesIdx = idx;
            return { raw, type: msg && msg.type };
          } catch (_) {
            return { raw, type: null };
          }
        });
        for (let i = 0; i < parsedMsgs.length; i++) {
          const item = parsedMsgs[i];
          if (item.type === 'player_state' && i !== lastPlayerStateIdx) continue;
          if (item.type === 'coop_enemies_sync' && i !== lastCoopEnemiesIdx) continue;
          handleMessage(client, item.raw);
        }
      }
    });

    const cleanup = () => {
      if (!clients.has(client.id)) return;
      clients.delete(client.id);
      if (client.roomCode && client.sessionToken) {
        disconnectedSessions.set(client.sessionToken, {
          roomCode: client.roomCode,
          slot: client.slot,
          name: client.name,
          charId: client.charId,
          skinId: client.skinId,
          allyId: client.allyId,
          expiresAt: Date.now() + 25000
        });
      }
      leaveCurrentRoom(client, 'disconnect');
      broadcastOnlinePlayers();
    };

    socket.on('end', () => {
      cleanup();
      try { socket.destroy(); } catch (_) {}
    });
    socket.on('close', cleanup);
    socket.on('error', cleanup);
  });

  // Giữ kết nối WebSocket qua proxy cloud & dọn kết nối chết không phản hồi pong (chống phòng ma 2/2)
  const hbIntervalMs = Number(options.heartbeatIntervalMs) || 25000;
  const maxMissedPongs = Number(options.maxMissedPongs) || 2;
  const heartbeat = setInterval(() => {
    const now = Date.now();
    for (const [tok, sess] of disconnectedSessions.entries()) {
      if (!sess || sess.expiresAt <= now) disconnectedSessions.delete(tok);
    }
    for (const c of Array.from(clients.values())) {
      if (!c || !c.socket || c.socket.destroyed) continue;
      if ((c.missedPongs || 0) >= maxMissedPongs) {
        clients.delete(c.id);
        leaveCurrentRoom(c, 'timeout');
        broadcastOnlinePlayers();
        try { c.socket.destroy(); } catch (_) {}
        continue;
      }
      c.missedPongs = (c.missedPongs || 0) + 1;
      try { c.socket.write(encodeWsFrame(Buffer.alloc(0), 0x9)); } catch (_) {}
    }
  }, hbIntervalMs);
  if (typeof heartbeat.unref === 'function') heartbeat.unref();
  server.on('close', () => clearInterval(heartbeat));

  return { server, rooms, clients, encodeWsFrame, decodeWsFrames };
}

let defaultInstance = null;
if (require.main === module) {
  defaultInstance = createOnlineServer(__dirname);
  const onListening = () => {
    const addr = defaultInstance.server.address();
    const bindLabel = (addr && typeof addr === 'object') ? `${addr.address}:${addr.port}` : `${HOST}:${PORT}`;
    console.log(`VOVINAM Online Server running at http://localhost:${PORT}/ (bind: ${bindLabel}, WS: ws://localhost:${PORT}/ws)`);
  };
  // Omitting host enables dual-stack (IPv6 [::1] + IPv4 127.0.0.1 / 0.0.0.0) so tools resolving localhost to ::1 (e.g. cloudflared on Windows) connect reliably.
  if (EXPLICIT_HOST) {
    defaultInstance.server.listen(PORT, EXPLICIT_HOST, onListening);
  } else {
    defaultInstance.server.listen(PORT, onListening);
  }
}

module.exports = {
  createOnlineServer,
  encodeWsFrame,
  decodeWsFrames,
  get server() {
    if (!defaultInstance) defaultInstance = createOnlineServer(__dirname);
    return defaultInstance.server;
  }
};
