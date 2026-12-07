import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BOARD,
  BOT_CARD_DISPLAY_MS,
  CARD_READ_GRACE_MS,
  CHANCE_CARDS,
  CITY_EVENTS,
  CITY_EVENT_INTERVAL,
  COMMUNITY_CARDS,
  CONNECT_TIMEOUT_MS,
  FREE_PARK_INDEX,
  GROUP_TILES,
  JAIL_FINE,
  JAIL_INDEX,
  JOIN_TIMEOUT_MS,
  MQTT_BASE_TOPIC,
  MQTT_BROKER,
  MQTT_QOS,
  RENT_TABLE,
  START_BONUS,
  START_MONEY,
  STATION_RENT,
  STEP_DELAY,
  TILE_COUNT,
  UTILITY_MULT,
  formatRp,
  formatRpShort,
  getCityEventDef,
  getEffectiveHouseCost,
  getEffectiveStartBonus,
  getEffectiveUnmortgageCost,
  houseCost,
  isOwnableTile,
  mortgageValue,
  sellHouseValue,
  tilePosition,
  unmortgageCost,
} from "./game/data";
import { GameIcon, PawnIcon, TileIcon } from "./game/icons";
import { LandmarkIcon } from "./game/landmarks";
import { initAudio, isMuted, playSfx, startBgm, stopBgm, toggleMute, type SfxType } from "./game/audio";
import type { BotDifficulty, GameMode, GameState, PawnKey, Player, SavedSession, SeatConfig, TradeOffer } from "./game/types";

interface MqttClientLike {
  connected: boolean;
  subscribe: (topic: string, opts: { qos: number }, cb: (err?: Error | null) => void) => void;
  publish: (topic: string, payload: string, opts: { qos: number }) => void;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  end: (force?: boolean) => void;
  reconnect: () => void;
}

declare global {
  interface Window {
    mqtt?: {
      connect: (broker: string, opts: Record<string, unknown>) => MqttClientLike;
    };
  }
}

const SESSION_KEY = "cty_session_v2";
const PROFILE_KEY = "cty_profile_v1";
const BOT_DIFF_KEY = "cty_bot_diff_v1";
const CITY_EVENT_KEY = "cty_city_events_v1";
const BOT_DIFF_LABEL: Record<BotDifficulty, string> = {
  easy: "Santai",
  normal: "Normal",
  hard: "Agresif",
};

function normalizeBotDifficulty(v: unknown): BotDifficulty {
  if (v === "easy" || v === "normal" || v === "hard") return v;
  return "normal";
}

function loadSavedBotDifficulty(): BotDifficulty {
  try {
    return normalizeBotDifficulty(localStorage.getItem(BOT_DIFF_KEY));
  } catch {
    return "normal";
  }
}

function saveLocalBotDifficulty(diff: BotDifficulty): void {
  try {
    localStorage.setItem(BOT_DIFF_KEY, diff);
  } catch {
    // ignore
  }
}

function loadSavedCityEventsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(CITY_EVENT_KEY);
    if (raw === "false" || raw === "0") return false;
    return true;
  } catch {
    return true;
  }
}

function saveLocalCityEventsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(CITY_EVENT_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}
const ALL_PAWNS: { key: PawnKey; label: string }[] = [
  { key: "car", label: "Mobil" },
  { key: "rocket", label: "Roket" },
  { key: "crown", label: "Mahkota" },
  { key: "cat", label: "Kucing" },
  { key: "dino", label: "Dino" },
  { key: "robot", label: "Robot" },
  { key: "ship", label: "Kapal" },
  { key: "bear", label: "Beruang" },
];
type ChatMood = "taunt" | "sad" | "angry" | "brag" | "plead" | "emote";

interface ChatBubble {
  text: string;
  mood: ChatMood;
}

const CHAT_MOODS: {
  key: ChatMood;
  label: string;
  emojis: string[];
  phrases: string[];
  botReplies: string[];
}[] = [
  {
    key: "taunt",
    label: "😜 Ejek",
    emojis: ["😜", "😈", "🤣", "😏", "🤭", "💸"],
    phrases: [
      "Bayar sewa dong! 😜",
      "Mampir sini yuk! 😈",
      "Dompet aman? 🤣",
      "Kena pajak tuh! 💸",
      "Kena jebakan nih! 🕸️",
      "Selamat menginap! 🚔",
      "Ayo lempar lagi dong! 🤭",
    ],
    botReplies: [
      "Cuma segitu doang? 😎",
      "Awas kuborong semua! 😈",
      "Saldo masih tebal kok 💸",
      "Lihat nanti ya! 😜",
    ],
  },
  {
    key: "sad",
    label: "😭 Sedih",
    emojis: ["😭", "🥺", "😢", "😩", "💔", "🥀"],
    phrases: [
      "Uangku habis 😭",
      "Jangan bangkrut dulu 🥺",
      "Nasib dompet tipis 😢",
      "Kena sewa lagi deh 😩",
      "Mau pulang aja... 😿",
      "Gadai semua deh 📉",
      "Tolong aku! 💔",
    ],
    botReplies: [
      "Cup cup jangan nangis 😜",
      "Wkwk makanya hati-hati! 🤣",
      "Masih ada kesempatan kok! 🥺",
    ],
  },
  {
    key: "angry",
    label: "😡 Marah",
    emojis: ["😡", "😤", "🤬", "💢", "⚡", "🔥"],
    phrases: [
      "Curang nih! 😡",
      "Awas balas dendam! 😤",
      "Kesel banget! 🤬",
      "Kenapa ke situ terus?! 💢",
      "Dadu gak adil! 🎲",
      "Kok penjara terus sih?! ⛓️",
      "Tunggu pembalasanku! ⚡",
    ],
    botReplies: [
      "Sabar bos, baru pemanasan! 😂",
      "Jangan marah-marah dong 😜",
      "Mainnya santai aja! 🔥",
    ],
  },
  {
    key: "brag",
    label: "😎 Pamer",
    emojis: ["😎", "👑", "🤑", "🏰", "💎", "🚀"],
    phrases: [
      "Sultan lewat! 😎",
      "Hotelku banyak nih! 🏰",
      "Uang gak berseri! 🤑",
      "Siap-siap bayar mahal! 👑",
      "Semua bakal kubeli! 💎",
    ],
    botReplies: [
      "Wah sombong amat! 😅",
      "Jangan lupa kena pajak! 💸",
      "Awas nanti bangkrut lho! 😜",
      "Tunggu aku bangun hotel! 🏰",
    ],
  },
  {
    key: "plead",
    label: "🙏 Rayu",
    emojis: ["🙏", "😅", "🤝", "🍀", "😇", "🫶"],
    phrases: [
      "Ampun jangan mahal! 🙏",
      "Tukar properti yuk? 🤝",
      "Minta diskon dong 😅",
      "Semoga dadu hoki! 🍀",
      "Kasihani aku dong 😇",
    ],
    botReplies: [
      "No diskon di sini! 😈",
      "Ajukan tawaran aja! 🤝",
      "Semoga beruntung ya! 🍀",
      "Bayar tetap bayar! 😎",
    ],
  },
  {
    key: "emote",
    label: "😱 Emosi",
    emojis: ["😱", "🤯", "😮‍💨", "🥳", "🎉", "💪"],
    phrases: [
      "Jantung copot! 😱",
      "Hoki banget gila! 🤯",
      "Nyaris aja kena! 😮‍💨",
      "Deg-degan parah! 💓",
      "Menang tipis nih! 🏆",
      "Mantap jiwa! 🎉",
      "Semangat terus! 💪",
    ],
    botReplies: [
      "Seru banget ini! 🎉",
      "Gas terus! 💪",
      "Bikin deg-degan! 😱",
      "Hoki nih! 🔥",
    ],
  },
];

function genCode(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 4; i++) {
    s += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  return s;
}

function normalizeCode(raw: string): string {
  return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function cloneState(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

function isValidPawn(p: unknown): p is PawnKey {
  return (
    p === "car" ||
    p === "rocket" ||
    p === "crown" ||
    p === "cat" ||
    p === "dino" ||
    p === "robot" ||
    p === "ship" ||
    p === "bear"
  );
}

function pickDistinctPawns(usedList: PawnKey[], count: number): PawnKey[] {
  const pool: PawnKey[] = ["car", "rocket", "crown", "cat", "dino", "robot", "ship", "bear"];
  const available = pool.filter((p) => !usedList.includes(p));
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = available[i];
    available[i] = available[j];
    available[j] = tmp;
  }
  const picked: PawnKey[] = available.slice(0, count);
  while (picked.length < count) {
    picked.push(pool[picked.length % pool.length]);
  }
  return picked;
}

function createShuffledDeck(length: number, avoidFirstIdx: number | null): number[] {
  const arr: number[] = [];
  for (let i = 0; i < length; i++) arr.push(i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (arr.length > 1 && avoidFirstIdx !== null && arr[0] === avoidFirstIdx) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}

function ensureDecks(targetState: GameState): void {
  if (!Array.isArray(targetState.chanceDeck)) {
    targetState.chanceDeck = createShuffledDeck(CHANCE_CARDS.length, targetState.lastChanceIdx);
  }
  if (!Array.isArray(targetState.communityDeck)) {
    targetState.communityDeck = createShuffledDeck(COMMUNITY_CARDS.length, targetState.lastCommunityIdx);
  }
}

function is2v2State(targetState: GameState | null): boolean {
  return !!(targetState && targetState.mode === "2v2" && Array.isArray(targetState.players) && targetState.players.length === 4);
}

function isSameTeam(idxA: number | null, idxB: number | null, targetState: GameState | null): boolean {
  if (!targetState || idxA === null || idxB === null) return false;
  if (idxA === idxB) return true;
  if (!is2v2State(targetState)) return false;
  const pa = targetState.players[idxA];
  const pb = targetState.players[idxB];
  return !!(pa && pb && pa.team === pb.team);
}

function ensureStateDefaults(targetState: GameState): void {
  ensureDecks(targetState);
  if (!Array.isArray(targetState.mortgaged) || targetState.mortgaged.length !== TILE_COUNT) {
    targetState.mortgaged = new Array(TILE_COUNT).fill(false);
  }
  const count = Array.isArray(targetState.players) ? targetState.players.length : 2;
  targetState.mode = targetState.mode === "2v2" && count === 4 ? "2v2" : count > 2 ? "ffa" : "1v1";
  targetState.botDifficulty = normalizeBotDifficulty(targetState.botDifficulty);
  const defaultPawns: PawnKey[] = ["car", "rocket", "crown", "cat"];

  for (let i = 0; i < count; i++) {
    const pl = targetState.players[i];
    if (pl) {
      if (typeof pl.jailTurns !== "number") pl.jailTurns = 0;
      if (typeof pl.jailCards !== "number") pl.jailCards = 0;
      if (!isValidPawn(pl.pawn)) pl.pawn = defaultPawns[i % 4];
      if (typeof pl.team !== "number") pl.team = targetState.mode === "2v2" ? (i < 2 ? 0 : 1) : i;
      if (typeof pl.isBot !== "boolean") pl.isBot = false;
      if (typeof pl.bankrupt !== "boolean") pl.bankrupt = false;
    }
  }
  if (!Array.isArray(targetState.stats) || targetState.stats.length !== count) {
    const oldStats = Array.isArray(targetState.stats) ? targetState.stats : [];
    targetState.stats = [];
    for (let i = 0; i < count; i++) {
      targetState.stats.push(oldStats[i] || { rolls: 0, rentPaid: 0, rentEarned: 0, taxPaid: 0, cardsDrawn: 0 });
    }
  }
  if (typeof targetState.doublesCount !== "number") targetState.doublesCount = 0;
  if (typeof targetState.extraTurn !== "boolean") targetState.extraTurn = false;
  if (typeof targetState.cardLandingPending !== "boolean") targetState.cardLandingPending = false;
  if (typeof targetState.freeParkPot !== "number" || targetState.freeParkPot < 0) targetState.freeParkPot = 0;
  if (targetState.tradeOffer === undefined) targetState.tradeOffer = null;
  if (typeof targetState.botTradeCooldown !== "number" || targetState.botTradeCooldown < 0) {
    targetState.botTradeCooldown = 0;
  }
  if (targetState.winReason === undefined) targetState.winReason = "";
  if (targetState.winnerTeam === undefined) targetState.winnerTeam = null;
  if (typeof targetState.cityEventsEnabled !== "boolean") targetState.cityEventsEnabled = true;
  if (targetState.cityEvent === undefined) targetState.cityEvent = null;
  if (typeof targetState.cityEventNextRoll !== "number" || targetState.cityEventNextRoll < CITY_EVENT_INTERVAL) {
    targetState.cityEventNextRoll = CITY_EVENT_INTERVAL;
  }
}

function getLivingTeammate(s: GameState | null, playerIdx: number): number | null {
  if (!is2v2State(s) || !s) return null;
  const p = s.players[playerIdx];
  if (!p) return null;
  for (let i = 0; i < s.players.length; i++) {
    if (i !== playerIdx && s.players[i] && !s.players[i].bankrupt && s.players[i].team === p.team) {
      return i;
    }
  }
  return null;
}

function getGroupProgress(s: GameState, playerIdx: number, tileIdx: number) {
  const tile = BOARD[tileIdx];
  if (!tile || !tile.group || !GROUP_TILES[tile.group]) {
    return { owned: 0, selfOwned: 0, total: 0, complete: false, anyMortgaged: false };
  }
  const list = GROUP_TILES[tile.group];
  let owned = 0;
  let selfOwned = 0;
  let anyMortgaged = false;
  for (let i = 0; i < list.length; i++) {
    const idx = list[i];
    const owner = s.owners[idx];
    if (owner !== null && isSameTeam(owner, playerIdx, s)) owned++;
    if (owner === playerIdx) selfOwned++;
    if (s.mortgaged && s.mortgaged[idx]) anyMortgaged = true;
  }
  return {
    owned,
    selfOwned,
    total: list.length,
    complete: owned === list.length,
    anyMortgaged,
  };
}

function getEffectiveRent(s: GameState, tileIdx: number): number {
  const tile = BOARD[tileIdx];
  if (!tile || !isOwnableTile(tile) || !tile.price) return 0;
  if (s.mortgaged && s.mortgaged[tileIdx]) return 0;
  const owner = s.owners[tileIdx];
  let rent = 0;

  if (tile.type === "station") {
    const count = owner !== null ? getGroupProgress(s, owner, tileIdx).owned : 1;
    const tier = Math.max(1, Math.min(STATION_RENT.length, count));
    rent = STATION_RENT[tier - 1];
  } else if (tile.type === "utility") {
    const count = owner !== null ? getGroupProgress(s, owner, tileIdx).owned : 1;
    const tier = Math.max(1, Math.min(UTILITY_MULT.length, count));
    const diceSum = s.dice1 && s.dice2 ? s.dice1 + s.dice2 : 7;
    rent = UTILITY_MULT[tier - 1] * diceSum;
  } else {
    const r = RENT_TABLE[tile.price];
    if (!r) return 0;
    const buildings = s.buildings[tileIdx];
    if (buildings === 4) rent = r.hotel;
    else if (buildings === 3) rent = r.h3;
    else if (buildings === 2) rent = r.h2;
    else if (buildings === 1) rent = r.h1;
    else if (owner !== null && getGroupProgress(s, owner, tileIdx).complete) {
      rent = r.base * 2;
    } else {
      rent = r.base;
    }
  }

  if (s.cityEvent === "tourism" && tile.type === "property") {
    rent = Math.round((rent * 1.25) / 1000) * 1000;
  } else if (s.cityEvent === "transport" && (tile.type === "station" || tile.type === "utility")) {
    rent = Math.round((rent * 1.5) / 1000) * 1000;
  } else if (s.cityEvent === "recession") {
    rent = Math.round((rent * 0.75) / 1000) * 1000;
  }
  return rent;
}

function loadSavedProfile(): { name: string; pawn: PawnKey } {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") as { name?: string; pawn?: string };
    return {
      name: String(raw.name || "").slice(0, 14),
      pawn: isValidPawn(raw.pawn) ? raw.pawn : "car",
    };
  } catch {
    return { name: "", pawn: "car" };
  }
}

function saveLocalProfile(name: string, pawn: PawnKey): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: name.trim().slice(0, 14), pawn }));
  } catch {
    // ignore
  }
}

function loadSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (!parsed || !parsed.state || !Array.isArray(parsed.state.players)) return null;
    if (!Array.isArray(parsed.state.owners) || parsed.state.owners.length !== TILE_COUNT) return null;
    if (parsed.state.winner !== null) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearSavedSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function createInitialState(
  p0Profile: { name: string; pawn: PawnKey },
  seatConfigs: SeatConfig[],
  mode: GameMode,
  botDifficulty: BotDifficulty = "normal",
  cityEventsEnabled = true
): GameState {
  const diff = normalizeBotDifficulty(botDifficulty);
  const totalPlayers = Math.max(2, Math.min(4, seatConfigs.length));
  const gameMode: GameMode = mode === "2v2" && totalPlayers === 4 ? "2v2" : totalPlayers > 2 ? "ffa" : "1v1";
  const p0Pawn: PawnKey = isValidPawn(p0Profile.pawn) ? p0Profile.pawn : "car";
  const p0Name = p0Profile.name.trim() || "Pemain 1";

  const usedPawns: PawnKey[] = [p0Pawn];
  const players: Player[] = [
    {
      name: p0Name,
      money: START_MONEY,
      pos: 0,
      jailTurns: 0,
      jailCards: 0,
      pawn: p0Pawn,
      team: 0,
      isBot: false,
      bankrupt: false,
    },
  ];

  for (let i = 1; i < totalPlayers; i++) {
    const cfg = seatConfigs[i] || { kind: "bot", name: "" };
    const isBot = cfg.kind === "bot";
    let pawn: PawnKey;
    if (cfg.pawn && isValidPawn(cfg.pawn) && !usedPawns.includes(cfg.pawn)) {
      pawn = cfg.pawn;
    } else {
      pawn = pickDistinctPawns(usedPawns, 1)[0];
    }
    usedPawns.push(pawn);

    const rawName = (cfg.name || "").trim().slice(0, 14);
    let fallbackName: string;
    if (gameMode === "2v2") {
      if (i === 1) fallbackName = isBot ? "Bot Rekan" : "Rekan";
      else if (i === 2) fallbackName = isBot ? "Bot Alpha" : "Pemain 3";
      else fallbackName = isBot ? "Bot Beta" : "Pemain 4";
    } else {
      fallbackName = isBot ? `Bot ${i}` : `Pemain ${i + 1}`;
    }

    players.push({
      name: rawName || fallbackName,
      money: START_MONEY,
      pos: 0,
      jailTurns: 0,
      jailCards: 0,
      pawn,
      team: gameMode === "2v2" ? (i < 2 ? 0 : 1) : i,
      isBot,
      bankrupt: false,
    });
  }

  const hasBots = players.some((pl) => pl.isBot);
  const botSuffix = hasBots ? ` (Bot: ${BOT_DIFF_LABEL[diff]})` : "";
  let startMsg: string;
  if (gameMode === "2v2") {
    startMsg = `Mode 2 vs 2 dimulai (${formatRp(START_MONEY)})${botSuffix}! Tim A (${players[0].name} & ${players[1].name}) vs Tim B (${players[2].name} & ${players[3].name}).`;
  } else if (totalPlayers > 2) {
    startMsg = `Mode ${totalPlayers} Pemain dimulai (${formatRp(START_MONEY)})${botSuffix}. ${players[0].name} jalan lebih dulu.`;
  } else {
    startMsg = `Permainan dimulai (${formatRp(START_MONEY)})${botSuffix}. ${players[0].name} jalan lebih dulu.`;
  }

  const stats = players.map(() => ({ rolls: 0, rentPaid: 0, rentEarned: 0, taxPaid: 0, cardsDrawn: 0 }));

  return {
    mode: gameMode,
    botDifficulty: diff,
    cityEventsEnabled,
    cityEvent: null,
    cityEventNextRoll: CITY_EVENT_INTERVAL,
    currency: "IDR",
    players,
    owners: new Array(TILE_COUNT).fill(null),
    buildings: new Array(TILE_COUNT).fill(0),
    mortgaged: new Array(TILE_COUNT).fill(false),
    turn: 0,
    phase: "roll",
    dice1: null,
    dice2: null,
    doublesCount: 0,
    extraTurn: false,
    pendingIndex: null,
    winner: null,
    winnerTeam: null,
    winReason: "",
    cardPopup: null,
    cardLandingPending: false,
    freeParkPot: 0,
    tradeOffer: null,
    botTradeCooldown: 0,
    stats,
    chanceDeck: createShuffledDeck(CHANCE_CARDS.length, null),
    communityDeck: createShuffledDeck(COMMUNITY_CARDS.length, null),
    lastChanceIdx: null,
    lastCommunityIdx: null,
    log: [startMsg],
  };
}

function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(<b>.*?<\/b>)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("<b>") && part.endsWith("</b>")) {
      return <b key={idx}>{part.slice(3, -4)}</b>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const DICE_PIPS: Record<number, [number, number][]> = {
  1: [[12, 12]],
  2: [
    [6.5, 6.5],
    [17.5, 17.5],
  ],
  3: [
    [6.5, 6.5],
    [12, 12],
    [17.5, 17.5],
  ],
  4: [
    [6.5, 6.5],
    [17.5, 6.5],
    [6.5, 17.5],
    [17.5, 17.5],
  ],
  5: [
    [6.5, 6.5],
    [17.5, 6.5],
    [12, 12],
    [6.5, 17.5],
    [17.5, 17.5],
  ],
  6: [
    [6.5, 6],
    [17.5, 6],
    [6.5, 12],
    [17.5, 12],
    [6.5, 18],
    [17.5, 18],
  ],
};

function DiceFace({ value }: { value: number | null }) {
  if (!value || value < 1 || value > 6) {
    return <>{"\u2014"}</>;
  }
  const pips = DICE_PIPS[value] || DICE_PIPS[1];
  return (
    <svg viewBox="0 0 24 24" aria-label={`Dadu ${value}`}>
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={2.35} fill="currentColor" />
      ))}
    </svg>
  );
}

export default function App() {
  const initialProfile = loadSavedProfile();

  const [screen, setScreen] = useState<"lobby" | "game">("lobby");
  const [statusText, setStatusText] = useState("Luring");
  const [muted, setMuted] = useState<boolean>(() => isMuted());
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);
  const [fourFormat, setFourFormat] = useState<"ffa" | "2v2">("ffa");
  const [seatConfigs, setSeatConfigs] = useState<SeatConfig[]>([
    { kind: "player", name: "Pemain 1" },
    { kind: "bot", name: "Bot 1" },
    { kind: "bot", name: "Bot 2" },
    { kind: "bot", name: "Bot 3" },
  ]);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>(() => loadSavedBotDifficulty());
  const [cityEventsEnabled, setCityEventsEnabled] = useState<boolean>(() => loadSavedCityEventsEnabled());
  const [eventInfoOpen, setEventInfoOpen] = useState(false);
  const [lobbyWaitInfo, setLobbyWaitInfo] = useState<{ joined: number; totalHumans: number; names: string[] } | null>(null);
  const [playerName, setPlayerName] = useState(initialProfile.name);
  const [selectedPawn, setSelectedPawn] = useState<PawnKey>(initialProfile.pawn);
  const [joinCode, setJoinCode] = useState("");
  const [roomCodeText, setRoomCodeText] = useState("");
  const [lobbyButtonsDisabled, setLobbyButtonsDisabled] = useState(false);
  const [lobbyHint, setLobbyHint] = useState(
    "Pilih jumlah pemain (2–4), tentukan Player atau Bot, lalu main lokal atau buat room online."
  );
  const [savedSession, setSavedSession] = useState<SavedSession | null>(() => loadSavedSession());

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [myIndex, setMyIndex] = useState(0);
  const [netBar, setNetBar] = useState<{ show: boolean; text: string }>({ show: false, text: "" });
  const [deedIndex, setDeedIndex] = useState<number | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [gameoverDismissed, setGameoverDismissed] = useState(false);
  const [bumpPlayers, setBumpPlayers] = useState<Record<number, number>>({});
  const [emotes, setEmotes] = useState<Record<number, ChatBubble>>({});
  const [chatMood, setChatMood] = useState<ChatMood>("taunt");
  const [chatInput, setChatInput] = useState("");
  const [moneyDeltas, setMoneyDeltas] = useState<{ id: number; playerIdx: number; diff: number }[]>([]);
  const [diceAnim, setDiceAnim] = useState<{ d1: number; d2: number } | null>(null);
  const [diceLandKey, setDiceLandKey] = useState(0);

  const [cardReadyToAck, setCardReadyToAck] = useState(false);
  const [botCardCountdown, setBotCardCountdown] = useState<number>(Math.ceil(BOT_CARD_DISPLAY_MS / 1000));

  const [tradeComposerOpen, setTradeComposerOpen] = useState(false);
  const [aidModalOpen, setAidModalOpen] = useState(false);
  const [selectedTradeTarget, setSelectedTradeTarget] = useState<number | null>(null);
  const [tradeDraft, setTradeDraft] = useState<{
    offerProps: number[];
    offerCash: number;
    wantProps: number[];
    wantCash: number;
  }>({ offerProps: [], offerCash: 0, wantProps: [], wantCash: 0 });

  // Mutable refs for timers, MQTT, and async animation callbacks
  const stateRef = useRef<GameState | null>(null);
  const mqttClientRef = useRef<MqttClientLike | null>(null);
  const stateTopicRef = useRef("");
  const actionTopicRef = useRef("");
  const isHostRef = useRef(false);
  const myIndexRef = useRef(0);
  const roomCodeRef = useRef("");
  const connReadyRef = useRef(false);
  const offlineModeRef = useRef(false);
  const uidRef = useRef(`u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`);
  const playerCountRef = useRef<2 | 3 | 4>(2);
  const fourFormatRef = useRef<"ffa" | "2v2">("ffa");
  const seatConfigsRef = useRef<SeatConfig[]>(seatConfigs);
  const seatClientsRef = useRef<(string | null)[]>([]);
  const waitingSeatsRef = useRef<SeatConfig[]>([]);
  const waitingModeRef = useRef<GameMode>("1v1");
  const botDifficultyRef = useRef<BotDifficulty>(botDifficulty);
  const waitingBotDifficultyRef = useRef<BotDifficulty>(botDifficulty);
  const cityEventsEnabledRef = useRef<boolean>(cityEventsEnabled);
  const waitingCityEventsEnabledRef = useRef<boolean>(cityEventsEnabled);
  const animatingRef = useRef(false);
  const pendingStateRef = useRef<GameState | null>(null);
  const connectTimerRef = useRef<number | null>(null);
  const joinTimerRef = useRef<number | null>(null);
  const botTimerRef = useRef<number | null>(null);
  const cardTimerRef = useRef<number | null>(null);
  const diceTimerRef = useRef<number | null>(null);
  const moveTimerRef = useRef<number | null>(null);
  const landingTimerRef = useRef<number | null>(null);
  const moveRunIdRef = useRef(0);
  const lastCardKeyRef = useRef("");
  const cardShownAtRef = useRef(0);
  const prevMoneyRef = useRef<(number | null)[]>([null, null, null, null]);
  const deltaIdRef = useRef(1);
  const emoteTimersRef = useRef<(number | null)[]>([null, null, null, null]);
  const logRef = useRef<HTMLDivElement | null>(null);
  const playerProfileRef = useRef<{ name: string; pawn: PawnKey }>({
    name: initialProfile.name,
    pawn: initialProfile.pawn,
  });

  useEffect(() => {
    playerProfileRef.current = { name: playerName, pawn: selectedPawn };
  }, [playerName, selectedPawn]);

  useEffect(() => {
    playerCountRef.current = playerCount;
  }, [playerCount]);

  useEffect(() => {
    fourFormatRef.current = fourFormat;
  }, [fourFormat]);

  useEffect(() => {
    seatConfigsRef.current = seatConfigs;
  }, [seatConfigs]);

  useEffect(() => {
    botDifficultyRef.current = botDifficulty;
  }, [botDifficulty]);

  useEffect(() => {
    cityEventsEnabledRef.current = cityEventsEnabled;
  }, [cityEventsEnabled]);

  const getLobbySetup = useCallback(() => {
    const cnt = playerCountRef.current;
    const fmt = fourFormatRef.current;
    const mode: GameMode = cnt === 4 && fmt === "2v2" ? "2v2" : cnt > 2 ? "ffa" : "1v1";
    const activeSeats: SeatConfig[] = seatConfigsRef.current.slice(0, cnt).map((seat, idx) =>
      idx === 0
        ? {
            kind: "player",
            name: playerProfileRef.current.name.trim() || "Pemain 1",
            pawn: playerProfileRef.current.pawn,
          }
        : { ...seat }
    );
    return { count: cnt, mode, seats: activeSeats };
  }, []);

  const getLocalActorIndex = useCallback((s: GameState | null): number => {
    if (!s || !Array.isArray(s.players) || s.players.length === 0) return myIndexRef.current;
    if (!offlineModeRef.current) return myIndexRef.current;
    if (s.tradeOffer && s.players[s.tradeOffer.to] && !s.players[s.tradeOffer.to].isBot && !s.players[s.tradeOffer.to].bankrupt) {
      return s.tradeOffer.to;
    }
    const turnPl = s.players[s.turn];
    if (turnPl && !turnPl.isBot && !turnPl.bankrupt) return s.turn;
    const firstHuman = s.players.findIndex((pl) => pl && !pl.isBot && !pl.bankrupt);
    return firstHuman !== -1 ? firstHuman : 0;
  }, []);

  const clearConnectTimer = () => {
    if (connectTimerRef.current !== null) {
      clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
  };
  const clearJoinTimer = () => {
    if (joinTimerRef.current !== null) {
      clearTimeout(joinTimerRef.current);
      joinTimerRef.current = null;
    }
  };
  const clearBotTimer = () => {
    if (botTimerRef.current !== null) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  };
  const clearCardTimer = () => {
    if (cardTimerRef.current !== null) {
      clearInterval(cardTimerRef.current);
      cardTimerRef.current = null;
    }
  };
  const clearDiceTimer = () => {
    if (diceTimerRef.current !== null) {
      clearTimeout(diceTimerRef.current);
      diceTimerRef.current = null;
    }
  };
  const clearMoveTimers = () => {
    moveRunIdRef.current += 1;
    if (moveTimerRef.current !== null) {
      clearTimeout(moveTimerRef.current);
      moveTimerRef.current = null;
    }
    if (landingTimerRef.current !== null) {
      clearTimeout(landingTimerRef.current);
      landingTimerRef.current = null;
    }
  };

  const cleanupMqtt = useCallback(() => {
    clearConnectTimer();
    clearJoinTimer();
    if (mqttClientRef.current) {
      try {
        mqttClientRef.current.end(true);
      } catch {
        // ignore
      }
      mqttClientRef.current = null;
    }
  }, []);

  const saveSessionToStorage = useCallback((s: GameState | null) => {
    if (!s) return;
    if (s.winner !== null) {
      clearSavedSession();
      setSavedSession(null);
      return;
    }
    try {
      const payload: SavedSession = {
        roomCode: roomCodeRef.current,
        isHost: isHostRef.current,
        myIndex: myIndexRef.current,
        offlineMode: offlineModeRef.current,
        state: s,
        savedAt: Date.now(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      setSavedSession(payload);
    } catch {
      // ignore
    }
  }, []);

  const commitState = useCallback(
    (next: GameState) => {
      ensureStateDefaults(next);
      const copy = cloneState(next);
      stateRef.current = copy;

      // Money delta popups
      for (let i = 0; i < copy.players.length; i++) {
        const pl = copy.players[i];
        if (!pl.bankrupt && prevMoneyRef.current[i] !== null && prevMoneyRef.current[i] !== pl.money) {
          const diff = pl.money - (prevMoneyRef.current[i] as number);
          const id = deltaIdRef.current++;
          setMoneyDeltas((prev) => [...prev, { id, playerIdx: i, diff }]);
          window.setTimeout(() => {
            setMoneyDeltas((prev) => prev.filter((d) => d.id !== id));
          }, 1350);
        }
        prevMoneyRef.current[i] = pl.money;
      }

      setGameState(copy);
      saveSessionToStorage(copy);
    },
    [saveSessionToStorage]
  );

  const sendToGuest = useCallback((obj: Record<string, unknown>) => {
    if (offlineModeRef.current) return;
    if (mqttClientRef.current && mqttClientRef.current.connected && stateTopicRef.current) {
      try {
        mqttClientRef.current.publish(stateTopicRef.current, JSON.stringify(obj), { qos: MQTT_QOS });
      } catch {
        // ignore
      }
    }
  }, []);

  const sendToHost = useCallback((obj: Record<string, unknown>) => {
    if (offlineModeRef.current) return;
    if (mqttClientRef.current && mqttClientRef.current.connected && actionTopicRef.current) {
      try {
        mqttClientRef.current.publish(actionTopicRef.current, JSON.stringify(obj), { qos: MQTT_QOS });
      } catch {
        // ignore
      }
    } else if (stateRef.current && !offlineModeRef.current) {
      setNetBar({ show: true, text: "Koneksi sedang terputus — belum bisa mengirim aksi." });
    }
  }, []);

  const sendSfx = useCallback(
    (type: SfxType) => {
      if (isHostRef.current && !offlineModeRef.current) {
        sendToGuest({ type: "sfx", sfx: type });
      }
    },
    [sendToGuest]
  );

  const triggerBump = useCallback((playerIdx: number) => {
    setBumpPlayers((prev) => ({ ...prev, [playerIdx]: (prev[playerIdx] || 0) + 1 }));
  }, []);

  const triggerDiceRollAnim = useCallback((finalD1: number, finalD2: number, onDone?: () => void) => {
    clearDiceTimer();
    playSfx("dice");

    let step = 0;
    const totalSteps = 5;
    let prev1 = finalD1;
    let prev2 = finalD2;

    const tick = () => {
      if (step >= totalSteps) {
        diceTimerRef.current = null;
        setDiceAnim(null);
        setDiceLandKey((k) => k + 1);
        if (onDone) onDone();
        return;
      }

      const next1 = ((prev1 + 1 + Math.floor(Math.random() * 5)) % 6) + 1;
      const next2 = ((prev2 + 1 + Math.floor(Math.random() * 5)) % 6) + 1;
      prev1 = next1;
      prev2 = next2;
      setDiceAnim({ d1: next1, d2: next2 });
      step++;
      diceTimerRef.current = window.setTimeout(tick, 65);
    };

    tick();
  }, []);

  const showEmote = useCallback((playerIdx: number, text: string, mood: ChatMood = "emote") => {
    if (emoteTimersRef.current[playerIdx]) {
      clearTimeout(emoteTimersRef.current[playerIdx] as number);
    }
    playSfx("chat");
    setEmotes((prev) => ({ ...prev, [playerIdx]: { text, mood } }));
    const duration = text.length <= 4 ? 2400 : 3500;
    emoteTimersRef.current[playerIdx] = window.setTimeout(() => {
      setEmotes((prev) => {
        const next = { ...prev };
        delete next[playerIdx];
        return next;
      });
      emoteTimersRef.current[playerIdx] = null;
    }, duration);
  }, []);

  const emitChatBubble = useCallback(
    (playerIdx: number, text: string, mood: ChatMood) => {
      showEmote(playerIdx, text, mood);
      if (!offlineModeRef.current && isHostRef.current) {
        sendToGuest({ type: "emote", player: playerIdx, emoji: text, mood });
      }
    },
    [sendToGuest, showEmote]
  );

  // Card popup timer effect
  useEffect(() => {
    const card = gameState?.cardPopup;
    if (!card) {
      clearCardTimer();
      lastCardKeyRef.current = "";
      setCardReadyToAck(false);
      return;
    }

    const key = `${card.type}|${card.title}|${card.iconKey}|${card.body}`;
    if (key === lastCardKeyRef.current) return;

    lastCardKeyRef.current = key;
    cardShownAtRef.current = Date.now();
    setCardReadyToAck(false);
    setBotCardCountdown(Math.ceil(BOT_CARD_DISPLAY_MS / 1000));
    clearCardTimer();

    cardTimerRef.current = window.setInterval(() => {
      const cur = stateRef.current;
      if (!cur || !cur.cardPopup) {
        clearCardTimer();
        return;
      }
      const elapsed = Date.now() - cardShownAtRef.current;
      if (elapsed >= CARD_READ_GRACE_MS) {
        setCardReadyToAck(true);
      }
      const curActive = cur.players[cur.turn];
      const curIsBot = !!(curActive && curActive.isBot);
      if (curIsBot) {
        setBotCardCountdown(Math.max(1, Math.ceil((BOT_CARD_DISPLAY_MS - elapsed) / 1000)));
      }
      if (elapsed >= BOT_CARD_DISPLAY_MS && !curIsBot) {
        clearCardTimer();
      }
    }, 250);

    return () => clearCardTimer();
  }, [gameState?.cardPopup]);

  // Auto-scroll log
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [gameState?.log.length]);

  const addLog = (s: GameState, text: string) => {
    s.log.push(text);
    while (s.log.length > 40) s.log.shift();
  };

  // Forward-declared ref for bot scheduling inside broadcastState
  const scheduleBotRef = useRef<() => void>(() => {});

  const broadcastState = useCallback(
    (next: GameState) => {
      commitState(next);
      if (isHostRef.current && !offlineModeRef.current) {
        sendToGuest({ type: "state", state: stateRef.current, seatClients: seatClientsRef.current });
      }
      scheduleBotRef.current();
    },
    [commitState, sendToGuest]
  );

  const getTotalLiquidationValue = (s: GameState, playerIdx: number): number => {
    let total = 0;
    for (let i = 0; i < TILE_COUNT; i++) {
      const price = BOARD[i].price;
      if (s.owners[i] === playerIdx && isOwnableTile(BOARD[i]) && price) {
        total += (s.buildings[i] || 0) * sellHouseValue(price);
        if (!s.mortgaged[i]) total += mortgageValue(price);
      }
    }
    return total;
  };

  const getTeamLivingPlayers = (s: GameState, team: number): number[] => {
    const res: number[] = [];
    for (let i = 0; i < s.players.length; i++) {
      const pl = s.players[i];
      if (pl && pl.team === team && !pl.bankrupt) res.push(i);
    }
    return res;
  };

  const getNextActiveTurn = (s: GameState, fromIdx: number): number => {
    if (is2v2State(s)) {
      const order = [0, 2, 1, 3];
      let pos = order.indexOf(fromIdx);
      if (pos === -1) pos = 0;
      for (let step = 1; step <= order.length; step++) {
        const cand = order[(pos + step) % order.length];
        if (s.players[cand] && !s.players[cand].bankrupt) return cand;
      }
      return 0;
    }
    const total = s.players.length;
    for (let step = 1; step <= total; step++) {
      const cand = (fromIdx + step) % total;
      if (s.players[cand] && !s.players[cand].bankrupt) return cand;
    }
    return 0;
  };

  const endTurn = useCallback(
    (s: GameState, forceAdvance?: boolean) => {
      const cur = s.players[s.turn];
      if (!forceAdvance && s.extraTurn && cur && !cur.bankrupt && cur.jailTurns === 0 && s.winner === null) {
        s.extraTurn = false;
        s.phase = "roll";
        s.pendingIndex = null;
        addLog(s, `${cur.name} mendapat giliran ekstra karena dadu kembar!`);
        broadcastState(s);
        return;
      }

      s.extraTurn = false;
      s.doublesCount = 0;
      s.botTradeCooldown = Math.max(0, (s.botTradeCooldown || 0) - 1);

      if (s.cityEventsEnabled !== false && s.cityEvent === "free_park") {
        s.freeParkPot = (s.freeParkPot || 0) + 15000;
      }

      if (s.cityEventsEnabled !== false && s.winner === null) {
        let minRolls = Infinity;
        for (let i = 0; i < s.players.length; i++) {
          if (s.players[i] && !s.players[i].bankrupt) {
            const r = s.stats?.[i]?.rolls || 0;
            if (r < minRolls) minRolls = r;
          }
        }
        const target = s.cityEventNextRoll || CITY_EVENT_INTERVAL;
        if (minRolls !== Infinity && minRolls >= target) {
          const pool = CITY_EVENTS.filter((ev) => ev.id !== s.cityEvent);
          const picked = pool[Math.floor(Math.random() * pool.length)] || CITY_EVENTS[0];
          s.cityEvent = picked.id;
          s.cityEventNextRoll = target + CITY_EVENT_INTERVAL;
          addLog(s, `Event Kota Baru (Putaran ${target}): ${picked.title} \u2014 ${picked.desc}`);
          playSfx("card");
          sendSfx("card");
        }
      }

      s.turn = getNextActiveTurn(s, s.turn);
      s.phase = "roll";
      s.pendingIndex = null;
      broadcastState(s);
    },
    [broadcastState, sendSfx]
  );

  const eliminatePlayer = useCallback(
    (s: GameState, playerIdx: number, reasonText: string): boolean => {
      const p = s.players[playerIdx];
      p.bankrupt = true;
      p.money = 0;
      p.jailTurns = 0;
      p.jailCards = 0;

      for (let i = 0; i < TILE_COUNT; i++) {
        if (s.owners[i] === playerIdx) {
          s.owners[i] = null;
          s.buildings[i] = 0;
          s.mortgaged[i] = false;
        }
      }

      if (is2v2State(s)) {
        const remaining = getTeamLivingPlayers(s, p.team);
        if (remaining.length === 0) {
          const winTeam = 1 - p.team;
          const winAlive = getTeamLivingPlayers(s, winTeam);
          s.winnerTeam = winTeam;
          s.winner = winAlive.length > 0 ? winAlive[0] : p.team === 0 ? 2 : 0;
          s.phase = "over";
          s.extraTurn = false;
          s.doublesCount = 0;
          s.tradeOffer = null;
          s.winReason = reasonText;
          addLog(s, `Tim ${winTeam === 0 ? "A" : "B"} menang! ${reasonText}`);
          broadcastState(s);
          return true;
        }

        s.extraTurn = false;
        s.doublesCount = 0;
        s.tradeOffer = null;
        s.pendingIndex = null;
        addLog(
          s,
          `${p.name} tersingkir (${reasonText}). Propertinya kembali ke Bank! ${s.players[remaining[0]].name} terus berjuang untuk Tim ${
            p.team === 0 ? "A" : "B"
          }.`
        );
        if (s.turn === playerIdx) {
          endTurn(s, true);
        } else {
          broadcastState(s);
        }
        return true;
      }

      const living: number[] = [];
      for (let i = 0; i < s.players.length; i++) {
        if (s.players[i] && !s.players[i].bankrupt) living.push(i);
      }
      if (living.length <= 1) {
        const winIdx = living.length === 1 ? living[0] : 0;
        s.winner = winIdx;
        s.winnerTeam = s.players[winIdx]?.team ?? winIdx;
        s.phase = "over";
        s.extraTurn = false;
        s.doublesCount = 0;
        s.tradeOffer = null;
        s.winReason = reasonText;
        addLog(s, `${s.players[winIdx]?.name || "Pemenang"} menang! ${reasonText}`);
        broadcastState(s);
        return true;
      }

      s.extraTurn = false;
      s.doublesCount = 0;
      s.tradeOffer = null;
      s.pendingIndex = null;
      addLog(s, `${p.name} tersingkir (${reasonText}). Propertinya kembali ke Bank!`);
      if (s.turn === playerIdx) {
        endTurn(s, true);
      } else {
        broadcastState(s);
      }
      return true;
    },
    [broadcastState, endTurn]
  );

  const checkDebtOrBankruptcy = useCallback(
    (s: GameState, playerIdx: number): boolean => {
      const p = s.players[playerIdx];
      if (!p || p.bankrupt || p.money >= 0) return false;

      const recoverable = getTotalLiquidationValue(s, playerIdx);
      if (p.money + recoverable < 0) {
        return eliminatePlayer(s, playerIdx, `${p.name} kehabisan dana dan aset (bangkrut total).`);
      }

      s.turn = playerIdx;
      s.phase = "debt";
      s.pendingIndex = null;
      s.extraTurn = false;
      addLog(s, `${p.name} kekurangan dana (${formatRp(p.money)}). Jual rumah atau gadaikan properti untuk melunasi utang.`);
      broadcastState(s);
      return true;
    },
    [broadcastState, eliminatePlayer]
  );

  const drawFromDeck = (s: GameState, deckType: "chance" | "community") => {
    ensureDecks(s);
    const cards = deckType === "chance" ? CHANCE_CARDS : COMMUNITY_CARDS;
    const deckKey = deckType === "chance" ? "chanceDeck" : "communityDeck";
    const lastKey = deckType === "chance" ? "lastChanceIdx" : "lastCommunityIdx";

    if (!s[deckKey] || s[deckKey].length === 0) {
      s[deckKey] = createShuffledDeck(cards.length, s[lastKey]);
    }

    const cardIdx = s[deckKey].shift() as number;
    s[lastKey] = cardIdx;
    return cards[cardIdx] || cards[0];
  };

  const drawCard = useCallback(
    (s: GameState, playerIdx: number, deckType: "chance" | "community") => {
      const card = drawFromDeck(s, deckType);
      const p = s.players[playerIdx];
      const ef = card.effect;

      if (s.stats && s.stats[playerIdx]) s.stats[playerIdx].cardsDrawn += 1;
      s.cardLandingPending = false;

      if (ef.type === "money" && ef.amount !== undefined) {
        p.money += ef.amount;
        if (ef.amount < 0) {
          s.freeParkPot = (s.freeParkPot || 0) + Math.abs(ef.amount);
        }
      } else if (ef.type === "jailfree") {
        p.jailCards = (p.jailCards || 0) + 1;
      } else if (ef.type === "advance" && ef.to !== undefined) {
        const oldPos = p.pos;
        const startBonus = getEffectiveStartBonus(s.cityEvent);
        if (ef.passStart && ef.to < oldPos) {
          p.money += startBonus;
          addLog(s, `${p.name} melewati Mulai dan menerima ${formatRp(startBonus)}.`);
        }
        p.pos = ef.to;
        if (ef.to === JAIL_INDEX && !ef.passStart) {
          p.jailTurns = 2;
          s.extraTurn = false;
          s.doublesCount = 0;
          window.setTimeout(() => {
            playSfx("jail");
            sendSfx("jail");
          }, 120);
        } else {
          if (ef.to !== 0) {
            s.cardLandingPending = true;
          }
          window.setTimeout(() => {
            playSfx("teleport");
            sendSfx("teleport");
          }, 120);
        }
        if (ef.money) {
          const bonusAmt = ef.to === 0 && ef.money === START_BONUS ? startBonus : ef.money;
          p.money += bonusAmt;
        }
        window.setTimeout(() => triggerBump(playerIdx), 60);
      } else if (ef.type === "move" && ef.steps !== undefined) {
        const oldPos = p.pos;
        const rawPos = oldPos + ef.steps;
        if (ef.steps > 0 && rawPos >= TILE_COUNT) {
          const startBonus = getEffectiveStartBonus(s.cityEvent);
          p.money += startBonus;
          addLog(s, `${p.name} melewati Mulai dan menerima ${formatRp(startBonus)}.`);
        }
        p.pos = ((rawPos % TILE_COUNT) + TILE_COUNT) % TILE_COUNT;
        s.cardLandingPending = true;
        window.setTimeout(() => {
          triggerBump(playerIdx);
          playSfx("teleport");
          sendSfx("teleport");
        }, 120);
      } else if (ef.type === "transfer" && ef.amount !== undefined) {
        const opps: number[] = [];
        for (let i = 0; i < s.players.length; i++) {
          if (!s.players[i].bankrupt && !isSameTeam(i, playerIdx, s)) opps.push(i);
        }
        if (opps.length > 0) {
          const each = Math.round(ef.amount / opps.length);
          p.money += each * opps.length;
          for (let k = 0; k < opps.length; k++) {
            s.players[opps[k]].money -= each;
          }
        }
      } else if (ef.type === "repairs") {
        let totalCost = 0;
        for (let i = 0; i < TILE_COUNT; i++) {
          if (s.owners[i] === playerIdx) {
            const b = s.buildings[i];
            if (b === 4) totalCost += ef.perHotel || 0;
            else if (b > 0) totalCost += b * (ef.perHouse || 0);
          }
        }
        p.money -= totalCost;
        if (totalCost > 0) {
          s.freeParkPot = (s.freeParkPot || 0) + totalCost;
          addLog(s, `${p.name} membayar biaya perbaikan bangunan sebesar ${formatRp(totalCost)} (masuk Celengan Parkir Bebas).`);
        }
      }

      addLog(s, `${p.name} mendapat kartu: ${card.title}`);
      playSfx("card");
      sendSfx("card");

      s.cardPopup = {
        type: deckType,
        title: card.title,
        iconKey: card.iconKey,
        body: card.body,
      };

      broadcastState(s);
    },
    [broadcastState, sendSfx, triggerBump]
  );

  const resolveLanding = useCallback(
    (playerIdx: number) => {
      const cur = stateRef.current;
      if (!cur || !Array.isArray(cur.players) || !cur.players[playerIdx] || cur.players[playerIdx].bankrupt) return;
      const s = cloneState(cur);
      const p = s.players[playerIdx];
      const tile = BOARD[p.pos];

      if (isOwnableTile(tile) && tile.price) {
        const owner = s.owners[p.pos];
        if (owner === null) {
          if (p.money >= tile.price) {
            s.phase = "buy";
            s.pendingIndex = p.pos;
            addLog(s, `${p.name} berhenti di ${tile.name} (${formatRp(tile.price)}).`);
            broadcastState(s);
            return;
          }
          addLog(s, `${p.name} tidak cukup uang untuk membeli ${tile.name}.`);
        } else if (owner !== playerIdx) {
          if (isSameTeam(owner, playerIdx, s)) {
            addLog(s, `${p.name} mampir di aset rekan setim ${tile.name} (${s.players[owner].name}) \u2014 bebas sewa!`);
          } else if (s.mortgaged[p.pos]) {
            addLog(s, `${tile.name} sedang digadaikan, ${p.name} bebas sewa.`);
          } else {
            const rent = getEffectiveRent(s, p.pos);
            p.money -= rent;
            s.players[owner].money += rent;
            if (s.stats && s.stats[playerIdx]) s.stats[playerIdx].rentPaid += rent;
            if (s.stats && s.stats[owner]) s.stats[owner].rentEarned += rent;
            if (tile.type === "station") {
              const ownedHubs = getGroupProgress(s, owner, p.pos).owned;
              addLog(
                s,
                `${p.name} membayar tarif transportasi ${formatRp(rent)} ke ${s.players[owner].name} (${ownedHubs} hub).`
              );
            } else if (tile.type === "utility") {
              const ownedUtils = Math.max(1, Math.min(UTILITY_MULT.length, getGroupProgress(s, owner, p.pos).owned));
              const diceSum = s.dice1 && s.dice2 ? s.dice1 + s.dice2 : 7;
              addLog(
                s,
                `${p.name} membayar tagihan utilitas ${formatRp(rent)} ke ${s.players[owner].name} (dadu ${diceSum} \u00d7 ${formatRp(
                  UTILITY_MULT[ownedUtils - 1]
                )}).`
              );
            } else {
              const b = s.buildings[p.pos];
              const lvl = b === 4 ? " dengan Hotel" : b > 0 ? ` dengan ${b} Rumah` : "";
              addLog(s, `${p.name} membayar sewa ${formatRp(rent)} ke ${s.players[owner].name}${lvl}.`);
            }
            playSfx("pay");
            sendSfx("pay");
            if (rent >= 50000 && s.players[owner]?.isBot && !s.players[owner].bankrupt) {
              const boast = ["Terima kasih sewa-nya! 🤑", "Dompetku makin tebal! 😎", "Mampir terus ya! 😜"];
              emitChatBubble(owner, boast[Math.floor(Math.random() * boast.length)], "brag");
            }
          }
        } else {
          addLog(s, `${p.name} berhenti di asetnya sendiri (${tile.name}).`);
          s.phase = "build";
          s.pendingIndex = p.pos;
          broadcastState(s);
          return;
        }
      } else if (tile.type === "tax" && tile.amount) {
        if (s.cityEvent === "tax_free") {
          addLog(s, `Hari Bebas Pajak aktif! ${p.name} bebas dari ${tile.name} (Rp 0).`);
        } else {
          p.money -= tile.amount;
          s.freeParkPot = (s.freeParkPot || 0) + tile.amount;
          if (s.stats && s.stats[playerIdx]) s.stats[playerIdx].taxPaid += tile.amount;
          addLog(s, `${p.name} membayar ${formatRp(tile.amount)} untuk ${tile.name} (masuk Celengan Parkir Bebas).`);
          playSfx("pay");
          sendSfx("pay");
        }
      } else if (tile.type === "chance" || tile.type === "community") {
        drawCard(s, playerIdx, tile.type);
        return;
      } else if (tile.type === "jail") {
        addLog(s, `${p.name} hanya mampir melewati Penjara.`);
      } else if (tile.type === "free") {
        const pot = s.freeParkPot || 0;
        if (pot > 0) {
          p.money += pot;
          s.freeParkPot = 0;
          addLog(s, `${p.name} berhenti di Parkir Bebas dan mengambil Celengan ${formatRp(pot)}!`);
          playSfx("hotel");
          sendSfx("hotel");
          if (p.isBot && pot >= 50000) {
            emitChatBubble(playerIdx, "Jackpot Parkir Bebas! 🥳", "emote");
          }
        } else {
          addLog(s, `${p.name} beristirahat di Parkir Bebas (celengan masih kosong).`);
        }
      } else if (tile.type === "gotojail") {
        p.pos = JAIL_INDEX;
        p.jailTurns = 2;
        s.extraTurn = false;
        s.doublesCount = 0;
        triggerBump(playerIdx);
        addLog(s, `${p.name} dikirim ke Penjara!`);
        playSfx("jail");
        sendSfx("jail");
        if (p.isBot) {
          emitChatBubble(playerIdx, "Yah masuk penjara! 😭", "sad");
        } else {
          const oppBot = s.players.findIndex(
            (pl, idx) => idx !== playerIdx && pl.isBot && !pl.bankrupt && !isSameTeam(idx, playerIdx, s)
          );
          if (oppBot !== -1) {
            emitChatBubble(oppBot, "Selamat menginap! 😜", "taunt");
          }
        }
      } else if (tile.type === "start") {
        addLog(s, `${p.name} berhenti di petak Mulai.`);
      }

      if (checkDebtOrBankruptcy(s, playerIdx)) return;
      endTurn(s);
    },
    [broadcastState, checkDebtOrBankruptcy, drawCard, emitChatBubble, endTurn, sendSfx, triggerBump]
  );

  const animateMove = useCallback(
    (playerIdx: number, steps: number, done: (() => void) | null) => {
      clearMoveTimers();
      const runId = moveRunIdRef.current;
      animatingRef.current = true;
      let count = 0;

      const step = () => {
        if (runId !== moveRunIdRef.current) return;
        const cur = stateRef.current;
        if (!cur || !Array.isArray(cur.players) || !cur.players[playerIdx]) {
          moveTimerRef.current = null;
          animatingRef.current = false;
          return;
        }
        if (count >= steps) {
          moveTimerRef.current = null;
          animatingRef.current = false;
          if (pendingStateRef.current) {
            const pState = pendingStateRef.current;
            pendingStateRef.current = null;
            commitState(pState);
          }
          if (done) done();
          return;
        }

        const next = cloneState(cur);
        const player = next.players[playerIdx];
        if (!player) {
          moveTimerRef.current = null;
          animatingRef.current = false;
          return;
        }
        player.pos = (player.pos + 1) % TILE_COUNT;
        if (player.pos === 0) {
          const startBonus = getEffectiveStartBonus(next.cityEvent);
          player.money += startBonus;
          addLog(next, `${player.name} melewati Mulai dan menerima ${formatRp(startBonus)}.`);
        }

        count++;
        commitState(next);
        triggerBump(playerIdx);
        playSfx("step", count - 1);
        moveTimerRef.current = window.setTimeout(step, STEP_DELAY);
      };

      moveTimerRef.current = window.setTimeout(step, 60);
    },
    [commitState, triggerBump]
  );

  const closeCard = useCallback(() => {
    const cur = stateRef.current;
    if (!cur || !cur.cardPopup) return;
    clearCardTimer();
    const s = cloneState(cur);
    s.cardPopup = null;
    lastCardKeyRef.current = "";

    const activeIdx = s.turn;
    const shouldResolveLanding = !!s.cardLandingPending;
    s.cardLandingPending = false;

    if (!s.players[activeIdx].bankrupt && s.players[activeIdx].money < 0) {
      if (checkDebtOrBankruptcy(s, activeIdx)) return;
    }
    for (let i = 0; i < s.players.length; i++) {
      if (i !== activeIdx && !s.players[i].bankrupt && s.players[i].money < 0) {
        if (checkDebtOrBankruptcy(s, i)) return;
      }
    }

    if (s.winner !== null) {
      s.phase = "over";
      broadcastState(s);
      return;
    }

    if (shouldResolveLanding && !s.players[activeIdx].bankrupt) {
      commitState(s);
      resolveLanding(activeIdx);
      return;
    }

    endTurn(s);
  }, [broadcastState, checkDebtOrBankruptcy, commitState, endTurn, resolveLanding]);

  const hostHandleBuild = useCallback(
    (playerIdx: number, idx: number) => {
      const cur = stateRef.current;
      if (!cur || cur.winner !== null || cur.turn !== playerIdx) return;
      if (cur.phase !== "roll" && cur.phase !== "build") return;
      if (!Number.isInteger(idx) || idx < 0 || idx >= TILE_COUNT) return;

      const tile = BOARD[idx];
      if (!tile || tile.type !== "property" || !tile.price) return;
      if (cur.owners[idx] !== playerIdx || cur.mortgaged[idx]) return;

      const grp = getGroupProgress(cur, playerIdx, idx);
      if (!grp.complete || grp.anyMortgaged) return;

      const bldg = cur.buildings[idx];
      if (bldg >= 4) return;

      const cost = getEffectiveHouseCost(tile.price, cur.cityEvent);
      if (cur.players[playerIdx].money < cost) return;

      const s = cloneState(cur);
      const p = s.players[playerIdx];
      p.money -= cost;
      s.buildings[idx] = bldg + 1;

      const newLvl = s.buildings[idx];
      if (newLvl === 4) {
        addLog(s, `${p.name} meng-upgrade ${tile.name} menjadi Hotel!`);
        playSfx("hotel");
        sendSfx("hotel");
        if (p.isBot) {
          emitChatBubble(playerIdx, "Hotelku berdiri megah! 🏰", "brag");
        }
      } else {
        addLog(s, `${p.name} membangun Rumah ${newLvl} di ${tile.name}.`);
        playSfx("build");
        sendSfx("build");
      }

      broadcastState(s);
    },
    [broadcastState, emitChatBubble, sendSfx]
  );

  const hostHandleManage = useCallback(
    (playerIdx: number, manageType: "sell-house" | "mortgage" | "unmortgage", idx: number) => {
      const cur = stateRef.current;
      if (!cur || cur.winner !== null || cur.turn !== playerIdx) return;
      if (cur.phase !== "roll" && cur.phase !== "build" && cur.phase !== "debt") return;
      if (!Number.isInteger(idx) || idx < 0 || idx >= TILE_COUNT) return;

      const tile = BOARD[idx];
      if (!tile || !isOwnableTile(tile) || !tile.price) return;
      if (cur.owners[idx] !== playerIdx) return;

      const s = cloneState(cur);
      const p = s.players[playerIdx];

      if (manageType === "sell-house") {
        if (tile.type !== "property" || s.buildings[idx] <= 0) return;
        const refund = sellHouseValue(tile.price);
        const wasHotel = s.buildings[idx] === 4;
        s.buildings[idx] -= 1;
        p.money += refund;
        addLog(s, `${p.name} menjual ${wasHotel ? "Hotel" : "1 Rumah"} di ${tile.name} (+${formatRp(refund)}).`);
        playSfx("build");
        sendSfx("build");
      } else if (manageType === "mortgage") {
        if (s.mortgaged[idx] || s.buildings[idx] > 0) return;
        const val = mortgageValue(tile.price);
        s.mortgaged[idx] = true;
        p.money += val;
        addLog(s, `${p.name} menggadaikan ${tile.name} (+${formatRp(val)}).`);
        playSfx("buy");
        sendSfx("buy");
      } else if (manageType === "unmortgage") {
        if (!s.mortgaged[idx] || s.phase === "debt") return;
        const cost = getEffectiveUnmortgageCost(tile.price, s.cityEvent);
        if (p.money < cost) return;
        p.money -= cost;
        s.mortgaged[idx] = false;
        addLog(s, `${p.name} menebus gadai ${tile.name} (-${formatRp(cost)}).`);
        playSfx("buy");
        sendSfx("buy");
      }

      if (s.phase === "debt" && p.money >= 0) {
        addLog(s, `${p.name} berhasil melunasi utang!`);
        endTurn(s);
        return;
      }

      broadcastState(s);
    },
    [broadcastState, endTurn, sendSfx]
  );

  const validateTradeOfferPayload = (s: GameState, offer: TradeOffer): boolean => {
    const { from: fromIdx, to: toIdx, offerCash, wantCash, offerProps, wantProps } = offer;
    const maxP = s.players.length;
    if (!Number.isInteger(fromIdx) || fromIdx < 0 || fromIdx >= maxP) return false;
    if (!Number.isInteger(toIdx) || toIdx < 0 || toIdx >= maxP || toIdx === fromIdx) return false;

    const pFrom = s.players[fromIdx];
    const pTo = s.players[toIdx];
    if (!pFrom || !pTo || pFrom.bankrupt || pTo.bankrupt) return false;
    if (offerCash < 0 || wantCash < 0 || offerCash > pFrom.money || wantCash > pTo.money) return false;
    if (offerProps.length === 0 && wantProps.length === 0 && offerCash === 0 && wantCash === 0) return false;

    for (const idx of offerProps) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= TILE_COUNT) return false;
      if (s.owners[idx] !== fromIdx || s.buildings[idx] > 0) return false;
    }
    for (const idx of wantProps) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= TILE_COUNT) return false;
      if (s.owners[idx] !== toIdx || s.buildings[idx] > 0) return false;
    }
    return true;
  };

  const hostRoll = useCallback(
    (playerIdx: number) => {
      const cur = stateRef.current;
      if (!cur || !Array.isArray(cur.players) || !cur.players[playerIdx] || cur.players[playerIdx].bankrupt) return;
      const s = cloneState(cur);
      const p = s.players[playerIdx];
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      const total = d1 + d2;
      const isDouble = d1 === d2;

      s.dice1 = d1;
      s.dice2 = d2;
      if (s.stats && s.stats[playerIdx]) s.stats[playerIdx].rolls += 1;

      if (p.jailTurns > 0) {
        if (isDouble) {
          p.jailTurns = 0;
          s.doublesCount = 0;
          s.extraTurn = false;
          addLog(s, `Dadu kembar (${d1}+${d2})! ${p.name} bebas dari Penjara.`);
        } else {
          p.jailTurns -= 1;
          if (p.jailTurns > 0) {
            s.doublesCount = 0;
            s.extraTurn = false;
            addLog(s, `${p.name} gagal dapat dadu kembar (sisa ${p.jailTurns} giliran di Penjara).`);
            animatingRef.current = true;
            if (!offlineModeRef.current) {
              sendToGuest({ type: "dice-anim", dice1: d1, dice2: d2 });
            }
            triggerDiceRollAnim(d1, d2, () => {
              animatingRef.current = false;
              endTurn(s);
            });
            return;
          }
          p.money -= JAIL_FINE;
          s.freeParkPot = (s.freeParkPot || 0) + JAIL_FINE;
          addLog(s, `${p.name} selesai masa tahanan dan membayar denda ${formatRp(JAIL_FINE)} ke Celengan Parkir Bebas.`);
          if (p.money < 0) {
            animatingRef.current = true;
            if (!offlineModeRef.current) {
              sendToGuest({ type: "dice-anim", dice1: d1, dice2: d2 });
            }
            triggerDiceRollAnim(d1, d2, () => {
              animatingRef.current = false;
              checkDebtOrBankruptcy(s, playerIdx);
            });
            return;
          }
        }
      } else if (isDouble) {
        s.doublesCount = (s.doublesCount || 0) + 1;
        if (s.doublesCount >= 3) {
          p.pos = JAIL_INDEX;
          p.jailTurns = 2;
          s.extraTurn = false;
          s.doublesCount = 0;
          addLog(s, `${p.name} melempar dadu kembar 3x berturut-turut! Masuk Penjara.`);
          animatingRef.current = true;
          if (!offlineModeRef.current) {
            sendToGuest({ type: "dice-anim", dice1: d1, dice2: d2 });
          }
          triggerDiceRollAnim(d1, d2, () => {
            animatingRef.current = false;
            triggerBump(playerIdx);
            endTurn(s);
          });
          return;
        }
        s.extraTurn = true;
        addLog(s, `${p.name} melempar dadu kembar (${d1}+${d2})! Dapat giliran tambahan.`);
      } else {
        s.doublesCount = 0;
        s.extraTurn = false;
      }

      animatingRef.current = true;
      s.phase = "moving";
      broadcastState(s);

      if (!offlineModeRef.current) {
        sendToGuest({ type: "roll", player: playerIdx, dice1: d1, dice2: d2 });
      }

      triggerDiceRollAnim(d1, d2, () => {
        animateMove(playerIdx, total, () => {
          landingTimerRef.current = window.setTimeout(() => {
            landingTimerRef.current = null;
            resolveLanding(playerIdx);
          }, 180);
        });
      });
    },
    [animateMove, broadcastState, checkDebtOrBankruptcy, endTurn, resolveLanding, sendToGuest, triggerBump, triggerDiceRollAnim]
  );

  const hostHandleAction = useCallback(
    (playerIdx: number, action: string, extra?: unknown) => {
      const cur = stateRef.current;
      if ((!isHostRef.current && !offlineModeRef.current) || !cur) return;
      if (cur.winner !== null || animatingRef.current) return;

      if (action === "build" && typeof extra === "number") {
        hostHandleBuild(playerIdx, extra);
        return;
      }

      if ((action === "sell-house" || action === "mortgage" || action === "unmortgage") && typeof extra === "number") {
        hostHandleManage(playerIdx, action, extra);
        return;
      }

      if (action === "card-ok") {
        if (cur.cardPopup && cur.turn === playerIdx) {
          closeCard();
        }
        return;
      }

      if (cur.cardPopup) return;

      if (action === "trade-cancel") {
        if (!cur.tradeOffer || cur.tradeOffer.from !== playerIdx) return;
        const s = cloneState(cur);
        addLog(s, `${s.players[playerIdx].name} membatalkan tawaran tukar properti.`);
        s.tradeOffer = null;
        broadcastState(s);
        return;
      }

      if (action === "trade-reject") {
        if (!cur.tradeOffer || cur.tradeOffer.to !== playerIdx) return;
        const s = cloneState(cur);
        addLog(s, `${s.players[playerIdx].name} menolak tawaran tukar properti.`);
        s.tradeOffer = null;
        broadcastState(s);
        return;
      }

      if (action === "trade-accept") {
        const offer = cur.tradeOffer;
        if (!offer || offer.to !== playerIdx) return;
        const s = cloneState(cur);
        if (!validateTradeOfferPayload(s, offer)) {
          s.tradeOffer = null;
          addLog(s, "Tawaran tukar tidak lagi valid dan dibatalkan.");
          broadcastState(s);
          return;
        }
        const pFrom = s.players[offer.from];
        const pTo = s.players[offer.to];
        pFrom.money = pFrom.money - offer.offerCash + offer.wantCash;
        pTo.money = pTo.money + offer.offerCash - offer.wantCash;
        offer.offerProps.forEach((idx) => {
          s.owners[idx] = offer.to;
        });
        offer.wantProps.forEach((idx) => {
          s.owners[idx] = offer.from;
        });
        s.tradeOffer = null;
        addLog(s, `Tukar properti berhasil antara ${pFrom.name} dan ${pTo.name}!`);
        playSfx("buy");
        sendSfx("buy");
        broadcastState(s);
        return;
      }

      if (action === "send-aid") {
        if (!is2v2State(cur) || cur.tradeOffer) return;
        const pSender = cur.players[playerIdx];
        if (!pSender || pSender.bankrupt) return;
        const canSendOnTurn = cur.turn === playerIdx && (cur.phase === "roll" || cur.phase === "build");
        const canBailOutMate = cur.phase === "debt" && cur.turn !== playerIdx && isSameTeam(playerIdx, cur.turn, cur);
        if (!canSendOnTurn && !canBailOutMate) return;

        const raw = (extra || {}) as { to?: number; amount?: number };
        const mateIdx = getLivingTeammate(cur, playerIdx);
        if (mateIdx === null || raw.to !== mateIdx) return;
        if (canBailOutMate && mateIdx !== cur.turn) return;

        const amount = Math.round(Number(raw.amount) || 0);
        if (amount <= 0 || amount > pSender.money) return;

        const s = cloneState(cur);
        s.players[playerIdx].money -= amount;
        s.players[mateIdx].money += amount;
        addLog(s, `${s.players[playerIdx].name} mengirim bantuan dana ${formatRp(amount)} ke ${s.players[mateIdx].name}!`);
        playSfx("buy");
        sendSfx("buy");

        if (s.phase === "debt" && s.turn === mateIdx && s.players[mateIdx].money >= 0) {
          addLog(s, `${s.players[mateIdx].name} berhasil melunasi utang berkat bantuan rekan!`);
          endTurn(s);
          return;
        }
        broadcastState(s);
        return;
      }

      if (cur.turn !== playerIdx) return;
      const s = cloneState(cur);
      const p = s.players[playerIdx];

      if (action === "request-bot-aid") {
        if (s.phase !== "debt" || !is2v2State(s) || s.tradeOffer) return;
        const mateIdx = getLivingTeammate(s, playerIdx);
        if (mateIdx === null) return;
        const mate = s.players[mateIdx];
        const needed = Math.max(0, -p.money);
        if (!mate || !mate.isBot || mate.bankrupt || needed <= 0 || mate.money < needed + 20000) return;

        const transferAmt = mate.money >= needed + 100000 ? needed + 20000 : needed;
        mate.money -= transferAmt;
        p.money += transferAmt;
        addLog(s, `${mate.name} mengirim bantuan darurat ${formatRp(transferAmt)} untuk melunasi utang ${p.name}!`);
        playSfx("buy");
        sendSfx("buy");
        emitChatBubble(mateIdx, "Tenang rekan, ini bantuannya! 💪", "emote");
        endTurn(s);
        return;
      }

      if (action === "trade-offer") {
        if (s.tradeOffer || (s.phase !== "roll" && s.phase !== "build")) return;
        const raw = (extra || {}) as Partial<TradeOffer> & { target?: number };
        const targetIdx = Number.isInteger(raw.to)
          ? (raw.to as number)
          : Number.isInteger(raw.target)
            ? (raw.target as number)
            : getNextActiveTurn(s, playerIdx);
        const offer: TradeOffer = {
          from: playerIdx,
          to: targetIdx,
          offerProps: Array.isArray(raw.offerProps) ? raw.offerProps.slice() : [],
          offerCash: Math.max(0, Math.round(Number(raw.offerCash) || 0)),
          wantProps: Array.isArray(raw.wantProps) ? raw.wantProps.slice() : [],
          wantCash: Math.max(0, Math.round(Number(raw.wantCash) || 0)),
        };
        if (!validateTradeOfferPayload(s, offer)) return;
        if (p.isBot) s.botTradeCooldown = normalizeBotDifficulty(s.botDifficulty) === "hard" ? 2 : 4;
        s.tradeOffer = offer;
        addLog(s, `${p.name} mengajukan tukar properti kepada ${s.players[offer.to].name}.`);
        broadcastState(s);
        return;
      }

      if (s.tradeOffer) return;

      if (action === "use-jail-card") {
        if (s.phase !== "roll" || p.jailTurns <= 0 || !(p.jailCards > 0)) return;
        p.jailCards -= 1;
        p.jailTurns = 0;
        addLog(s, `${p.name} memakai Kartu Bebas Penjara dan langsung bebas!`);
        playSfx("buy");
        sendSfx("buy");
        broadcastState(s);
      } else if (action === "bail") {
        if (s.phase !== "roll" || p.jailTurns <= 0 || p.money < JAIL_FINE) return;
        p.money -= JAIL_FINE;
        p.jailTurns = 0;
        s.freeParkPot = (s.freeParkPot || 0) + JAIL_FINE;
        addLog(s, `${p.name} membayar tebusan ${formatRp(JAIL_FINE)} (masuk Celengan Parkir) dan bebas dari Penjara.`);
        playSfx("buy");
        sendSfx("buy");
        broadcastState(s);
      } else if (action === "forfeit") {
        if (s.phase !== "debt") return;
        eliminatePlayer(s, playerIdx, `${p.name} menyerah karena tidak sanggup melunasi utang.`);
      } else if (action === "roll") {
        if (s.phase !== "roll") return;
        hostRoll(playerIdx);
      } else if (action === "buy") {
        if (s.phase !== "buy" || s.pendingIndex === null) return;
        const idx = s.pendingIndex;
        const tile = BOARD[idx];
        const price = tile.price || 0;
        if (p.money < price) {
          addLog(s, `${p.name} tidak cukup uang untuk ${tile.name}.`);
          endTurn(s);
          return;
        }
        p.money -= price;
        s.owners[idx] = playerIdx;
        addLog(s, `${p.name} membeli ${tile.name} seharga ${formatRp(price)}.`);
        playSfx("buy");
        sendSfx("buy");
        s.phase = "roll";
        s.pendingIndex = null;
        endTurn(s);
      } else if (action === "skip") {
        if (s.phase !== "buy" || s.pendingIndex === null) return;
        addLog(s, `${p.name} melewati pembelian ${BOARD[s.pendingIndex].name}.`);
        s.phase = "roll";
        s.pendingIndex = null;
        endTurn(s);
      } else if (action === "done") {
        if (s.phase !== "build") return;
        addLog(s, `${p.name} mengakhiri gilirannya.`);
        endTurn(s);
      }
    },
    [broadcastState, closeCard, eliminatePlayer, emitChatBubble, endTurn, hostHandleBuild, hostHandleManage, hostRoll, sendSfx]
  );

  // Bot AI
  const isBotControlledLocally = (s: GameState | null, idx: number): boolean => {
    return !!(s && (offlineModeRef.current || isHostRef.current) && s.players[idx] && s.players[idx].isBot && !s.players[idx].bankrupt);
  };

  const evaluateBotTrade = useCallback(() => {
    const cur = stateRef.current;
    if ((!offlineModeRef.current && !isHostRef.current) || !cur || cur.winner !== null || !cur.tradeOffer) return;
    const offer = cur.tradeOffer;
    const bIdx = offer.to;
    if (!isBotControlledLocally(cur, bIdx)) return;

    const bot = cur.players[bIdx];
    if (!validateTradeOfferPayload(cur, offer) || bot.money < offer.wantCash) {
      hostHandleAction(bIdx, "trade-reject");
      return;
    }

    const diff = normalizeBotDifficulty(cur.botDifficulty);
    const sameTeam = isSameTeam(offer.from, bIdx, cur);
    let gainValue = offer.offerCash;
    let giveValue = offer.wantCash;
    let completesMySet = false;
    let completesOppSet = false;

    for (const idx of offer.offerProps) {
      const price = BOARD[idx].price || 0;
      const base = cur.mortgaged[idx] ? mortgageValue(price) : price;
      const grp = getGroupProgress(cur, bIdx, idx);
      const completes = grp.owned + 1 >= grp.total;
      if (completes) completesMySet = true;
      const mult = completes ? (diff === "hard" ? 1.65 : diff === "easy" ? 1.2 : 1.45) : 1.0;
      gainValue += base * mult;
    }

    for (const idx of offer.wantProps) {
      const price = BOARD[idx].price || 0;
      const base = cur.mortgaged[idx] ? mortgageValue(price) : price;
      const grp = getGroupProgress(cur, bIdx, idx);
      const oppGrp = getGroupProgress(cur, offer.from, idx);
      if (oppGrp.owned + 1 >= oppGrp.total) completesOppSet = true;
      let mult = 1.0;
      if (sameTeam) {
        mult = 0.75;
      } else if (diff === "easy") {
        if (grp.complete) mult = 1.25;
      } else if (diff === "hard") {
        if (grp.complete) mult = 2.05;
        else if (oppGrp.owned + 1 >= oppGrp.total) mult = 1.95;
      } else {
        if (grp.complete) mult = 1.6;
        else if (oppGrp.owned + 1 >= oppGrp.total) mult = 1.35;
      }
      giveValue += base * mult;
    }

    if (sameTeam) {
      const minCash = offer.wantCash > 0 ? 20000 : 0;
      if (bot.money - offer.wantCash >= minCash && (gainValue >= giveValue * 0.45 || offer.wantProps.length > 0)) {
        hostHandleAction(bIdx, "trade-accept");
      } else {
        hostHandleAction(bIdx, "trade-reject");
      }
      return;
    }

    const acceptRatio = diff === "easy" ? 0.85 : diff === "hard" ? (completesMySet ? 0.92 : 1.12) : 0.95;
    const minCashReserve = diff === "easy" ? 40000 : diff === "hard" ? 60000 : 50000;
    const hardBlockReject = diff === "hard" && completesOppSet && !completesMySet && gainValue < giveValue * 1.25;

    if (!hardBlockReject && gainValue >= giveValue * acceptRatio && bot.money - offer.wantCash >= minCashReserve) {
      hostHandleAction(bIdx, "trade-accept");
    } else {
      hostHandleAction(bIdx, "trade-reject");
    }
  }, [hostHandleAction]);

  const tryBotProposeTrade = useCallback(
    (cur: GameState, bIdx: number): boolean => {
      const diff = normalizeBotDifficulty(cur.botDifficulty);
      if (diff === "easy") return false;
      if (cur.tradeOffer || cur.phase !== "roll" || (cur.botTradeCooldown || 0) > 0) return false;
      const bot = cur.players[bIdx];
      const minCashToInitiate = diff === "hard" ? 90000 : 140000;
      if (!bot || bot.bankrupt || bot.jailTurns > 0 || bot.money < minCashToInitiate) return false;

      let bestWantIdx = -1;
      let bestScore = 0;

      for (let i = 0; i < TILE_COUNT; i++) {
        const tile = BOARD[i];
        const owner = cur.owners[i];
        if (!isOwnableTile(tile) || !tile.price || owner === null || owner === bIdx) continue;
        if (cur.players[owner]?.bankrupt || cur.buildings[i] > 0) continue;
        if (isSameTeam(owner, bIdx, cur)) continue;

        const grp = getGroupProgress(cur, bIdx, i);
        if (grp.owned < 1 || grp.complete) continue;

        let score = 0;
        if (tile.type === "property" && grp.owned + 1 === grp.total) score = diff === "hard" ? 115 : 100;
        else if (tile.type === "utility" && grp.owned + 1 === grp.total) score = 75;
        else if (tile.type === "station") score = 45 + grp.owned * 15;
        else if (tile.type === "property") score = diff === "hard" ? 50 : 35;

        if (cur.mortgaged[i]) score -= 20;
        if (score > bestScore) {
          bestScore = score;
          bestWantIdx = i;
        }
      }

      if (bestWantIdx === -1 || bestScore < 45) return false;

      const targetIdx = cur.owners[bestWantIdx] as number;
      const wantTile = BOARD[bestWantIdx];
      const wantBase = cur.mortgaged[bestWantIdx] ? mortgageValue(wantTile.price || 0) : wantTile.price || 0;
      const targetPl = cur.players[targetIdx];
      const oppGrp = getGroupProgress(cur, targetIdx, bestWantIdx);
      const baseMult = diff === "hard" ? 1.35 : 1.25;
      const premiumMult = targetPl.isBot && oppGrp.owned + 1 >= oppGrp.total ? 1.5 : baseMult;
      const targetVal = Math.round((wantBase * premiumMult) / 10000) * 10000;

      // Look for a spare singleton unbuilt property owned by this bot
      let bestOfferProp = -1;
      let bestOfferDiff = Infinity;
      for (let i = 0; i < TILE_COUNT; i++) {
        const tile = BOARD[i];
        if (cur.owners[i] !== bIdx || !isOwnableTile(tile) || !tile.price || cur.buildings[i] > 0) continue;
        if (tile.group === wantTile.group) continue;
        const myGrp = getGroupProgress(cur, bIdx, i);
        if (myGrp.owned > 1) continue; // keep grouped properties
        if (diff === "hard") {
          const targetAlsoInGrp = getGroupProgress(cur, targetIdx, i);
          if (targetAlsoInGrp.owned + 1 >= targetAlsoInGrp.total) continue; // never hand opponent a monopoly
        }
        const offerBase = cur.mortgaged[i] ? mortgageValue(tile.price) : tile.price;
        const diffVal = Math.abs(offerBase - wantBase);
        if (diffVal < bestOfferDiff) {
          bestOfferDiff = diffVal;
          bestOfferProp = i;
        }
      }

      const cashSafety = diff === "hard" ? 70000 : 120000;
      let offer: TradeOffer | null = null;
      if (bestOfferProp !== -1) {
        const offerBase = cur.mortgaged[bestOfferProp]
          ? mortgageValue(BOARD[bestOfferProp].price || 0)
          : BOARD[bestOfferProp].price || 0;
        const offerCash = Math.max(0, Math.round((targetVal - offerBase) / 10000) * 10000);
        const wantCash =
          offerBase > targetVal + 20000
            ? Math.min(targetPl.money, Math.round((offerBase - targetVal) / 10000) * 10000)
            : 0;
        if (bot.money - offerCash >= cashSafety) {
          offer = {
            from: bIdx,
            to: targetIdx,
            offerProps: [bestOfferProp],
            offerCash,
            wantProps: [bestWantIdx],
            wantCash,
          };
        }
      }

      if (!offer) {
        const cashMult = diff === "hard" ? 1.45 : 1.35;
        const cashOffer = Math.round((wantBase * cashMult) / 10000) * 10000;
        const pureCashReserve = diff === "hard" ? 80000 : 160000;
        if (bot.money - cashOffer >= pureCashReserve) {
          offer = {
            from: bIdx,
            to: targetIdx,
            offerProps: [],
            offerCash: cashOffer,
            wantProps: [bestWantIdx],
            wantCash: 0,
          };
        }
      }

      if (!offer || !validateTradeOfferPayload(cur, offer)) return false;
      hostHandleAction(bIdx, "trade-offer", offer);
      return true;
    },
    [hostHandleAction]
  );

  const runBotTurn = useCallback(() => {
    const cur = stateRef.current;
    if ((!offlineModeRef.current && !isHostRef.current) || !cur || cur.winner !== null || animatingRef.current) return;
    if (cur.cardPopup || cur.tradeOffer) return;
    const bIdx = cur.turn;
    if (!isBotControlledLocally(cur, bIdx)) return;

    const bot = cur.players[bIdx];
    const diff = normalizeBotDifficulty(cur.botDifficulty);

    if (cur.phase === "debt") {
      if (is2v2State(cur)) {
        const mateIdx = getLivingTeammate(cur, bIdx);
        const needed = Math.max(0, -bot.money);
        if (mateIdx !== null && cur.players[mateIdx]?.isBot && cur.players[mateIdx].money >= needed + 180000) {
          hostHandleAction(bIdx, "request-bot-aid");
          return;
        }
      }
      if (diff === "hard") {
        // Sell houses from highest-building / lowest-price properties evenly before sacrificing prime monopolies
        let bestSellIdx = -1;
        let bestSellScore = -Infinity;
        for (let i = 0; i < TILE_COUNT; i++) {
          const price = BOARD[i].price || 0;
          if (cur.owners[i] === bIdx && BOARD[i].type === "property" && cur.buildings[i] > 0) {
            const score = cur.buildings[i] * 1000000 - price;
            if (score > bestSellScore) {
              bestSellScore = score;
              bestSellIdx = i;
            }
          }
        }
        if (bestSellIdx !== -1) {
          hostHandleManage(bIdx, "sell-house", bestSellIdx);
          return;
        }
        // Mortgage ungrouped/non-complete properties first
        let bestMortIdx = -1;
        let bestMortScore = -Infinity;
        for (let i = 0; i < TILE_COUNT; i++) {
          const tile = BOARD[i];
          if (cur.owners[i] === bIdx && !cur.mortgaged[i] && cur.buildings[i] === 0 && tile.price) {
            const grp = getGroupProgress(cur, bIdx, i);
            const score = (grp.complete ? -1000000 : 0) + (tile.type === "utility" ? 500000 : 0) - grp.owned * 100000 + tile.price;
            if (score > bestMortScore) {
              bestMortScore = score;
              bestMortIdx = i;
            }
          }
        }
        if (bestMortIdx !== -1) {
          hostHandleManage(bIdx, "mortgage", bestMortIdx);
          return;
        }
      } else {
        for (let i = 0; i < TILE_COUNT; i++) {
          if (cur.owners[i] === bIdx && cur.buildings[i] > 0) {
            hostHandleManage(bIdx, "sell-house", i);
            return;
          }
        }
        for (let i = 0; i < TILE_COUNT; i++) {
          if (cur.owners[i] === bIdx && !cur.mortgaged[i] && cur.buildings[i] === 0) {
            hostHandleManage(bIdx, "mortgage", i);
            return;
          }
        }
      }
      if (is2v2State(cur)) {
        const mateIdx = getLivingTeammate(cur, bIdx);
        const needed = Math.max(0, -bot.money);
        if (mateIdx !== null && cur.players[mateIdx]?.isBot && cur.players[mateIdx].money >= needed + 20000) {
          hostHandleAction(bIdx, "request-bot-aid");
          return;
        }
      }
      hostHandleAction(bIdx, "forfeit");
      return;
    }

    if (cur.phase === "roll") {
      if (bot.jailTurns > 0) {
        let shouldLeaveJail = true;
        if (diff === "hard") {
          let unownedCount = 0;
          let dangerTiles = 0;
          for (let i = 0; i < TILE_COUNT; i++) {
            const tile = BOARD[i];
            if (!isOwnableTile(tile)) continue;
            const owner = cur.owners[i];
            if (owner === null) unownedCount++;
            else if (!isSameTeam(owner, bIdx, cur) && !cur.mortgaged[i] && cur.buildings[i] >= 2) {
              dangerTiles++;
            }
          }
          // In late-game when opponent hotels are dangerous and few lands remain, staying in jail safely avoids rent!
          if (unownedCount < 5 && dangerTiles >= 3 && bot.jailTurns < 3) {
            shouldLeaveJail = false;
          }
        }
        if (shouldLeaveJail) {
          if (bot.jailCards > 0) {
            hostHandleAction(bIdx, "use-jail-card");
            return;
          }
          const bailReserve = diff === "easy" ? 250000 : diff === "hard" ? 35000 : 90000;
          if (bot.money >= JAIL_FINE + bailReserve) {
            hostHandleAction(bIdx, "bail");
            return;
          }
        }
      }

      if (tryBotProposeTrade(cur, bIdx)) return;

      const unmortReserve = diff === "easy" ? 300000 : diff === "hard" ? 65000 : 180000;
      if (diff === "hard") {
        let bestUnmortIdx = -1;
        let bestUnmortScore = -Infinity;
        for (let i = 0; i < TILE_COUNT; i++) {
          const price = BOARD[i].price;
          if (cur.owners[i] === bIdx && cur.mortgaged[i] && price) {
            const redeem = getEffectiveUnmortgageCost(price, cur.cityEvent);
            const grp = getGroupProgress(cur, bIdx, i);
            const needReserve = grp.complete ? unmortReserve : 100000;
            if (bot.money >= redeem + needReserve) {
              const score = (grp.complete ? 1000000 : 0) + price;
              if (score > bestUnmortScore) {
                bestUnmortScore = score;
                bestUnmortIdx = i;
              }
            }
          }
        }
        if (bestUnmortIdx !== -1) {
          hostHandleManage(bIdx, "unmortgage", bestUnmortIdx);
          return;
        }
      } else {
        for (let i = 0; i < TILE_COUNT; i++) {
          const price = BOARD[i].price;
          if (cur.owners[i] === bIdx && cur.mortgaged[i] && price) {
            const redeem = getEffectiveUnmortgageCost(price, cur.cityEvent);
            if (bot.money >= redeem + unmortReserve) {
              hostHandleManage(bIdx, "unmortgage", i);
              return;
            }
          }
        }
      }

      const buildReserve =
        diff === "easy" ? 300000 : diff === "hard" ? (cur.cityEvent === "construction" ? 40000 : 55000) : 150000;
      const maxBuildEasy = bot.money >= 950000 ? 4 : 2;
      if (diff === "hard") {
        // Build aggressively, prioritizing balanced leveling up to 3 houses then hotels on high-value groups
        let bestBuildIdx = -1;
        let bestBuildScore = -Infinity;
        for (let i = 0; i < TILE_COUNT; i++) {
          const price = BOARD[i].price;
          if (cur.owners[i] === bIdx && BOARD[i].type === "property" && price && !cur.mortgaged[i] && cur.buildings[i] < 4) {
            const grp = getGroupProgress(cur, bIdx, i);
            const cost = getEffectiveHouseCost(price, cur.cityEvent);
            if (grp.complete && !grp.anyMortgaged && bot.money >= cost + buildReserve) {
              const lvl = cur.buildings[i];
              // Prefer 3-house sweet spot across tiles, and higher-rent tiles
              const score = (lvl < 3 ? 500000 : 0) - lvl * 50000 + price;
              if (score > bestBuildScore) {
                bestBuildScore = score;
                bestBuildIdx = i;
              }
            }
          }
        }
        if (bestBuildIdx !== -1) {
          hostHandleBuild(bIdx, bestBuildIdx);
          return;
        }
      } else {
        for (let i = 0; i < TILE_COUNT; i++) {
          const price = BOARD[i].price;
          const cap = diff === "easy" ? maxBuildEasy : 4;
          if (cur.owners[i] === bIdx && BOARD[i].type === "property" && price && !cur.mortgaged[i] && cur.buildings[i] < cap) {
            const grp = getGroupProgress(cur, bIdx, i);
            const cost = getEffectiveHouseCost(price, cur.cityEvent);
            if (grp.complete && !grp.anyMortgaged && bot.money >= cost + buildReserve) {
              hostHandleBuild(bIdx, i);
              return;
            }
          }
        }
      }
      hostHandleAction(bIdx, "roll");
    } else if (cur.phase === "buy" && cur.pendingIndex !== null) {
      const idx = cur.pendingIndex;
      const tile = BOARD[idx];
      const price = tile.price || 0;
      const botOwned = cur.owners.filter((o) => o === bIdx).length;
      const grp = getGroupProgress(cur, bIdx, idx);

      let shouldBuy = false;
      if (diff === "easy") {
        const reserve = botOwned < 1 ? 60000 : 220000;
        const avoidExpensive = price >= 320000 && grp.owned === 0 && bot.money < price + 350000;
        shouldBuy = !avoidExpensive && bot.money >= price + reserve;
      } else if (diff === "hard") {
        let blocksOpponent = false;
        if (tile.group && GROUP_TILES[tile.group]) {
          for (const gIdx of GROUP_TILES[tile.group]) {
            const o = cur.owners[gIdx];
            if (o !== null && !isSameTeam(o, bIdx, cur)) {
              blocksOpponent = true;
              break;
            }
          }
        }
        const completesSet = grp.owned + 1 >= grp.total;
        const reserve = completesSet || blocksOpponent || botOwned < 3 || tile.type === "station" ? 10000 : 30000;
        shouldBuy = bot.money >= price + reserve;
      } else {
        const reserve = botOwned < 2 ? 20000 : 60000;
        shouldBuy = bot.money >= price + reserve;
      }

      if (shouldBuy) {
        hostHandleAction(bIdx, "buy");
      } else {
        hostHandleAction(bIdx, "skip");
      }
    } else if (cur.phase === "build") {
      const idx = cur.pendingIndex;
      const tile = idx !== null ? BOARD[idx] : undefined;
      const price = tile?.price;
      const buildPhaseReserve = diff === "easy" ? 240000 : diff === "hard" ? 30000 : 70000;
      const buildPhaseCap = diff === "easy" ? 3 : 4;
      if (idx !== null && tile?.type === "property" && price && cur.owners[idx] === bIdx && !cur.mortgaged[idx] && cur.buildings[idx] < buildPhaseCap) {
        const grp = getGroupProgress(cur, bIdx, idx);
        const cost = getEffectiveHouseCost(price, cur.cityEvent);
        if (grp.complete && !grp.anyMortgaged && bot.money >= cost + buildPhaseReserve) {
          hostHandleBuild(bIdx, idx);
          return;
        }
      }
      hostHandleAction(bIdx, "done");
    }
  }, [hostHandleAction, hostHandleBuild, hostHandleManage, tryBotProposeTrade]);

  const scheduleBotIfNeeded = useCallback(() => {
    clearBotTimer();
    const cur = stateRef.current;
    if ((!offlineModeRef.current && !isHostRef.current) || !cur || cur.winner !== null || animatingRef.current) return;

    if (cur.cardPopup) {
      if (isBotControlledLocally(cur, cur.turn)) {
        const cardTurn = cur.turn;
        botTimerRef.current = window.setTimeout(() => {
          const latest = stateRef.current;
          if ((offlineModeRef.current || isHostRef.current) && latest && latest.cardPopup && latest.turn === cardTurn && isBotControlledLocally(latest, cardTurn)) {
            closeCard();
          }
        }, BOT_CARD_DISPLAY_MS);
      }
      return;
    }

    if (cur.tradeOffer && isBotControlledLocally(cur, cur.tradeOffer.to)) {
      botTimerRef.current = window.setTimeout(evaluateBotTrade, 950);
      return;
    }

    if (!isBotControlledLocally(cur, cur.turn)) return;
    botTimerRef.current = window.setTimeout(runBotTurn, 700);
  }, [closeCard, evaluateBotTrade, runBotTurn]);

  useEffect(() => {
    scheduleBotRef.current = scheduleBotIfNeeded;
  }, [scheduleBotIfNeeded]);

  const enterGameView = useCallback(
    (providedState: GameState) => {
      ensureStateDefaults(providedState);
      clearDiceTimer();
      clearMoveTimers();
      setDiceAnim(null);
      prevMoneyRef.current = [null, null, null, null];
      setGameoverDismissed(false);
      setTradeComposerOpen(false);
      setAidModalOpen(false);
      setChatInput("");
      setSelectedTradeTarget(null);
      setDeedIndex(null);
      setEventInfoOpen(false);
      setExitOpen(false);
      commitState(providedState);
      setScreen("game");
      if (!isMuted()) startBgm();
      scheduleBotIfNeeded();
    },
    [commitState, scheduleBotIfNeeded]
  );

  const applyGuestState = useCallback(
    (newState: GameState) => {
      if (animatingRef.current) {
        pendingStateRef.current = newState;
        return;
      }
      commitState(newState);
    },
    [commitState]
  );

  const handleMqttMessage = useCallback(
    (msg: Record<string, unknown>) => {
      if (offlineModeRef.current || !msg || !msg.type) return;

      if (msg.type === "emote") {
        if (typeof msg.player === "number" && typeof msg.emoji === "string") {
          const mood: ChatMood =
            msg.mood === "taunt" ||
            msg.mood === "sad" ||
            msg.mood === "angry" ||
            msg.mood === "brag" ||
            msg.mood === "plead" ||
            msg.mood === "emote"
              ? msg.mood
              : "emote";
          showEmote(msg.player, msg.emoji.slice(0, 40), mood);
        }
        return;
      }

      if (isHostRef.current) {
        if (msg.type === "join" || msg.type === "sync") {
          const cId = typeof msg.clientId === "string" && msg.clientId ? msg.clientId : "legacy_guest";
          const guestName = typeof msg.name === "string" ? msg.name.trim().slice(0, 14) : "";
          const guestPawn = isValidPawn(msg.pawn) ? msg.pawn : undefined;

          if (stateRef.current) {
            let seatIdx = seatClientsRef.current.indexOf(cId);
            if (
              seatIdx === -1 &&
              typeof msg.seatIdx === "number" &&
              msg.seatIdx > 0 &&
              msg.seatIdx < stateRef.current.players.length &&
              !stateRef.current.players[msg.seatIdx].isBot
            ) {
              seatIdx = msg.seatIdx;
              seatClientsRef.current[seatIdx] = cId;
            }
            if (seatIdx === -1 && cId === "legacy_guest" && stateRef.current.players[1] && !stateRef.current.players[1].isBot) {
              seatIdx = 1;
              seatClientsRef.current[1] = cId;
            }
            if (seatIdx === -1) {
              sendToGuest({ type: "roomFull", targetClientId: cId });
              return;
            }
            connReadyRef.current = true;
            clearConnectTimer();
            setStatusText("Terhubung");
            setNetBar({ show: false, text: "" });
            const s = cloneState(stateRef.current);
            if (guestName && s.players[seatIdx]) {
              s.players[seatIdx].name = guestName;
              if (guestPawn && !s.players.some((pl, idx) => idx !== seatIdx && pl.pawn === guestPawn)) {
                s.players[seatIdx].pawn = guestPawn;
              }
            }
            enterGameView(s);
            sendToGuest({ type: "state", state: stateRef.current, seatClients: seatClientsRef.current });
            return;
          }

          // Lobby waiting room
          let seatIdx = seatClientsRef.current.indexOf(cId);
          if (seatIdx === -1) {
            for (let i = 1; i < waitingSeatsRef.current.length; i++) {
              if (waitingSeatsRef.current[i].kind === "player" && seatClientsRef.current[i] === null) {
                seatIdx = i;
                break;
              }
            }
          }
          if (seatIdx === -1) {
            sendToGuest({ type: "roomFull", targetClientId: cId });
            return;
          }

          seatClientsRef.current[seatIdx] = cId;
          waitingSeatsRef.current[seatIdx] = {
            ...waitingSeatsRef.current[seatIdx],
            kind: "player",
            name: guestName || waitingSeatsRef.current[seatIdx].name || `Pemain ${seatIdx + 1}`,
            pawn: guestPawn || waitingSeatsRef.current[seatIdx].pawn,
          };

          const totalHumans = waitingSeatsRef.current.filter((s) => s.kind === "player").length;
          const joinedNames: string[] = [];
          for (let i = 0; i < waitingSeatsRef.current.length; i++) {
            if (waitingSeatsRef.current[i].kind === "player" && seatClientsRef.current[i]) {
              joinedNames.push(
                i === 0
                  ? playerProfileRef.current.name.trim() || "Pemain 1"
                  : waitingSeatsRef.current[i].name || `Pemain ${i + 1}`
              );
            }
          }

          if (joinedNames.length >= totalHumans) {
            connReadyRef.current = true;
            clearConnectTimer();
            setLobbyWaitInfo(null);
            setStatusText("Terhubung");
            setNetBar({ show: false, text: "" });
            const initial = createInitialState(
              playerProfileRef.current,
              waitingSeatsRef.current,
              waitingModeRef.current,
              waitingBotDifficultyRef.current,
              waitingCityEventsEnabledRef.current
            );
            enterGameView(initial);
            sendToGuest({ type: "state", state: stateRef.current, seatClients: seatClientsRef.current });
          } else {
            setLobbyWaitInfo({ joined: joinedNames.length, totalHumans, names: joinedNames });
            setStatusText(`Menunggu (${joinedNames.length}/${totalHumans})`);
            setLobbyHint(`Terhubung ${joinedNames.length} dari ${totalHumans} pemain. Bagikan kode ke pemain lainnya!`);
            sendToGuest({
              type: "lobby-wait",
              joined: joinedNames.length,
              totalHumans,
              names: joinedNames,
            });
          }
        } else if (msg.type === "action" && typeof msg.action === "string") {
          const cId = typeof msg.clientId === "string" && msg.clientId ? msg.clientId : "";
          let actorIdx = -1;
          if (typeof msg.player === "number" && cId && seatClientsRef.current[msg.player] === cId) {
            actorIdx = msg.player;
          } else if (cId) {
            actorIdx = seatClientsRef.current.indexOf(cId);
          } else {
            actorIdx = 1;
          }
          if (actorIdx <= 0) return;
          const extra = msg.idx !== undefined ? msg.idx : msg.offer !== undefined ? msg.offer : msg.aid;
          hostHandleAction(actorIdx, msg.action, extra);
        }
        return;
      }

      if (msg.type === "roomFull") {
        if (typeof msg.targetClientId === "string" && msg.targetClientId !== uidRef.current) return;
        if (connReadyRef.current) return;
        clearJoinTimer();
        clearConnectTimer();
        setStatusText("Room penuh");
        setLobbyHint("Semua kursi pemain di room ini sudah terisi. Minta host membuat room baru.");
        setLobbyButtonsDisabled(false);
        cleanupMqtt();
        return;
      }

      if (msg.type === "roomCanceled") {
        if (connReadyRef.current) return;
        clearJoinTimer();
        clearConnectTimer();
        setLobbyWaitInfo(null);
        setStatusText("Dibatalkan");
        setLobbyHint("Host membatalkan room ini. Silakan gabung room lain atau main lokal.");
        setLobbyButtonsDisabled(false);
        cleanupMqtt();
        return;
      }

      if (msg.type === "lobby-wait") {
        if (connReadyRef.current) return;
        clearJoinTimer();
        const joined = typeof msg.joined === "number" ? msg.joined : 1;
        const totalHumans = typeof msg.totalHumans === "number" ? msg.totalHumans : 2;
        setStatusText(`Menunggu (${joined}/${totalHumans})`);
        setLobbyHint(`Berhasil masuk room! Menunggu pemain lain bergabung (${joined}/${totalHumans})...`);
        return;
      }

      if (msg.type === "state" && msg.state) {
        if (Array.isArray(msg.seatClients)) {
          const idx = msg.seatClients.indexOf(uidRef.current);
          if (idx >= 0) {
            myIndexRef.current = idx;
            setMyIndex(idx);
          }
        }
        const incoming = msg.state as GameState;
        if (!connReadyRef.current) {
          connReadyRef.current = true;
          clearJoinTimer();
          clearConnectTimer();
          setLobbyWaitInfo(null);
          setStatusText("Terhubung");
          setNetBar({ show: false, text: "" });
          enterGameView(incoming);
        } else {
          setStatusText("Terhubung");
          setNetBar({ show: false, text: "" });
          applyGuestState(incoming);
        }
        return;
      }

      if (msg.type === "roll" && typeof msg.player === "number" && typeof msg.dice1 === "number" && typeof msg.dice2 === "number") {
        if (!connReadyRef.current || !stateRef.current || !stateRef.current.players[msg.player]) return;
        const d1 = msg.dice1;
        const d2 = msg.dice2;
        const player = msg.player;
        animatingRef.current = true;
        triggerDiceRollAnim(d1, d2, () => {
          animateMove(player, d1 + d2, null);
        });
        return;
      }

      if (msg.type === "dice-anim" && typeof msg.dice1 === "number" && typeof msg.dice2 === "number") {
        if (!connReadyRef.current || !stateRef.current) return;
        triggerDiceRollAnim(msg.dice1, msg.dice2);
        return;
      }

      if (msg.type === "sfx" && typeof msg.sfx === "string") {
        playSfx(msg.sfx as SfxType);
      }
    },
    [animateMove, applyGuestState, cleanupMqtt, enterGameView, hostHandleAction, sendToGuest, showEmote, triggerDiceRollAnim]
  );

  const connectMqtt = useCallback(
    (isResuming: boolean) => {
      if (!window.mqtt || typeof window.mqtt.connect !== "function") {
        setStatusText("Pustaka gagal");
        setLobbyHint("Gagal memuat pustaka MQTT. Cek koneksi internet atau pilih Main Offline (vs Bot).");
        setLobbyButtonsDisabled(false);
        if (stateRef.current) {
          setNetBar({ show: true, text: "Pustaka koneksi tidak tersedia. Lanjut offline melawan Bot?" });
        }
        return;
      }

      const clientId = `cty_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const client = window.mqtt.connect(MQTT_BROKER, {
        clientId,
        clean: true,
        connectTimeout: CONNECT_TIMEOUT_MS,
        reconnectPeriod: 3000,
        resubscribe: true,
        keepalive: 25,
      });

      mqttClientRef.current = client;
      let hasConnectedOnce = false;

      clearConnectTimer();
      connectTimerRef.current = window.setTimeout(() => {
        connectTimerRef.current = null;
        if (hasConnectedOnce || offlineModeRef.current) return;
        if (stateRef.current) {
          setStatusText("Koneksi terputus");
          setNetBar({ show: true, text: "Belum bisa tersambung ke server. Bisa lanjut offline melawan Bot." });
          return;
        }
        setStatusText("Waktu habis");
        setLobbyHint(
          `Tidak dapat menghubungi server setelah ${Math.round(CONNECT_TIMEOUT_MS / 1000)} detik. Periksa koneksi internetmu atau main offline.`
        );
        setLobbyButtonsDisabled(false);
        cleanupMqtt();
      }, CONNECT_TIMEOUT_MS);

      client.on("connect", () => {
        if (offlineModeRef.current) return;
        const isReconnect = hasConnectedOnce;
        hasConnectedOnce = true;
        clearConnectTimer();

        const topicToSub = isHostRef.current ? actionTopicRef.current : stateTopicRef.current;

        client.subscribe(topicToSub, { qos: MQTT_QOS }, (err) => {
          if (err) {
            if (stateRef.current) {
              setNetBar({ show: true, text: "Gagal sinkronisasi room. Mencoba ulang..." });
              return;
            }
            setStatusText("Gagal gabung");
            setLobbyHint("Tidak bisa berlangganan topik room. Silakan coba lagi.");
            setLobbyButtonsDisabled(false);
            cleanupMqtt();
            return;
          }

          if (isReconnect && stateRef.current) {
            connReadyRef.current = true;
            setStatusText("Terhubung");
            setNetBar({ show: false, text: "" });
            if (isHostRef.current) {
              const s = cloneState(stateRef.current);
              addLog(s, "Koneksi tersambung kembali. Permainan dilanjutkan.");
              broadcastState(s);
            } else {
              sendToHost({ type: "sync", clientId: uidRef.current, seatIdx: myIndexRef.current });
            }
            return;
          }

          if (isResuming && stateRef.current) {
            connReadyRef.current = true;
            setStatusText("Terhubung");
            setNetBar({ show: false, text: "" });
            if (isHostRef.current) {
              const s = cloneState(stateRef.current);
              addLog(s, "Room disambung ulang oleh Host.");
              broadcastState(s);
            } else {
              sendToHost({ type: "sync", clientId: uidRef.current, seatIdx: myIndexRef.current });
            }
            return;
          }

          if (isHostRef.current) {
            const totalHumans = waitingSeatsRef.current.filter((s) => s.kind === "player").length;
            const p0Label = playerProfileRef.current.name.trim() || "Pemain 1";
            setRoomCodeText(roomCodeRef.current);
            setLobbyWaitInfo({ joined: 1, totalHumans, names: [p0Label] });
            setStatusText(`Menunggu (1/${totalHumans})`);
            setLobbyHint(
              waitingModeRef.current === "2v2"
                ? `Bagikan kode ini ke pemain lain (${totalHumans - 1} kursi Player). Saat semua bergabung, Mode 2 vs 2 langsung dimulai!`
                : `Bagikan kode ini ke temanmu (${totalHumans - 1} kursi Player). Permainan otomatis dimulai saat semua bergabung.`
            );
          } else {
            const prof = playerProfileRef.current;
            sendToHost({ type: "join", clientId: uidRef.current, name: prof.name, pawn: prof.pawn });

            clearJoinTimer();
            joinTimerRef.current = window.setTimeout(() => {
              joinTimerRef.current = null;
              if (connReadyRef.current || offlineModeRef.current) return;
              setStatusText("Room tidak ada");
              setLobbyHint(`Room ${roomCodeRef.current} tidak ditemukan. Host mungkin sedang offline atau kode salah.`);
              setLobbyButtonsDisabled(false);
              cleanupMqtt();
            }, JOIN_TIMEOUT_MS);
          }
        });
      });

      client.on("message", (_topic: unknown, payload: unknown) => {
        try {
          const text = typeof payload === "string" ? payload : (payload as { toString: () => string }).toString();
          const msg = JSON.parse(text) as Record<string, unknown>;
          handleMqttMessage(msg);
        } catch {
          // ignore malformed messages
        }
      });

      client.on("error", () => {
        if (!hasConnectedOnce && !stateRef.current) {
          clearConnectTimer();
          setStatusText("Gagal terhubung");
          setLobbyHint("Tidak dapat terhubung ke server. Cek internetmu atau pilih Main Offline (vs Bot).");
          setLobbyButtonsDisabled(false);
          cleanupMqtt();
        } else if (stateRef.current && !offlineModeRef.current) {
          setStatusText("Koneksi terputus");
          setNetBar({ show: true, text: "Gangguan jaringan terdeteksi — mencoba menyambung ulang..." });
        }
      });

      client.on("offline", () => {
        if (stateRef.current && !offlineModeRef.current) {
          setStatusText("Menyambung ulang...");
          setNetBar({ show: true, text: "Jaringan terputus — mencoba menyambung ulang otomatis..." });
        }
      });

      client.on("close", () => {
        if (hasConnectedOnce && connReadyRef.current && stateRef.current && !offlineModeRef.current) {
          setStatusText("Koneksi terputus");
          setNetBar({ show: true, text: "Koneksi server terputus — menyambung ulang atau lanjut offline vs Bot." });
          saveSessionToStorage(stateRef.current);
        }
      });
    },
    [broadcastState, cleanupMqtt, handleMqttMessage, saveSessionToStorage, sendToHost]
  );

  // Browser online/offline events
  useEffect(() => {
    const onOffline = () => {
      if (stateRef.current && !offlineModeRef.current && stateRef.current.winner === null) {
        setStatusText("Jaringan terputus");
        setNetBar({ show: true, text: "Internet perangkat terputus — kamu bisa lanjut offline vs Bot." });
        saveSessionToStorage(stateRef.current);
      }
    };
    const onOnline = () => {
      if (stateRef.current && !offlineModeRef.current && stateRef.current.winner === null) {
        setStatusText("Menyambung ulang...");
        setNetBar({ show: true, text: "Internet kembali aktif — menyambung ulang ke room..." });
        if (mqttClientRef.current && !mqttClientRef.current.connected) {
          try {
            mqttClientRef.current.reconnect();
          } catch {
            // ignore
          }
        }
      }
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [saveSessionToStorage]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearBotTimer();
      clearCardTimer();
      clearDiceTimer();
      clearMoveTimers();
      cleanupMqtt();
      stopBgm();
    };
  }, [cleanupMqtt]);

  // Lobby & mode handlers
  const handleSelectPlayerCount = (count: 2 | 3 | 4) => {
    setPlayerCount(count);
    const botCount = seatConfigs
      .slice(0, count)
      .filter((s, idx) => idx > 0 && s.kind === "bot").length;
    const humanCount = count - botCount;
    setLobbyHint(
      humanCount > 1
        ? `${count} Pemain (${humanCount} Player, ${botCount} Bot) — bisa main bersama di 1 HP atau buat Room Online!`
        : `${count} Pemain (1 Player vs ${botCount} Bot) — siap main langsung, atau ubah kursi ke Player untuk mabar.`
    );
  };

  const handleSelectFourFormat = (fmt: "ffa" | "2v2") => {
    setFourFormat(fmt);
    setLobbyHint(
      fmt === "2v2"
        ? "Format Tim 2 vs 2: Kursi 1 & 2 adalah Tim A, Kursi 3 & 4 adalah Tim B."
        : "Format Bebas 4 Kubu: Semua pemain saling bersaing hingga tersisa 1 pemenang."
    );
  };

  const handleSeatKindChange = (idx: number, kind: "player" | "bot") => {
    setSeatConfigs((prev) =>
      prev.map((seat, i) => {
        if (i !== idx) return seat;
        const trimmed = seat.name.trim();
        const looksDefault =
          !trimmed ||
          /^Bot\s*\d*$/i.test(trimmed) ||
          /^Bot\s+(Alpha|Beta|Rekan)$/i.test(trimmed) ||
          /^Pemain\s*\d*$/i.test(trimmed) ||
          /^Rekan$/i.test(trimmed);
        let nextName = seat.name;
        if (looksDefault) {
          nextName = kind === "bot" ? `Bot ${idx}` : `Pemain ${idx + 1}`;
        }
        return { ...seat, kind, name: nextName };
      })
    );
  };

  const handleSeatNameChange = (idx: number, name: string) => {
    setSeatConfigs((prev) => prev.map((seat, i) => (i === idx ? { ...seat, name: name.slice(0, 14) } : seat)));
  };

  const handleSelectBotDifficulty = (diff: BotDifficulty) => {
    setBotDifficulty(diff);
    saveLocalBotDifficulty(diff);
    setLobbyHint(
      diff === "easy"
        ? "Bot Santai: lebih hemat beli lahan mahal, jarang bangun hotel, dan tidak agresif menawar tukar."
        : diff === "hard"
          ? "Bot Agresif: rajin mengejar & memblokir monopoli warna, cepat bangun rumah, dan pintar keluar-masuk penjara."
          : "Bot Normal: gaya main seimbang dalam membeli lahan, menawar tukar, dan membangun kota."
    );
  };

  const handleCreateRoom = () => {
    const setup = getLobbySetup();
    const totalHumans = setup.seats.filter((s) => s.kind === "player").length;
    if (totalHumans < 2) {
      setLobbyHint("Untuk Buat Room Online, ubah minimal 1 kursi lawan/rekan menjadi Player dulu.");
      return;
    }

    initAudio();
    cleanupMqtt();
    clearBotTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);
    animatingRef.current = false;
    pendingStateRef.current = null;
    connReadyRef.current = false;
    offlineModeRef.current = false;
    stateRef.current = null;
    setGameState(null);

    saveLocalProfile(playerName, selectedPawn);
    waitingSeatsRef.current = setup.seats;
    waitingModeRef.current = setup.mode;
    waitingBotDifficultyRef.current = botDifficultyRef.current;
    waitingCityEventsEnabledRef.current = cityEventsEnabledRef.current;
    seatClientsRef.current = setup.seats.map((_, idx) => (idx === 0 ? uidRef.current : null));

    isHostRef.current = true;
    myIndexRef.current = 0;
    setMyIndex(0);
    setLobbyWaitInfo(null);
    setLobbyButtonsDisabled(true);
    setStatusText("Membuat room...");
    setLobbyHint("Menghubungkan ke server, harap tunggu...");
    setRoomCodeText("");

    const code = genCode();
    roomCodeRef.current = code;
    stateTopicRef.current = `${MQTT_BASE_TOPIC}${code}/state`;
    actionTopicRef.current = `${MQTT_BASE_TOPIC}${code}/action`;

    connectMqtt(false);
  };

  const startOnlineEarlyWithBots = () => {
    if (!isHostRef.current || stateRef.current) return;
    const filledSeats: SeatConfig[] = waitingSeatsRef.current.map((seat, idx) => {
      if (idx === 0 || seatClientsRef.current[idx]) return seat;
      return {
        kind: "bot",
        name: waitingModeRef.current === "2v2" ? (idx === 1 ? "Bot Rekan" : idx === 2 ? "Bot Alpha" : "Bot Beta") : `Bot ${idx}`,
      };
    });
    const anyRemote = seatClientsRef.current.some((id, idx) => idx > 0 && id !== null);
    if (!anyRemote) {
      startOfflineNewGame();
      return;
    }
    connReadyRef.current = true;
    clearConnectTimer();
    setLobbyWaitInfo(null);
    setStatusText("Terhubung");
    setNetBar({ show: false, text: "" });
    const initial = createInitialState(
      playerProfileRef.current,
      filledSeats,
      waitingModeRef.current,
      waitingBotDifficultyRef.current,
      waitingCityEventsEnabledRef.current
    );
    enterGameView(initial);
    sendToGuest({ type: "state", state: stateRef.current, seatClients: seatClientsRef.current });
  };

  const cancelWaitingRoom = () => {
    if (isHostRef.current && !stateRef.current) {
      sendToGuest({ type: "roomCanceled" });
    }
    cleanupMqtt();
    clearBotTimer();
    connReadyRef.current = false;
    isHostRef.current = false;
    roomCodeRef.current = "";
    seatClientsRef.current = [];
    waitingSeatsRef.current = [];
    setRoomCodeText("");
    setLobbyWaitInfo(null);
    setLobbyButtonsDisabled(false);
    setStatusText("Luring");
    setLobbyHint("Room dibatalkan. Atur ulang jumlah pemain atau buat room baru.");
  };

  const handleJoinRoom = () => {
    initAudio();
    const code = normalizeCode(joinCode);
    if (code.length < 4) {
      setLobbyHint("Masukkan 4 huruf kode room yang valid.");
      return;
    }

    cleanupMqtt();
    clearBotTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);
    animatingRef.current = false;
    pendingStateRef.current = null;
    connReadyRef.current = false;
    offlineModeRef.current = false;
    stateRef.current = null;
    setGameState(null);

    saveLocalProfile(playerName, selectedPawn);
    isHostRef.current = false;
    myIndexRef.current = 1;
    setMyIndex(1);
    setLobbyWaitInfo(null);
    setLobbyButtonsDisabled(true);
    setStatusText("Menghubungkan...");
    setLobbyHint(`Mencari room ${code}...`);
    setRoomCodeText("");

    roomCodeRef.current = code;
    stateTopicRef.current = `${MQTT_BASE_TOPIC}${code}/state`;
    actionTopicRef.current = `${MQTT_BASE_TOPIC}${code}/action`;

    connectMqtt(false);
  };

  const startOfflineNewGame = () => {
    initAudio();
    cleanupMqtt();
    clearBotTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);
    saveLocalProfile(playerName, selectedPawn);

    offlineModeRef.current = true;
    isHostRef.current = true;
    myIndexRef.current = 0;
    setMyIndex(0);
    connReadyRef.current = false;
    roomCodeRef.current = "";
    seatClientsRef.current = [];
    setLobbyWaitInfo(null);
    setLobbyButtonsDisabled(false);
    animatingRef.current = false;
    pendingStateRef.current = null;

    const setup = getLobbySetup();
    const initial = createInitialState(
      playerProfileRef.current,
      setup.seats,
      setup.mode,
      botDifficultyRef.current,
      cityEventsEnabledRef.current
    );
    const humanCount = setup.seats.filter((s) => s.kind === "player").length;
    const modeLabel =
      setup.mode === "2v2"
        ? "Mode Lokal (2 vs 2)"
        : humanCount > 1
          ? `Main Lokal (${setup.count} Pemain)`
          : `Mode Offline (${setup.count} Pemain)`;
    setStatusText(modeLabel);
    setNetBar({ show: false, text: "" });
    enterGameView(initial);
  };

  const convertOtherHumansToBots = (s: GameState) => {
    for (let i = 0; i < s.players.length; i++) {
      if (i !== myIndexRef.current && s.players[i] && !s.players[i].isBot && !s.players[i].bankrupt) {
        s.players[i].isBot = true;
        s.players[i].name = is2v2State(s) ? "Bot Rekan" : `Bot ${i}`;
      }
    }
  };

  const continueOfflineWithBot = () => {
    if (!stateRef.current) return;
    initAudio();
    cleanupMqtt();
    clearBotTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);

    offlineModeRef.current = true;
    isHostRef.current = true;
    connReadyRef.current = false;
    animatingRef.current = false;
    pendingStateRef.current = null;

    const s = cloneState(stateRef.current);
    ensureStateDefaults(s);
    if (s.phase === "moving") s.phase = "roll";
    convertOtherHumansToBots(s);
    addLog(
      s,
      is2v2State(s)
        ? "Koneksi terputus. Permainan 2 vs 2 dilanjutkan secara offline (Rekan digantikan Bot)."
        : "Koneksi terputus. Permainan dilanjutkan secara offline melawan Bot."
    );
    setStatusText(is2v2State(s) ? "Mode Offline (2 vs 2)" : "Mode Offline (vs Bot)");
    setNetBar({ show: false, text: "" });
    commitState(s);
    scheduleBotIfNeeded();
  };

  const resumeOnlineSession = () => {
    const saved = loadSavedSession();
    if (!saved || !saved.roomCode) return;

    initAudio();
    cleanupMqtt();
    clearBotTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);

    offlineModeRef.current = false;
    isHostRef.current = !!saved.isHost;
    myIndexRef.current = saved.myIndex || 0;
    setMyIndex(saved.myIndex || 0);
    roomCodeRef.current = saved.roomCode;
    const s = cloneState(saved.state);
    ensureStateDefaults(s);
    if (s.phase === "moving") s.phase = "roll";
    animatingRef.current = false;
    pendingStateRef.current = null;
    connReadyRef.current = false;

    stateTopicRef.current = `${MQTT_BASE_TOPIC}${saved.roomCode}/state`;
    actionTopicRef.current = `${MQTT_BASE_TOPIC}${saved.roomCode}/action`;

    setStatusText("Menyambung ulang...");
    enterGameView(s);
    setNetBar({ show: true, text: `Menyambung ulang ke room ${saved.roomCode}...` });
    connectMqtt(true);
  };

  const resumeOfflineSession = () => {
    const saved = loadSavedSession();
    if (!saved) return;

    initAudio();
    cleanupMqtt();
    clearBotTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);

    offlineModeRef.current = true;
    isHostRef.current = true;
    myIndexRef.current = saved.myIndex || 0;
    setMyIndex(saved.myIndex || 0);
    roomCodeRef.current = "";
    const s = cloneState(saved.state);
    ensureStateDefaults(s);
    if (s.phase === "moving") s.phase = "roll";
    animatingRef.current = false;
    pendingStateRef.current = null;
    connReadyRef.current = false;

    if (!saved.offlineMode) {
      convertOtherHumansToBots(s);
    }
    addLog(s, "Melanjutkan permainan tersimpan secara offline.");
    const humanCount = s.players.filter((pl) => !pl.isBot).length;
    setStatusText(is2v2State(s) ? "Mode Lokal (2 vs 2)" : humanCount > 1 ? `Main Lokal (${s.players.length} Pemain)` : "Mode Offline (vs Bot)");
    setNetBar({ show: false, text: "" });
    enterGameView(s);
  };

  const returnToLobby = () => {
    clearBotTimer();
    clearCardTimer();
    clearDiceTimer();
    clearMoveTimers();
    setDiceAnim(null);
    cleanupMqtt();
    if (stateRef.current) saveSessionToStorage(stateRef.current);

    animatingRef.current = false;
    pendingStateRef.current = null;
    connReadyRef.current = false;
    seatClientsRef.current = [];
    setLobbyWaitInfo(null);
    prevMoneyRef.current = [null, null, null, null];
    setGameoverDismissed(false);
    setTradeComposerOpen(false);
    setAidModalOpen(false);
    setChatInput("");
    setSelectedTradeTarget(null);
    setDeedIndex(null);
    setEventInfoOpen(false);
    setExitOpen(false);
    setScreen("lobby");
    setRoomCodeText("");
    setLobbyButtonsDisabled(false);
    setStatusText("Luring");
    setSavedSession(loadSavedSession());
  };

  // Player action dispatchers
  const doAction = (action: string) => {
    const cur = stateRef.current;
    if (!cur || cur.winner !== null) return;
    if (animatingRef.current || cur.cardPopup) return;

    if (action === "bail-from-mate") {
      if (!offlineModeRef.current || !is2v2State(cur) || cur.phase !== "debt") return;
      const actorIdx = cur.turn;
      const mateIdx = getLivingTeammate(cur, actorIdx);
      const needy = cur.players[actorIdx];
      if (mateIdx === null || !needy) return;
      const need = Math.max(0, -needy.money);
      const mate = cur.players[mateIdx];
      if (!mate || mate.isBot || need <= 0 || mate.money < need) return;
      hostHandleAction(mateIdx, "send-aid", { to: actorIdx, amount: need });
      return;
    }

    const actorIdx = action === "trade-cancel" && offlineModeRef.current && cur.tradeOffer ? cur.tradeOffer.from : getLocalActorIndex(cur);
    if (action !== "trade-cancel" && cur.turn !== actorIdx) return;

    if (isHostRef.current || offlineModeRef.current) {
      hostHandleAction(actorIdx, action);
    } else {
      sendToHost({ type: "action", player: actorIdx, clientId: uidRef.current, action });
    }
  };

  const requestBuild = (idx: number) => {
    const cur = stateRef.current;
    const actorIdx = getLocalActorIndex(cur);
    if (!cur || cur.winner !== null || cur.turn !== actorIdx) return;
    if (isHostRef.current || offlineModeRef.current) {
      hostHandleBuild(actorIdx, idx);
    } else {
      sendToHost({ type: "action", player: actorIdx, clientId: uidRef.current, action: "build", idx });
    }
  };

  const requestManage = (manageType: "sell-house" | "mortgage" | "unmortgage", idx: number) => {
    const cur = stateRef.current;
    const actorIdx = getLocalActorIndex(cur);
    if (!cur || cur.winner !== null || cur.turn !== actorIdx) return;
    if (isHostRef.current || offlineModeRef.current) {
      hostHandleManage(actorIdx, manageType, idx);
    } else {
      sendToHost({ type: "action", player: actorIdx, clientId: uidRef.current, action: manageType, idx });
    }
  };

  const handleCardOk = () => {
    const cur = stateRef.current;
    const actorIdx = getLocalActorIndex(cur);
    if (!cur || !cur.cardPopup) return;
    if (cur.turn !== actorIdx) return;
    if (Date.now() - cardShownAtRef.current < CARD_READ_GRACE_MS) return;

    if (isHostRef.current || offlineModeRef.current) {
      closeCard();
    } else {
      sendToHost({ type: "action", player: actorIdx, clientId: uidRef.current, action: "card-ok" });
    }
  };

  const sendEmote = (rawText: string, mood: ChatMood = chatMood) => {
    const cur = stateRef.current;
    const text = rawText.trim().slice(0, 36);
    if (!cur || !text) return;
    const actorIdx = getLocalActorIndex(cur);
    showEmote(actorIdx, text, mood);
    if (offlineModeRef.current) {
      window.setTimeout(() => {
        const latest = stateRef.current;
        if (offlineModeRef.current && latest && latest.winner === null) {
          const bots: number[] = [];
          for (let i = 0; i < latest.players.length; i++) {
            if (i !== actorIdx && latest.players[i].isBot && !latest.players[i].bankrupt) bots.push(i);
          }
          if (bots.length > 0) {
            const target = bots[Math.floor(Math.random() * bots.length)];
            const sameTeamReply = isSameTeam(target, actorIdx, latest);
            if (sameTeamReply && mood === "sad") {
              const mateReplies = ["Tenang rekan, masih bisa bangkit! 💪", "Sabar ya, kita satu tim! 🤝"];
              showEmote(target, mateReplies[Math.floor(Math.random() * mateReplies.length)], "emote");
            } else {
              const moodDef = CHAT_MOODS.find((m) => m.key === mood) || CHAT_MOODS[0];
              const reply = moodDef.botReplies[Math.floor(Math.random() * moodDef.botReplies.length)];
              const replyMood: ChatMood = mood === "sad" || mood === "angry" ? "taunt" : mood;
              showEmote(target, reply, replyMood);
            }
          }
        }
      }, 650);
    } else {
      const payload = { type: "emote", player: actorIdx, emoji: text, mood };
      if (isHostRef.current) sendToGuest(payload);
      else sendToHost(payload);
    }
  };

  // Derived viewer index (supports Pass-and-Play when multiple humans play offline on 1 device)
  const viewerIndex = getLocalActorIndex(gameState);
  const humanPlayersCount = gameState ? gameState.players.filter((pl) => !pl.isBot).length : 1;
  const isPassAndPlay = !!(gameState && offlineModeRef.current && humanPlayersCount > 1);

  // Trade helpers
  const getEligibleTradeTargets = (s: GameState | null, actorIdx: number): number[] => {
    const res: number[] = [];
    if (!s) return res;
    for (let i = 0; i < s.players.length; i++) {
      if (i !== actorIdx && s.players[i] && !s.players[i].bankrupt) res.push(i);
    }
    return res;
  };

  const openTradeComposer = () => {
    if (!gameState || gameState.winner !== null || gameState.turn !== viewerIndex || gameState.tradeOffer || gameState.cardPopup) return;
    if (gameState.phase !== "roll" && gameState.phase !== "build") return;
    const targets = getEligibleTradeTargets(gameState, viewerIndex);
    if (targets.length === 0) return;
    setSelectedTradeTarget(targets[0]);
    setTradeDraft({ offerProps: [], offerCash: 0, wantProps: [], wantCash: 0 });
    setTradeComposerOpen(true);
  };

  const sendTradeOffer = () => {
    if (!gameState || gameState.winner !== null || gameState.turn !== viewerIndex || gameState.tradeOffer || selectedTradeTarget === null) return;
    const payload = {
      to: selectedTradeTarget,
      offerProps: tradeDraft.offerProps.slice(),
      offerCash: tradeDraft.offerCash,
      wantProps: tradeDraft.wantProps.slice(),
      wantCash: tradeDraft.wantCash,
    };
    setTradeComposerOpen(false);
    if (isHostRef.current || offlineModeRef.current) {
      hostHandleAction(viewerIndex, "trade-offer", payload);
    } else {
      sendToHost({ type: "action", player: viewerIndex, clientId: uidRef.current, action: "trade-offer", offer: payload });
    }
  };

  const respondTrade = (accept: boolean) => {
    if (!gameState || !gameState.tradeOffer || gameState.tradeOffer.to !== viewerIndex) return;
    const action = accept ? "trade-accept" : "trade-reject";
    if (isHostRef.current || offlineModeRef.current) {
      hostHandleAction(viewerIndex, action);
    } else {
      sendToHost({ type: "action", player: viewerIndex, clientId: uidRef.current, action });
    }
  };

  const sendAid = (amount: number) => {
    if (!gameState || gameState.winner !== null) return;
    const mateIdx = getLivingTeammate(gameState, viewerIndex);
    if (mateIdx === null || amount <= 0 || gameState.players[viewerIndex].money < amount) return;
    setAidModalOpen(false);
    const payload = { to: mateIdx, amount };
    if (isHostRef.current || offlineModeRef.current) {
      hostHandleAction(viewerIndex, "send-aid", payload);
    } else {
      sendToHost({ type: "action", player: viewerIndex, clientId: uidRef.current, action: "send-aid", aid: payload });
    }
  };

  const handleRestart = () => {
    clearSavedSession();
    setSavedSession(null);
    if (offlineModeRef.current) startOfflineNewGame();
    else window.location.reload();
  };

  // Derived view values
  const multiSeat = !!(gameState && gameState.players.length > 2);
  const fourP = is2v2State(gameState);
  const myTeam = gameState?.players[viewerIndex]?.team ?? 0;
  const myMateIdx = getLivingTeammate(gameState, viewerIndex);
  const myMate = myMateIdx !== null && gameState ? gameState.players[myMateIdx] : null;
  const activePlayer = gameState ? gameState.players[gameState.turn] : null;
  const myTurn = gameState ? gameState.turn === viewerIndex : false;
  const isMateTurn = !myTurn && fourP && activePlayer && activePlayer.team === myTeam;
  const inJail = !!(activePlayer && activePlayer.jailTurns > 0);
  const pendingTrade = gameState?.tradeOffer ?? null;
  const canAct = !!(
    gameState &&
    myTurn &&
    gameState.winner === null &&
    !pendingTrade &&
    !(gameState.players[viewerIndex] && gameState.players[viewerIndex].bankrupt)
  );
  const eligibleTradeTargets = getEligibleTradeTargets(gameState, viewerIndex);
  const canOpenTrade = !!(
    gameState &&
    myTurn &&
    gameState.winner === null &&
    !pendingTrade &&
    !gameState.cardPopup &&
    (gameState.phase === "roll" || gameState.phase === "build") &&
    eligibleTradeTargets.length > 0
  );
  const canOpenAid = !!(
    gameState &&
    fourP &&
    myMateIdx !== null &&
    myMate &&
    gameState.winner === null &&
    !pendingTrade &&
    !gameState.cardPopup &&
    !(gameState.players[viewerIndex] && gameState.players[viewerIndex].bankrupt) &&
    ((myTurn && (gameState.phase === "roll" || gameState.phase === "build")) ||
      (gameState.phase === "debt" && gameState.turn === myMateIdx)) &&
    (gameState.players[viewerIndex].money >= 25000 ||
      (gameState.phase === "debt" && gameState.turn === myMateIdx && gameState.players[viewerIndex].money > 0))
  );
  const canBotBailMeOut = !!(
    canAct &&
    gameState?.phase === "debt" &&
    fourP &&
    myMate &&
    myMate.isBot &&
    activePlayer &&
    myMate.money >= Math.abs(activePlayer.money) + 20000
  );
  const canMateBailLocal = !!(
    isPassAndPlay &&
    canAct &&
    gameState?.phase === "debt" &&
    fourP &&
    myMate &&
    !myMate.isBot &&
    activePlayer &&
    myMate.money >= Math.abs(activePlayer.money)
  );

  const myProperties = gameState
    ? BOARD.map((t, i) => ({ tile: t, idx: i })).filter(
        ({ tile, idx }) => gameState.owners[idx] === viewerIndex && isOwnableTile(tile)
      )
    : [];

  let turnLabelText = "Menunggu...";
  let turnLabelClass = "turn-label";
  if (gameState) {
    if (gameState.winner !== null) {
      const iWon = fourP ? gameState.winnerTeam === myTeam : gameState.winner === viewerIndex;
      turnLabelText = isPassAndPlay
        ? fourP
          ? `Tim ${gameState.winnerTeam === 0 ? "A" : "B"} Menang!`
          : `${gameState.players[gameState.winner].name} Menang!`
        : iWon
          ? fourP
            ? "Tim Kamu Menang!"
            : "Kamu Menang!"
          : fourP
            ? "Tim Kamu Kalah"
            : "Kamu Kalah";
      turnLabelClass = `turn-label ${isPassAndPlay || iWon ? "win" : "lose"}`;
    } else if (gameState.phase === "over") {
      turnLabelText = "Permainan Selesai";
    } else if (pendingTrade) {
      turnLabelText =
        pendingTrade.to === viewerIndex
          ? isPassAndPlay
            ? `Tawaran untuk ${gameState.players[pendingTrade.to].name}!`
            : "Tawaran Masuk!"
          : "Menunggu Jawaban";
      turnLabelClass = "turn-label mine";
    } else if (gameState.phase === "debt") {
      turnLabelText = myTurn ? (isPassAndPlay ? `${activePlayer?.name} Lunasi Utang!` : "Lunasi Utang!") : `${activePlayer?.name} Lunasi Utang`;
      turnLabelClass = "turn-label lose";
    } else if (myTurn) {
      turnLabelText = isPassAndPlay && activePlayer ? `Giliran ${activePlayer.name}` : "Giliranmu";
      turnLabelClass = "turn-label mine";
    } else if (isMateTurn && activePlayer) {
      turnLabelText = `Giliran ${activePlayer.name} (Rekan)`;
      turnLabelClass = "turn-label mine";
    } else {
      turnLabelText = activePlayer ? `Giliran ${activePlayer.name}` : "Giliran Lawan";
    }
  }

  let centerNoteText = "";
  if (gameState) {
    if (gameState.winner !== null) {
      centerNoteText = fourP
        ? `Tim ${gameState.winnerTeam === 0 ? "A" : "B"} menguasai kota`
        : `${gameState.players[gameState.winner].name} menguasai kota`;
    } else if (pendingTrade) {
      centerNoteText =
        pendingTrade.from === viewerIndex
          ? `Menunggu ${gameState.players[pendingTrade.to].name} merespons tawaran...`
          : `${gameState.players[pendingTrade.from].name} mengajukan tukar ke ${gameState.players[pendingTrade.to].name}`;
    } else if (gameState.phase === "debt" && activePlayer) {
      centerNoteText = myTurn
        ? `Saldo ${formatRp(activePlayer.money)}. Ketuk properti untuk jual rumah/gadai`
        : `Menunggu ${activePlayer.name} melunasi utang`;
    } else if (gameState.phase === "buy" && gameState.pendingIndex !== null) {
      const pendingTile = BOARD[gameState.pendingIndex];
      centerNoteText = `${pendingTile.name} \u2014 ${formatRp(pendingTile.price || 0)}`;
    } else if (gameState.phase === "build") {
      centerNoteText = myTurn ? "Ketuk properti untuk kelola/bangun" : `${activePlayer?.name} sedang mengelola properti...`;
    } else if (gameState.phase === "moving") {
      centerNoteText = "Melangkah...";
    } else if (!myTurn) {
      centerNoteText = activePlayer?.isBot
        ? `${activePlayer.name} sedang berpikir...`
        : `Menunggu ${activePlayer ? activePlayer.name : "lawan"}`;
    } else if (inJail && activePlayer) {
      centerNoteText = `Di Penjara (${activePlayer.jailTurns} giliran) \u2014 bayar ${formatRp(JAIL_FINE)} atau lempar kembar`;
    } else if (gameState.doublesCount > 0) {
      centerNoteText = "Bonus dadu kembar! Lempar dadu lagi";
    } else {
      centerNoteText = "Lempar dadu";
    }
  }

  const incomingTrade =
    gameState &&
    gameState.tradeOffer &&
    gameState.tradeOffer.to === viewerIndex &&
    gameState.winner === null &&
    !gameState.cardPopup
      ? gameState.tradeOffer
      : null;

  const showGameoverModal = !!(gameState && gameState.winner !== null && !gameoverDismissed);

  return (
    <div className="app">
      {/* TOP BAR */}
      <header className="topbar">
        <h1>City Tycoon</h1>
        <div className="topbar-right">
          <div className="status">{statusText}</div>
          {screen === "game" && (
            <button className="exit-btn" onClick={() => setExitOpen(true)}>
              Lobi
            </button>
          )}
          <button
            className="mute-btn"
            title="Aktifkan/Matikan Musik"
            aria-label="Aktifkan atau matikan musik"
            onClick={() => {
              initAudio();
              setMuted(toggleMute());
            }}
          >
            {!muted ? (
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 9 L8 9 L13 4 L13 20 L8 15 L3 15 Z" fill="currentColor" />
                <path d="M16 8 Q19 12 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M18 6 Q23 12 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 9 L8 9 L13 4 L13 20 L8 15 L3 15 Z" fill="currentColor" />
                <line x1="16" y1="8" x2="21" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="21" y1="8" x2="16" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* LOBBY */}
      {screen === "lobby" && (
        <div className="lobby">
          <div className="card">
            {(() => {
              const activeSlice = seatConfigs.slice(0, playerCount);
              const humanSeats = activeSlice.filter((s, idx) => idx === 0 || s.kind === "player").length;
              const botSeats = playerCount - humanSeats;
              const is2v2Setup = playerCount === 4 && fourFormat === "2v2";
              const titleText = is2v2Setup
                ? "Mode Tim 2 vs 2"
                : playerCount === 2
                  ? humanSeats === 2
                    ? "1 vs 1 (2 Player)"
                    : "1 vs 1 (vs Bot)"
                  : `${playerCount} Pemain (${humanSeats} Player · ${botSeats} Bot)`;

              return (
                <>
                  <h2>{titleText}</h2>

                  {savedSession && (
                    <div className="resume-box">
                      <div className="resume-title">Permainan Terakhir Tersimpan</div>
                      <div className="resume-meta">
                        {(() => {
                          const s = savedSession.state;
                          const ownedCount = s.owners.filter((o) => o !== null).length;
                          const isTeam = is2v2State(s);
                          const isMulti = s.players.length > 2;
                          const modePrefix = isTeam ? "2 vs 2 · " : isMulti ? `${s.players.length} Pemain · ` : "";
                          const modeText = savedSession.offlineMode
                            ? `${modePrefix}Mode Lokal/Offline`
                            : `${modePrefix}Room ${savedSession.roomCode || "----"} (${savedSession.isHost ? "Host" : "Tamu"})`;
                          const moneySummary = s.players
                            .map((pl, i) => `${pl.name || `P${i + 1}`} ${formatRpShort(pl.money)}`)
                            .join(" · ");
                          return `${modeText} \u00b7 ${moneySummary} \u00b7 ${ownedCount} properti`;
                        })()}
                      </div>
                      <div className="resume-actions">
                        {!savedSession.offlineMode && savedSession.roomCode && (
                          <button className="btn-ok" onClick={resumeOnlineSession}>
                            Sambung Ulang Online
                          </button>
                        )}
                        <button className="btn-offline" onClick={resumeOfflineSession}>
                          {is2v2State(savedSession.state)
                            ? "Lanjut Offline (2 vs 2)"
                            : savedSession.state.players.filter((pl) => !pl.isBot).length > 1 && savedSession.offlineMode
                              ? `Lanjut Main Lokal (${savedSession.state.players.length} Pemain)`
                              : "Lanjut Offline (vs Bot)"}
                        </button>
                        <button
                          className="btn-soft"
                          onClick={() => {
                            clearSavedSession();
                            setSavedSession(null);
                          }}
                        >
                          Hapus Sesi
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="seat-count-row">
                    {([2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        disabled={lobbyButtonsDisabled}
                        className={`seat-count-btn${playerCount === cnt ? " selected" : ""}`}
                        onClick={() => handleSelectPlayerCount(cnt)}
                      >
                        <strong>{cnt} Pemain</strong>
                        <span>{cnt === 2 ? "1 vs 1" : cnt === 3 ? "3 Kubu" : "4 Kubu / 2v2"}</span>
                      </button>
                    ))}
                  </div>

                  {playerCount === 4 && (
                    <div className="mode-picker">
                      <button
                        type="button"
                        disabled={lobbyButtonsDisabled}
                        className={`mode-opt${fourFormat === "ffa" ? " selected" : ""}`}
                        onClick={() => handleSelectFourFormat("ffa")}
                      >
                        <strong>Bebas 4 Pemain</strong>
                        <span>Saling Sikut (1v1v1v1)</span>
                      </button>
                      <button
                        type="button"
                        disabled={lobbyButtonsDisabled}
                        className={`mode-opt${fourFormat === "2v2" ? " selected" : ""}`}
                        onClick={() => handleSelectFourFormat("2v2")}
                      >
                        <strong>Tim 2 vs 2</strong>
                        <span>Tim A vs Tim B</span>
                      </button>
                    </div>
                  )}

                  <div className="seat-list">
                    <div className="seat-list-head">
                      <span>Susunan Pemain &amp; Bot</span>
                      <span className="seat-list-sub">
                        {humanSeats} Player · {botSeats} Bot
                      </span>
                    </div>
                    {activeSlice.map((seat, idx) => (
                      <div key={idx} className="seat-row">
                        <div className={`pdot p${idx}`} />
                        {is2v2Setup && (
                          <span className={`seat-team-pill ${idx < 2 ? "t0" : "t1"}`}>
                            {idx < 2 ? "Tim A" : "Tim B"}
                          </span>
                        )}
                        {idx === 0 ? (
                          <>
                            <span className="seat-name-static">{playerName.trim() || "Pemain 1"}</span>
                            <span className="seat-self-tag">Kamu</span>
                          </>
                        ) : (
                          <>
                            <input
                              type="text"
                              className="seat-name-input"
                              maxLength={14}
                              disabled={lobbyButtonsDisabled}
                              placeholder={seat.kind === "bot" ? `Bot ${idx}` : `Pemain ${idx + 1}`}
                              value={seat.name}
                              onChange={(e) => handleSeatNameChange(idx, e.target.value)}
                            />
                            <div className="seat-kind-toggle">
                              <button
                                type="button"
                                disabled={lobbyButtonsDisabled}
                                className={`seat-kind-btn is-player${seat.kind === "player" ? " active" : ""}`}
                                onClick={() => handleSeatKindChange(idx, "player")}
                              >
                                Player
                              </button>
                              <button
                                type="button"
                                disabled={lobbyButtonsDisabled}
                                className={`seat-kind-btn is-bot${seat.kind === "bot" ? " active" : ""}`}
                                onClick={() => handleSeatKindChange(idx, "bot")}
                              >
                                Bot
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>

                  {botSeats > 0 && (
                    <div className="bot-diff-box">
                      <div className="bot-diff-head">
                        <span>Tingkat Kesulitan Bot</span>
                        <span>{BOT_DIFF_LABEL[botDifficulty]}</span>
                      </div>
                      <div className="bot-diff-row">
                        {(
                          [
                            { key: "easy", label: "Santai", desc: "Hemat & pasif" },
                            { key: "normal", label: "Normal", desc: "Seimbang" },
                            { key: "hard", label: "Agresif", desc: "Kejar monopoli" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={lobbyButtonsDisabled}
                            className={`bot-diff-btn is-${opt.key}${botDifficulty === opt.key ? " selected" : ""}`}
                            onClick={() => handleSelectBotDifficulty(opt.key)}
                          >
                            <strong>{opt.label}</strong>
                            <span>{opt.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="lobby-event-box">
                    <div className="lobby-event-info">
                      <strong>Event Kota (Tiap 5 Putaran)</strong>
                      <span>
                        {cityEventsEnabled
                          ? "Aktif — efek kota berubah saat semua pemain sudah 5x lempar dadu"
                          : "Nonaktif — aturan klasik tanpa event"}
                      </span>
                    </div>
                    <div className="seat-kind-toggle">
                      <button
                        type="button"
                        disabled={lobbyButtonsDisabled}
                        className={`seat-kind-btn is-player${cityEventsEnabled ? " active" : ""}`}
                        onClick={() => {
                          setCityEventsEnabled(true);
                          saveLocalCityEventsEnabled(true);
                        }}
                      >
                        ON
                      </button>
                      <button
                        type="button"
                        disabled={lobbyButtonsDisabled}
                        className={`seat-kind-btn is-bot${!cityEventsEnabled ? " active" : ""}`}
                        onClick={() => {
                          setCityEventsEnabled(false);
                          saveLocalCityEventsEnabled(false);
                        }}
                      >
                        OFF
                      </button>
                    </div>
                  </div>

                  <div className="profile-box">
                    <div className="profile-label">Profil Kamu (Kursi 1)</div>
                    <input
                      type="text"
                      className="profile-name-input"
                      maxLength={14}
                      placeholder="Nama kamu (maks 14 huruf)"
                      value={playerName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPlayerName(val);
                        saveLocalProfile(val, selectedPawn);
                      }}
                    />
                    <div className="pawn-picker">
                      {ALL_PAWNS.map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          className={`pawn-opt${selectedPawn === p.key ? " selected" : ""}`}
                          onClick={() => {
                            setSelectedPawn(p.key);
                            saveLocalProfile(playerName, p.key);
                          }}
                        >
                          <PawnIcon pawn={p.key} />
                          <span>{p.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button className="btn-offline" disabled={lobbyButtonsDisabled} onClick={startOfflineNewGame}>
                    {humanSeats > 1
                      ? `Main Lokal di 1 HP (${humanSeats} Player${botSeats > 0 ? ` + ${botSeats} Bot` : ""})`
                      : `Main Offline (1 Player vs ${botSeats} Bot)`}
                  </button>

                  {humanSeats >= 2 && (
                    <button disabled={lobbyButtonsDisabled} onClick={handleCreateRoom}>
                      {`Buat Room Online (${humanSeats} Player${botSeats > 0 ? ` + ${botSeats} Bot` : ""})`}
                    </button>
                  )}

                  {roomCodeText && (
                    <div className="room-code">
                      Kode Room
                      <strong>{roomCodeText}</strong>
                    </div>
                  )}

                  {lobbyWaitInfo && (
                    <div className="lobby-wait-box">
                      <div>
                        Pemain terhubung: <b>{lobbyWaitInfo.joined}/{lobbyWaitInfo.totalHumans}</b> (
                        {lobbyWaitInfo.names.join(", ")})
                      </div>
                      {lobbyWaitInfo.joined >= 2 && lobbyWaitInfo.joined < lobbyWaitInfo.totalHumans && (
                        <button type="button" className="btn-ok" onClick={startOnlineEarlyWithBots}>
                          Mulai Sekarang (Sisa Jadi Bot)
                        </button>
                      )}
                      <button type="button" className="btn-soft" onClick={cancelWaitingRoom}>
                        Batalkan Room
                      </button>
                    </div>
                  )}

                  <div className="divider">atau gabung room teman</div>

                  <input
                    type="text"
                    maxLength={5}
                    placeholder="Masukkan kode room"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeCode(e.target.value).slice(0, 5))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !lobbyButtonsDisabled) handleJoinRoom();
                    }}
                  />

                  <button className="btn-soft" disabled={lobbyButtonsDisabled} onClick={handleJoinRoom}>
                    Gabung Room Online
                  </button>

                  <p className="hint">{lobbyHint}</p>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* GAME */}
      {screen === "game" && gameState && (
        <div className="game">
          {netBar.show && !offlineModeRef.current && gameState.winner === null && (
            <div className="net-bar">
              <div className="net-bar-text">{netBar.text}</div>
              <button className="net-bar-btn" onClick={continueOfflineWithBot}>
                Lanjut Offline (vs Bot)
              </button>
            </div>
          )}

          <div className="board">
            {BOARD.map((t, i) => {
              let posClass = "edge-tb";
              if (i === 0 || i === 11 || i === 22 || i === 33) posClass = "corner";
              else if ((i > 11 && i < 22) || (i > 33 && i < 44)) posClass = "edge-side";

              const p = tilePosition(i);
              const owner = gameState.owners[i];
              const isMort = !!(gameState.mortgaged && gameState.mortgaged[i]);
              const b = gameState.buildings[i] || 0;
              const pot = gameState.freeParkPot || 0;

              let sub = "";
              if (isOwnableTile(t) && t.price) sub = formatRpShort(t.price);
              else if (t.type === "tax" && t.amount) sub = gameState.cityEvent === "tax_free" ? "Gratis" : formatRpShort(-t.amount);
              else if (t.type === "start") sub = formatRpShort(getEffectiveStartBonus(gameState.cityEvent), true);
              else if (t.type === "jail") sub = "Lewat";
              else if (t.type === "free") sub = pot > 0 ? formatRpShort(pot, true) : "Santai";
              else if (t.type === "gotojail") sub = "Penjara";
              else if (t.type === "chance") sub = "?";
              else if (t.type === "community") sub = "Kartu";

              const ownerClass =
                owner !== null && owner >= 0 && owner < gameState.players.length ? ` owned-p${owner}` : "";
              const hasPotClass = t.type === "free" && pot > 0 ? " has-pot" : "";
              const mortClass = isMort ? " mortgaged" : "";

              const playersHere = gameState.players
                .map((pl, pIdx) => ({ pl, pIdx }))
                .filter(({ pl }) => pl.pos === i && !pl.bankrupt);

              return (
                <div
                  key={i}
                  className={`tile ${t.type} ${posClass}${ownerClass}${hasPotClass}${mortClass}`}
                  style={{ gridRow: p.row, gridColumn: p.col }}
                  onClick={() => setDeedIndex(i)}
                >
                  {isOwnableTile(t) && t.groupColor && (
                    <div className="group-bar" style={{ background: t.groupColor }} />
                  )}
                  <div className="t-icon">
                    <TileIcon tile={t} mode="tile" />
                  </div>
                  <div className="t-label">
                    <span className="t-name">{t.name}</span>
                    <span className="t-sub">{sub}</span>
                  </div>
                  {isMort && <div className="mortgage-badge">GADAI</div>}
                  <div className="buildings">
                    {b === 4 ? (
                      <span className="bldg-dot hotel" />
                    ) : (
                      Array.from({ length: b }).map((_, k) => <span key={k} className="bldg-dot" />)
                    )}
                  </div>
                  <div className="pawns">
                    {playersHere.map(({ pl, pIdx }) => (
                      <div
                        key={`${pIdx}-${bumpPlayers[pIdx] || 0}`}
                        className={`pawn p${pIdx}${bumpPlayers[pIdx] ? " bump" : ""}`}
                      >
                        <PawnIcon pawn={pl.pawn} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* CENTER */}
            <div className="center">
              <div className="center-title">City Tycoon</div>
              <div className={turnLabelClass}>{turnLabelText}</div>
              <div className="dice-row">
                {(() => {
                  const rolling = diceAnim !== null;
                  const val1 = diceAnim ? diceAnim.d1 : gameState.dice1;
                  const val2 = diceAnim ? diceAnim.d2 : gameState.dice2;
                  const isDouble = !rolling && val1 !== null && val2 !== null && val1 === val2;
                  const stateCls = rolling ? " rolling" : diceLandKey > 0 && val1 !== null ? " landed" : "";
                  const doubleCls = isDouble ? " is-double" : "";
                  return (
                    <>
                      <div key={`d1-${rolling ? "roll" : diceLandKey}`} className={`dice${stateCls}${doubleCls}`}>
                        <DiceFace value={val1} />
                      </div>
                      <div key={`d2-${rolling ? "roll" : diceLandKey}`} className={`dice${stateCls}${doubleCls}`}>
                        <DiceFace value={val2} />
                      </div>
                    </>
                  );
                })()}
              </div>
              {gameState.freeParkPot > 0 && (
                <div className="freepark-pot">
                  Celengan Parkir: <b>{formatRp(gameState.freeParkPot)}</b>
                </div>
              )}
              {gameState.cityEventsEnabled !== false &&
                (() => {
                  const ev = getCityEventDef(gameState.cityEvent);
                  let minRolls = Infinity;
                  for (let i = 0; i < gameState.players.length; i++) {
                    if (gameState.players[i] && !gameState.players[i].bankrupt) {
                      const r = gameState.stats?.[i]?.rolls || 0;
                      if (r < minRolls) minRolls = r;
                    }
                  }
                  const safeMin = minRolls === Infinity ? 0 : minRolls;
                  const target = gameState.cityEventNextRoll || CITY_EVENT_INTERVAL;
                  const rem = Math.max(1, target - safeMin);
                  return (
                    <button
                      type="button"
                      className={`city-event-banner tone-${ev ? ev.tone : "idle"}`}
                      onClick={() => setEventInfoOpen(true)}
                      title="Ketuk untuk detail Event Kota"
                    >
                      {ev
                        ? `${ev.title} · ${ev.badge} (${rem} putaran lagi)`
                        : `Event Kota: ${Math.min(CITY_EVENT_INTERVAL, safeMin)}/${CITY_EVENT_INTERVAL} putaran`}
                    </button>
                  );
                })()}
              <div className="actions">
                {canAct && gameState.phase === "roll" && (
                  <button className="btn-roll" onClick={() => doAction("roll")}>
                    {inJail ? "Lempar (Cari Kembar)" : "Lempar Dadu"}
                  </button>
                )}
                {canAct && gameState.phase === "roll" && inJail && (activePlayer?.jailCards || 0) > 0 && (
                  <button className="btn-buy" onClick={() => doAction("use-jail-card")}>
                    Pakai Kartu Bebas
                  </button>
                )}
                {canAct && gameState.phase === "roll" && inJail && (
                  <button
                    className="btn-bail"
                    disabled={!activePlayer || activePlayer.money < JAIL_FINE}
                    onClick={() => doAction("bail")}
                  >
                    Tebusan {formatRp(JAIL_FINE)}
                  </button>
                )}
                {canAct && gameState.phase === "buy" && gameState.pendingIndex !== null && (
                  <>
                    <button className="btn-buy" onClick={() => doAction("buy")}>
                      Beli {formatRp(BOARD[gameState.pendingIndex].price || 0)}
                    </button>
                    <button className="btn-skip" onClick={() => doAction("skip")}>
                      Lewati
                    </button>
                  </>
                )}
                {canAct && gameState.phase === "build" && (
                  <button className="btn-done" onClick={() => doAction("done")}>
                    Selesai
                  </button>
                )}
                {pendingTrade && pendingTrade.from === viewerIndex && gameState.winner === null && (
                  <button className="btn-skip" onClick={() => doAction("trade-cancel")}>
                    Batalkan Tawaran
                  </button>
                )}
                {canBotBailMeOut && activePlayer && (
                  <button className="btn-buy" onClick={() => doAction("request-bot-aid")}>
                    Minta Bantuan Rekan ({formatRp(Math.abs(activePlayer.money))})
                  </button>
                )}
                {canMateBailLocal && activePlayer && myMate && (
                  <button className="btn-buy" onClick={() => doAction("bail-from-mate")}>
                    Bantuan {myMate.name} ({formatRp(Math.abs(activePlayer.money))})
                  </button>
                )}
                {canAct && gameState.phase === "debt" && (
                  <button className="btn-danger-soft" onClick={() => doAction("forfeit")}>
                    Menyerah
                  </button>
                )}
                {gameState.winner !== null && (
                  <button className="btn-soft" onClick={handleRestart}>
                    Main Lagi
                  </button>
                )}
              </div>
              <div className="center-note">{centerNoteText}</div>
            </div>
          </div>

          {/* BOTTOM */}
          <div className="bottom">
            <div className={`players-bar${multiSeat ? " four-p" : ""}`}>
              {gameState.players.map((pl, i) => (
                <div
                  key={i}
                  className={`pcard${gameState.turn === i && gameState.winner === null && !pl.bankrupt ? " active" : ""}${
                    pl.bankrupt ? " bankrupt" : ""
                  }`}
                >
                  <div className={`pdot p${i}`} />
                  <div className="pinfo">
                    <div className="pname">{pl.name}</div>
                    <div className="pmoney">{pl.bankrupt ? "Bangkrut" : formatRp(pl.money)}</div>
                  </div>
                  {fourP && (
                    <span className={`pteam-tag ${pl.team === 0 ? "t0" : "t1"}`}>
                      {pl.team === 0 ? "TIM A" : "TIM B"}
                    </span>
                  )}
                  {pl.isBot && !pl.bankrupt && (
                    <span className={`pbot-tag is-${normalizeBotDifficulty(gameState.botDifficulty)}`}>
                      {`BOT · ${BOT_DIFF_LABEL[normalizeBotDifficulty(gameState.botDifficulty)].toUpperCase()}`}
                    </span>
                  )}
                  {!pl.bankrupt && pl.jailTurns > 0 && <span className="pjail-tag">PENJARA</span>}
                  {!pl.bankrupt && pl.jailCards > 0 && (
                    <span className="pjailfree-tag">{pl.jailCards > 1 ? `BEBAS x${pl.jailCards}` : "BEBAS"}</span>
                  )}
                  {isPassAndPlay ? (
                    viewerIndex === i ? (
                      <span className="you-tag">Aktif</span>
                    ) : null
                  ) : (
                    viewerIndex === i && <span className="you-tag">Kamu</span>
                  )}
                  {emotes[i] && (
                    <div
                      className={`emote-bubble mood-${emotes[i].mood}${emotes[i].text.length > 4 ? " is-chat" : ""}`}
                    >
                      {emotes[i].text}
                    </div>
                  )}
                  {moneyDeltas
                    .filter((d) => d.playerIdx === i)
                    .map((d) => (
                      <div key={d.id} className={`money-delta ${d.diff > 0 ? "pos" : "neg"}`}>
                        {d.diff > 0 ? "+" : "-"}Rp {formatRpShort(Math.abs(d.diff))}
                      </div>
                    ))}
                </div>
              ))}
            </div>

            <div className="assets-panel">
              <div className="assets-title">
                <span>
                  {isPassAndPlay ? `Properti ${gameState.players[viewerIndex]?.name || "Saya"}` : "Properti Saya"}
                </span>
                <div className="assets-right">
                  {canOpenAid && (
                    <button type="button" className="aid-open-btn" onClick={() => setAidModalOpen(true)}>
                      Bantu Rekan
                    </button>
                  )}
                  {canOpenTrade && (
                    <button type="button" className="trade-open-btn" onClick={openTradeComposer}>
                      Tukar Properti
                    </button>
                  )}
                  <span className="assets-count">{myProperties.length}</span>
                </div>
              </div>
              <div className="assets-list">
                {myProperties.length === 0 ? (
                  <div className="assets-empty">Belum ada properti</div>
                ) : (
                  myProperties.map(({ tile, idx }) => {
                    const b = gameState.buildings[idx];
                    const isMort = !!(gameState.mortgaged && gameState.mortgaged[idx]);
                    return (
                      <div
                        key={idx}
                        className={`asset-card${isMort ? " is-mort" : ""}`}
                        onClick={() => setDeedIndex(idx)}
                      >
                        <div className={`asset-dot p${viewerIndex}`} />
                        <div className="asset-mini-icon">
                          <LandmarkIcon cityName={tile.name} mode="tile" />
                        </div>
                        <span className="asset-name">{tile.name}</span>
                        {isMort ? (
                          <span className="asset-bldg mort">Gadai</span>
                        ) : b === 4 ? (
                          <span className="asset-bldg hotel">Hotel</span>
                        ) : b > 0 ? (
                          <span className="asset-bldg">{b}R</span>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {(() => {
              const activeMoodObj = CHAT_MOODS.find((m) => m.key === chatMood) || CHAT_MOODS[0];
              return (
                <div className="emote-bar">
                  <div className="emote-top">
                    <span className="emote-label">Chat &amp; Ekspresi</span>
                    <div className="chat-mood-tabs">
                      {CHAT_MOODS.map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          className={`chat-mood-tab ${m.key}${chatMood === m.key ? " active" : ""}`}
                          onClick={() => setChatMood(m.key)}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="emote-btns">
                    {activeMoodObj.emojis.map((em) => (
                      <button
                        key={em}
                        type="button"
                        className="emote-btn"
                        onClick={() => sendEmote(em, activeMoodObj.key)}
                      >
                        {em}
                      </button>
                    ))}
                    {activeMoodObj.phrases.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        className="emote-btn phrase"
                        onClick={() => sendEmote(phrase, activeMoodObj.key)}
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>
                  <form
                    className="chat-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!chatInput.trim()) return;
                      sendEmote(chatInput, chatMood);
                      setChatInput("");
                    }}
                  >
                    <input
                      type="text"
                      className="chat-input"
                      maxLength={36}
                      placeholder="Tulis chat singkat (ejek, sedih, marah...)"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <button type="submit" className="chat-send-btn" disabled={!chatInput.trim()}>
                      Kirim
                    </button>
                  </form>
                </div>
              );
            })()}

            <div className="log" ref={logRef}>
              {gameState.log.map((line, i) => (
                <div key={i} className="log-line">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CARD POPUP MODAL */}
      {gameState?.cardPopup && (
        <div className="modal-overlay">
          <div className="card-modal">
            <div className={`card-modal-type ${gameState.cardPopup.type}`}>
              {gameState.cardPopup.type === "chance" ? "Kesempatan" : "Dana Umum"}
            </div>
            <div className="card-modal-icon">
              <GameIcon
                iconKey={
                  gameState.cardPopup.iconKey || (gameState.cardPopup.type === "chance" ? "t_chance" : "t_community")
                }
              />
            </div>
            <div className="card-modal-title">{gameState.cardPopup.title}</div>
            <div className="card-modal-body">{renderBoldText(gameState.cardPopup.body)}</div>

            {gameState.turn === viewerIndex && !activePlayer?.isBot ? (
              <button className="btn-ok" disabled={!cardReadyToAck} onClick={handleCardOk}>
                {cardReadyToAck ? "OK" : "Baca dulu..."}
              </button>
            ) : (
              <div className="card-waiting">
                {activePlayer?.isBot
                  ? `Kartu ditutup otomatis dalam ${botCardCountdown} detik...`
                  : `Kartu dibuka oleh ${activePlayer?.name}...`}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TITLE DEED & TILE PREVIEW MODAL */}
      {gameState && deedIndex !== null && BOARD[deedIndex] && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeedIndex(null);
          }}
        >
          {(() => {
            const tile = BOARD[deedIndex];
            if (!isOwnableTile(tile) || !tile.price) {
              let priceLabel = "Petak Khusus";
              let descText = "";
              if (tile.type === "start") {
                const sb = getEffectiveStartBonus(gameState.cityEvent);
                priceLabel = `Bonus: +${formatRp(sb)}`;
                descText = `Lewati atau berhenti di petak Mulai untuk mendapat ${formatRp(sb)} dari bank.`;
              } else if (tile.type === "chance") {
                priceLabel = "Kartu Kejutan";
                descText = "Ambil 1 kartu Kesempatan saat berhenti di sini untuk bonus, pindah petak, atau denda.";
              } else if (tile.type === "community") {
                priceLabel = "Kartu Dana Umum";
                descText = "Ambil 1 kartu Dana Umum untuk bantuan kota, hadiah, atau biaya perbaikan.";
              } else if (tile.type === "tax") {
                const taxFee = gameState.cityEvent === "tax_free" ? 0 : tile.amount || 0;
                priceLabel = taxFee === 0 ? "Biaya: Rp 0 (Hari Bebas Pajak)" : `Biaya: -${formatRp(taxFee)}`;
                descText =
                  taxFee === 0
                    ? "Hari Bebas Pajak sedang aktif! Kamu bebas biaya pajak saat berhenti di sini."
                    : `Bayar pajak kota sebesar ${formatRp(taxFee)} ke bank saat berhenti di sini.`;
              } else if (tile.type === "jail") {
                priceLabel = "Penjara";
                descText = `Yang berkunjung hanya mampir. Jika tertahan di sini, bayar tebusan ${formatRp(
                  JAIL_FINE
                )}, pakai kartu Bebas Penjara, atau lempar dadu kembar.`;
              } else if (tile.type === "free") {
                const pot = gameState.freeParkPot || 0;
                priceLabel = `Celengan: ${formatRp(pot)}`;
                descText = `Semua uang pajak dan denda masuk ke Celengan Parkir Bebas. Berhenti di sini untuk mengambil seluruh isinya (${formatRp(
                  pot
                )})!`;
              } else if (tile.type === "gotojail") {
                priceLabel = "Tahan Langsung";
                descText = `Langsung dikirim ke Penjara (Petak ${JAIL_INDEX + 1}) dan tertahan hingga 2 giliran.`;
              }
              return (
                <div className="card-modal deed-modal">
                  <div className={`deed-banner special-${tile.type}`}>
                    <div className="deed-landmark">
                      <TileIcon tile={tile} mode="deed" />
                    </div>
                    <div className="deed-landmark-tag">Info Petak</div>
                  </div>
                  <div className="deed-title">{tile.name}</div>
                  <div className="deed-price">{priceLabel}</div>
                  <div className="deed-status">{descText}</div>
                  <button className="btn-soft" onClick={() => setDeedIndex(null)}>
                    Tutup
                  </button>
                </div>
              );
            }

            const owner = gameState.owners[deedIndex];
            const bldg = gameState.buildings[deedIndex];
            const isMort = !!(gameState.mortgaged && gameState.mortgaged[deedIndex]);
            const isMateOwned = owner !== null && owner !== viewerIndex && isSameTeam(owner, viewerIndex, gameState);
            const grp =
              owner !== null ? getGroupProgress(gameState, owner, deedIndex) : getGroupProgress(gameState, viewerIndex, deedIndex);
            const komplekLabel = fourP ? "Komplek Tim" : "Komplek";
            const mateSuffix = isMateOwned ? " Rekan setim bebas sewa!" : "";
            const canManage =
              owner === viewerIndex &&
              gameState.turn === viewerIndex &&
              gameState.winner === null &&
              !gameState.tradeOffer &&
              (gameState.phase === "roll" || gameState.phase === "build" || gameState.phase === "debt");
            const redeemCost = getEffectiveUnmortgageCost(tile.price, gameState.cityEvent);

            if (tile.type === "station" || tile.type === "utility") {
              const isStation = tile.type === "station";
              const rows = isStation
                ? STATION_RENT.map((val, idx) => ({
                    tier: idx + 1,
                    label: `${idx + 1} Hub Transportasi`,
                    text: formatRp(val),
                  }))
                : UTILITY_MULT.map((mult, idx) => ({
                    tier: idx + 1,
                    label: `${idx + 1} Utilitas Dimiliki`,
                    text: `${formatRp(mult)} \u00d7 Dadu`,
                  }));

              let specialStatus = "";
              if (owner === null) {
                specialStatus = `Belum ada pemilik. ${tile.groupName}: ${grp.owned}/${grp.total} dimiliki.`;
              } else if (isMort) {
                specialStatus = `Sedang digadaikan (tarif Rp 0). Tebus ${formatRp(redeemCost)} untuk mengaktifkan lagi.`;
              } else if (isStation) {
                specialStatus = `${grp.owned}/${grp.total} Hub Transportasi dimiliki${
                  fourP ? " tim" : ""
                }. Tarif sewa naik otomatis sesuai jumlah hub.${mateSuffix}`;
              } else {
                const multNow = UTILITY_MULT[Math.max(0, Math.min(UTILITY_MULT.length - 1, grp.owned - 1))];
                specialStatus = `${grp.owned}/${grp.total} Utilitas dimiliki${
                  fourP ? " tim" : ""
                }. Penyewa membayar ${formatRp(multNow)} \u00d7 total dadu.${mateSuffix}`;
              }

              return (
                <div className="card-modal deed-modal">
                  <div
                    className="deed-banner"
                    style={tile.groupColor ? { borderTop: `4px solid ${tile.groupColor}` } : undefined}
                  >
                    <div className="deed-landmark">
                      <TileIcon tile={tile} mode="deed" />
                    </div>
                    <div className="deed-landmark-tag">
                      {(tile.groupName ? `${tile.groupName} \u00b7 ` : "") + (tile.landmark || "Aset Khusus")}
                    </div>
                  </div>
                  <div className="deed-title">{tile.name}</div>
                  <div className={`deed-owner ${owner === null ? "none" : `p${owner}`}`}>
                    {owner === null
                      ? "Belum Dimiliki"
                      : (owner === viewerIndex
                          ? `Milikmu (${gameState.players[owner].name})`
                          : isMateOwned
                            ? `Milik Rekan (${gameState.players[owner].name})`
                            : gameState.players[owner].name) + (isMort ? " \u00b7 DIGADAI" : "")}
                  </div>
                  <div className="deed-price">
                    Beli: {formatRp(tile.price)} · Gadai: {formatRp(mortgageValue(tile.price))}
                  </div>
                  <table className="deed-table">
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={row.tier}
                          className={owner !== null && !isMort && grp.owned === row.tier ? "current" : undefined}
                        >
                          <td>{row.label}</td>
                          <td>{row.text}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="deed-status">{specialStatus}</div>
                  <div className="deed-actions">
                    {canManage && !isMort && (
                      <button
                        className="btn-ok mort-btn"
                        onClick={() => {
                          const idx = deedIndex;
                          setDeedIndex(null);
                          requestManage("mortgage", idx);
                        }}
                      >
                        Gadaikan Aset (+{formatRp(mortgageValue(tile.price))})
                      </button>
                    )}
                    {canManage && isMort && gameState.phase !== "debt" && (
                      <button
                        className="btn-ok build-btn"
                        disabled={gameState.players[viewerIndex].money < redeemCost}
                        onClick={() => {
                          const idx = deedIndex;
                          setDeedIndex(null);
                          requestManage("unmortgage", idx);
                        }}
                      >
                        {`Tebus Gadai (-${formatRp(redeemCost)})` +
                          (gameState.players[viewerIndex].money < redeemCost ? " \u2014 Uang kurang" : "")}
                      </button>
                    )}
                  </div>
                  <button className="btn-soft" onClick={() => setDeedIndex(null)}>
                    Tutup
                  </button>
                </div>
              );
            }

            const r = RENT_TABLE[tile.price] || { base: 0, h1: 0, h2: 0, h3: 0, hotel: 0 };
            const baseVal = owner !== null && grp.complete && bldg === 0 && !isMort ? r.base * 2 : r.base;

            const rows = [
              { label: owner !== null && grp.complete ? "Sewa Dasar (2x Komplek)" : "Sewa Dasar", value: baseVal, level: 0 },
              { label: "1 Rumah", value: r.h1, level: 1 },
              { label: "2 Rumah", value: r.h2, level: 2 },
              { label: "3 Rumah", value: r.h3, level: 3 },
              { label: "Hotel", value: r.hotel, level: 4 },
            ];

            let statusText = "";
            if (owner === null) {
              statusText = `Belum ada pemilik. ${komplekLabel}: ${grp.owned}/${grp.total} dimiliki.`;
            } else if (isMort) {
              statusText = `Sedang digadaikan (sewa Rp 0). Tebus ${formatRp(redeemCost)} untuk mengaktifkan lagi.`;
            } else if (bldg === 0) {
              statusText =
                (grp.complete
                  ? `${komplekLabel} lengkap! Sewa dasar 2x lipat dan siap dibangun rumah.`
                  : `${komplekLabel} ${grp.owned}/${grp.total}. Lengkapi semua kota di komplek ini untuk membangun.`) +
                mateSuffix;
            } else if (bldg === 4) {
              statusText = `Sudah dibangun Hotel penuh.${mateSuffix}`;
            } else {
              statusText = `Sudah dibangun ${bldg} rumah.${mateSuffix}`;
            }

            const cost = getEffectiveHouseCost(tile.price, gameState.cityEvent);
            const enoughBuild = gameState.players[viewerIndex].money >= cost;

            return (
              <div className="card-modal deed-modal">
                <div
                  className="deed-banner"
                  style={tile.groupColor ? { borderTop: `4px solid ${tile.groupColor}` } : undefined}
                >
                  <div className="deed-landmark">
                    <TileIcon tile={tile} mode="deed" />
                  </div>
                  <div className="deed-landmark-tag">
                    {(tile.groupName ? `${tile.groupName} \u00b7 ` : "") + (tile.landmark || "Sertifikat Properti")}
                  </div>
                </div>
                <div className="deed-title">{tile.name}</div>
                <div className={`deed-owner ${owner === null ? "none" : `p${owner}`}`}>
                  {owner === null
                    ? "Belum Dimiliki"
                    : (owner === viewerIndex
                        ? `Milikmu (${gameState.players[owner].name})`
                        : isMateOwned
                          ? `Milik Rekan (${gameState.players[owner].name})`
                          : gameState.players[owner].name) + (isMort ? " \u00b7 DIGADAI" : "")}
                </div>
                <div className="deed-price">
                  Beli: {formatRp(tile.price)} · Rumah: {formatRp(cost)} · Gadai: {formatRp(mortgageValue(tile.price))}
                </div>
                <table className="deed-table">
                  <tbody>
                    {rows.map((row) => (
                      <tr
                        key={row.level}
                        className={owner !== null && !isMort && bldg === row.level ? "current" : undefined}
                      >
                        <td>{row.label}</td>
                        <td>{formatRp(row.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="deed-status">{statusText}</div>
                <div className="deed-actions">
                  {canManage && !isMort && bldg < 4 && gameState.phase !== "debt" && (
                    <>
                      {!grp.complete ? (
                        <button className="btn-soft" disabled>
                          Lengkapi {tile.groupName} ({grp.owned}/{grp.total})
                        </button>
                      ) : grp.anyMortgaged ? (
                        <button className="btn-soft" disabled>
                          Tebus properti gadai di komplek ini dulu
                        </button>
                      ) : (
                        <button
                          className={`btn-ok ${bldg < 3 ? "build-btn" : "hotel-btn"}`}
                          disabled={!enoughBuild}
                          onClick={() => {
                            const idx = deedIndex;
                            setDeedIndex(null);
                            requestBuild(idx);
                          }}
                        >
                          {(bldg < 3 ? `Bangun Rumah (${formatRp(cost)})` : `Upgrade ke Hotel (${formatRp(cost)})`) +
                            (!enoughBuild ? " \u2014 Uang kurang" : "")}
                        </button>
                      )}
                    </>
                  )}
                  {canManage && bldg > 0 && (
                    <button
                      className="btn-ok sell-btn"
                      onClick={() => {
                        const idx = deedIndex;
                        setDeedIndex(null);
                        requestManage("sell-house", idx);
                      }}
                    >
                      {bldg === 4 ? "Jual Hotel" : "Jual 1 Rumah"} (+{formatRp(sellHouseValue(tile.price))})
                    </button>
                  )}
                  {canManage && !isMort && bldg === 0 && (
                    <button
                      className="btn-ok mort-btn"
                      onClick={() => {
                        const idx = deedIndex;
                        setDeedIndex(null);
                        requestManage("mortgage", idx);
                      }}
                    >
                      Gadaikan Properti (+{formatRp(mortgageValue(tile.price))})
                    </button>
                  )}
                  {canManage && isMort && gameState.phase !== "debt" && (
                    <button
                      className="btn-ok build-btn"
                      disabled={gameState.players[viewerIndex].money < redeemCost}
                      onClick={() => {
                        const idx = deedIndex;
                        setDeedIndex(null);
                        requestManage("unmortgage", idx);
                      }}
                    >
                      {`Tebus Gadai (-${formatRp(redeemCost)})` +
                        (gameState.players[viewerIndex].money < redeemCost ? " \u2014 Uang kurang" : "")}
                    </button>
                  )}
                </div>
                <button className="btn-soft" onClick={() => setDeedIndex(null)}>
                  Tutup
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* EXIT CONFIRM MODAL */}
      {exitOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExitOpen(false);
          }}
        >
          <div className="card-modal">
            <div className="card-modal-title">Kembali ke Lobi?</div>
            <div className="card-modal-body">
              Progres permainanmu tersimpan otomatis dan bisa dilanjutkan lagi nanti.
            </div>
            <div className="deed-actions">
              <button className="btn-ok" onClick={returnToLobby}>
                Ya, Kembali ke Lobi
              </button>
              <button className="btn-soft" onClick={() => setExitOpen(false)}>
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRADE MODAL */}
      {gameState && (tradeComposerOpen || incomingTrade) && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && tradeComposerOpen && !incomingTrade) {
              setTradeComposerOpen(false);
            }
          }}
        >
          <div className="card-modal trade-modal">
            <div className="card-modal-title">
              {incomingTrade ? "Tawaran Tukar Masuk" : "Tukar Properti"}
            </div>

            {incomingTrade ? (
              <div>
                <div className="trade-section">
                  <div className="trade-sec-head">
                    <span>
                      {gameState.players[incomingTrade.from].name} Mengajukan Penawaran ke{" "}
                      {gameState.players[incomingTrade.to].name}
                    </span>
                  </div>
                  <div className="trade-summary-list">
                    <div>
                      <b>{isPassAndPlay ? `${gameState.players[incomingTrade.to].name} Menerima:` : "Kamu Menerima:"}</b>{" "}
                      {incomingTrade.offerProps.length === 0 && incomingTrade.offerCash === 0 ? (
                        <i>Tidak ada</i>
                      ) : (
                        <>
                          {incomingTrade.offerProps
                            .map((idx) => BOARD[idx].name + (gameState.mortgaged[idx] ? " (Gadai)" : ""))
                            .join(", ")}
                          {incomingTrade.offerProps.length > 0 && incomingTrade.offerCash > 0 ? ", " : ""}
                          {incomingTrade.offerCash > 0 && <b>{formatRp(incomingTrade.offerCash)}</b>}
                        </>
                      )}
                    </div>
                    <div className="mt-1.5">
                      <b>{isPassAndPlay ? `${gameState.players[incomingTrade.to].name} Memberikan:` : "Kamu Memberikan:"}</b>{" "}
                      {incomingTrade.wantProps.length === 0 && incomingTrade.wantCash === 0 ? (
                        <i>Tidak ada</i>
                      ) : (
                        <>
                          {incomingTrade.wantProps
                            .map((idx) => BOARD[idx].name + (gameState.mortgaged[idx] ? " (Gadai)" : ""))
                            .join(", ")}
                          {incomingTrade.wantProps.length > 0 && incomingTrade.wantCash > 0 ? ", " : ""}
                          {incomingTrade.wantCash > 0 && <b>{formatRp(incomingTrade.wantCash)}</b>}
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="deed-actions">
                  <button
                    className="btn-ok build-btn"
                    disabled={gameState.players[viewerIndex].money < incomingTrade.wantCash}
                    onClick={() => respondTrade(true)}
                  >
                    {gameState.players[viewerIndex].money >= incomingTrade.wantCash ? "Terima Tawaran" : "Saldo Kurang"}
                  </button>
                  <button className="btn-ok mort-btn" onClick={() => respondTrade(false)}>
                    Tolak
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const targetIdx =
                  selectedTradeTarget !== null && eligibleTradeTargets.includes(selectedTradeTarget)
                    ? selectedTradeTarget
                    : eligibleTradeTargets[0];
                if (targetIdx === undefined) return null;
                const me = gameState.players[viewerIndex];
                const opp = gameState.players[targetIdx];
                const dotColors = ["#ef8fae", "#6fb1dd", "#eba368", "#a48ede"];

                const myTradeable = BOARD.map((t, i) => ({ t, i })).filter(
                  ({ t, i }) => gameState.owners[i] === viewerIndex && isOwnableTile(t) && gameState.buildings[i] === 0
                );
                const oppTradeable = BOARD.map((t, i) => ({ t, i })).filter(
                  ({ t, i }) => gameState.owners[i] === targetIdx && isOwnableTile(t) && gameState.buildings[i] === 0
                );

                const offerCash = Math.max(0, Math.min(Math.max(0, me.money), tradeDraft.offerCash));
                const wantCash = Math.max(0, Math.min(Math.max(0, opp.money), tradeDraft.wantCash));
                const hasContent =
                  tradeDraft.offerProps.length > 0 ||
                  tradeDraft.wantProps.length > 0 ||
                  offerCash > 0 ||
                  wantCash > 0;

                return (
                  <div>
                    {eligibleTradeTargets.length > 1 && (
                      <div className="trade-section">
                        <div className="trade-sec-head">
                          <span>Tujuan Penawaran</span>
                          <span className="trade-sec-sub">{fourP ? "Rekan Setim atau Lawan" : "Pilih Pemain Tujuan"}</span>
                        </div>
                        <div className="trade-chips">
                          {eligibleTradeTargets.map((tIdx) => {
                            const pl = gameState.players[tIdx];
                            const roleTag = fourP
                              ? isSameTeam(tIdx, viewerIndex, gameState)
                                ? " (Rekan)"
                                : " (Lawan)"
                              : pl.isBot
                                ? " (Bot)"
                                : "";
                            return (
                              <button
                                key={tIdx}
                                type="button"
                                className={`trade-chip${tIdx === targetIdx ? " selected" : ""}`}
                                onClick={() => {
                                  setSelectedTradeTarget(tIdx);
                                  setTradeDraft((prev) => ({ ...prev, wantProps: [], wantCash: 0 }));
                                }}
                              >
                                <span className="trade-chip-bar" style={{ background: dotColors[tIdx] || "#8ec2e6" }} />
                                <span>{pl.name + roleTag}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="trade-section">
                      <div className="trade-sec-head">
                        <span>Yang Kamu Tawarkan</span>
                        <span className="trade-sec-sub">Saldo: {formatRp(me.money)}</span>
                      </div>
                      <div className="trade-chips">
                        {myTradeable.length === 0 ? (
                          <div className="trade-empty">Tidak ada properti bebas bangunan untuk ditukar.</div>
                        ) : (
                          myTradeable.map(({ t, i }) => {
                            const sel = tradeDraft.offerProps.includes(i);
                            return (
                              <button
                                key={i}
                                type="button"
                                className={`trade-chip${sel ? " selected" : ""}`}
                                onClick={() =>
                                  setTradeDraft((prev) => ({
                                    ...prev,
                                    offerProps: sel
                                      ? prev.offerProps.filter((x) => x !== i)
                                      : [...prev.offerProps, i],
                                  }))
                                }
                              >
                                <span className="trade-chip-bar" style={{ background: t.groupColor || "#b9cde0" }} />
                                <span>{t.name + (gameState.mortgaged[i] ? " (Gadai)" : "")}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                      <div className="trade-cash-row">
                        <span className="trade-cash-val">
                          Uang: <b>{formatRp(offerCash)}</b>
                        </span>
                        <div className="trade-cash-btns">
                          {[-10000, 10000, 50000].map((delta) => (
                            <button
                              key={delta}
                              type="button"
                              className="trade-cash-btn"
                              onClick={() =>
                                setTradeDraft((prev) => ({
                                  ...prev,
                                  offerCash: Math.max(0, Math.min(Math.max(0, me.money), prev.offerCash + delta)),
                                }))
                              }
                            >
                              {delta > 0 ? `+${delta / 1000}rb` : `${delta / 1000}rb`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="trade-section">
                      <div className="trade-sec-head">
                        <span>Yang Kamu Minta dari {opp.name}</span>
                        <span className="trade-sec-sub">Saldo: {formatRp(opp.money)}</span>
                      </div>
                      <div className="trade-chips">
                        {oppTradeable.length === 0 ? (
                          <div className="trade-empty">Tidak ada properti bebas bangunan untuk ditukar.</div>
                        ) : (
                          oppTradeable.map(({ t, i }) => {
                            const sel = tradeDraft.wantProps.includes(i);
                            return (
                              <button
                                key={i}
                                type="button"
                                className={`trade-chip${sel ? " selected" : ""}`}
                                onClick={() =>
                                  setTradeDraft((prev) => ({
                                    ...prev,
                                    wantProps: sel
                                      ? prev.wantProps.filter((x) => x !== i)
                                      : [...prev.wantProps, i],
                                  }))
                                }
                              >
                                <span className="trade-chip-bar" style={{ background: t.groupColor || "#b9cde0" }} />
                                <span>{t.name + (gameState.mortgaged[i] ? " (Gadai)" : "")}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                      <div className="trade-cash-row">
                        <span className="trade-cash-val">
                          Uang: <b>{formatRp(wantCash)}</b>
                        </span>
                        <div className="trade-cash-btns">
                          {[-10000, 10000, 50000].map((delta) => (
                            <button
                              key={delta}
                              type="button"
                              className="trade-cash-btn"
                              onClick={() =>
                                setTradeDraft((prev) => ({
                                  ...prev,
                                  wantCash: Math.max(0, Math.min(Math.max(0, opp.money), prev.wantCash + delta)),
                                }))
                              }
                            >
                              {delta > 0 ? `+${delta / 1000}rb` : `${delta / 1000}rb`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="deed-actions">
                      <button className="btn-ok" disabled={!hasContent} onClick={sendTradeOffer}>
                        Kirim Tawaran
                      </button>
                      <button className="btn-soft" onClick={() => setTradeComposerOpen(false)}>
                        Batal
                      </button>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* 2V2 TEAMMATE AID MODAL */}
      {gameState && aidModalOpen && myMate && myMateIdx !== null && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAidModalOpen(false);
          }}
        >
          <div className="card-modal">
            <div className="card-modal-type community">Bantuan Dana 2v2</div>
            <div className="card-modal-title">Kirim Dana ke {myMate.name}</div>
            <div className="card-modal-body">
              Saldo {gameState.players[viewerIndex].name}: <b>{formatRp(gameState.players[viewerIndex].money)}</b>
              <br />
              Saldo {myMate.name}: <b>{formatRp(myMate.money)}</b>
              {myMate.money < 0 && (
                <>
                  <br />
                  <span>
                    Rekan butuh minimal <b>{formatRp(Math.abs(myMate.money))}</b> untuk melunasi utang!
                  </span>
                </>
              )}
            </div>
            {myMate.money < 0 && gameState.players[viewerIndex].money >= Math.abs(myMate.money) && (
              <div className="deed-actions mb-2">
                <button className="btn-ok build-btn" onClick={() => sendAid(Math.abs(myMate.money))}>
                  Lunasi Utang Rekan ({formatRp(Math.abs(myMate.money))})
                </button>
              </div>
            )}
            <div className="aid-grid">
              {[25000, 50000, 100000, 200000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className="btn-ok"
                  disabled={gameState.players[viewerIndex].money < amt}
                  onClick={() => sendAid(amt)}
                >
                  {formatRp(amt)}
                </button>
              ))}
            </div>
            <button className="btn-soft" onClick={() => setAidModalOpen(false)}>
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER SUMMARY MODAL */}
      {showGameoverModal && gameState && gameState.winner !== null && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGameoverDismissed(true);
          }}
        >
          {(() => {
            const winIdx = gameState.winner;
            const winner = gameState.players[winIdx];
            const iWon = fourP ? gameState.winnerTeam === myTeam : winIdx === viewerIndex;
            const winTeamLabel = gameState.winnerTeam === 0 ? "Tim A" : "Tim B";
            const winNames = gameState.players
              .filter((pl) => pl.team === gameState.winnerTeam)
              .map((pl) => pl.name)
              .join(" & ");

            const statsList = gameState.players.map((_, pIdx) => {
              let propCount = 0;
              let houseCount = 0;
              let hotelCount = 0;
              let assetValue = 0;
              for (let i = 0; i < TILE_COUNT; i++) {
                const price = BOARD[i].price;
                if (gameState.owners[i] === pIdx && isOwnableTile(BOARD[i]) && price) {
                  const b = gameState.buildings[i] || 0;
                  propCount++;
                  if (b === 4) hotelCount++;
                  else houseCount += b;
                  assetValue += gameState.mortgaged[i] ? mortgageValue(price) : price;
                  assetValue += b * houseCost(price);
                }
              }
              const cash = gameState.players[pIdx].money;
              const st = gameState.stats[pIdx] || { rolls: 0, rentPaid: 0, rentEarned: 0, taxPaid: 0, cardsDrawn: 0 };
              return {
                netWorth: cash + assetValue,
                cash,
                propCount,
                houseCount,
                hotelCount,
                rolls: st.rolls || 0,
                rentEarned: st.rentEarned || 0,
                rentPaid: st.rentPaid || 0,
                taxPaid: st.taxPaid || 0,
                cardsDrawn: st.cardsDrawn || 0,
              };
            });

            return (
              <div className={`card-modal gameover-modal${multiSeat ? " four-col" : ""}`}>
                <div className="card-modal-type community">
                  {isPassAndPlay
                    ? "Permainan Selesai"
                    : iWon
                      ? fourP
                        ? "Tim Kamu Menang!"
                        : "Selamat, Kamu Menang!"
                      : "Permainan Berakhir"}
                </div>
                <div className="card-modal-title">
                  {fourP ? `${winTeamLabel} (${winNames}) Juara!` : `${winner.name} Juara City Tycoon!`}
                </div>
                <div className="gameover-sub">
                  {gameState.winReason || `${winner.name} menguasai perekonomian kota.`}
                </div>
                <table className={`stats-table${multiSeat ? " four-col" : ""}`}>
                  <thead>
                    <tr>
                      <th>Statistik</th>
                      {gameState.players.map((pl, idx) => (
                        <th key={idx}>{pl.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Kekayaan</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{formatRpShort(s.netWorth)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Tunai</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{formatRpShort(s.cash)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Properti</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{s.propCount} aset</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Bangunan</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{`${s.houseCount}R/${s.hotelCount}H`}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Lempar</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{s.rolls}x</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Sewa Masuk</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{formatRpShort(s.rentEarned)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Sewa Keluar</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{formatRpShort(s.rentPaid)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Pajak</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{formatRpShort(s.taxPaid)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>Kartu</td>
                      {statsList.map((s, idx) => (
                        <td key={idx}>{s.cardsDrawn}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <div className="deed-actions">
                  <button className="btn-ok" onClick={handleRestart}>
                    Main Lagi
                  </button>
                  <button className="btn-soft" onClick={() => setGameoverDismissed(true)}>
                    Lihat Papan
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* CITY EVENT INFO MODAL */}
      {gameState && eventInfoOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEventInfoOpen(false);
          }}
        >
          {(() => {
            const activeEv = getCityEventDef(gameState.cityEvent);
            let minRolls = Infinity;
            for (let i = 0; i < gameState.players.length; i++) {
              if (gameState.players[i] && !gameState.players[i].bankrupt) {
                const r = gameState.stats?.[i]?.rolls || 0;
                if (r < minRolls) minRolls = r;
              }
            }
            const safeMin = minRolls === Infinity ? 0 : minRolls;
            const target = gameState.cityEventNextRoll || CITY_EVENT_INTERVAL;
            const rem = Math.max(1, target - safeMin);
            return (
              <div className="card-modal trade-modal">
                <div className="card-modal-type chance">Event Kota (Tiap 5 Putaran)</div>
                <div className="card-modal-title">{activeEv ? activeEv.title : "Belum Ada Event Aktif"}</div>
                <div className="deed-status">
                  {activeEv ? (
                    <>
                      <b>{activeEv.badge}</b> — {activeEv.desc}
                      <br />
                      <span>
                        Berganti otomatis setelah semua pemain lempar dadu <b>{target}x</b> (sisa {rem} putaran lagi).
                      </span>
                    </>
                  ) : (
                    <>
                      Putaran awal masih tenang ({safeMin}/{CITY_EVENT_INTERVAL} lemparan). Event Kota pertama aktif
                      setelah semua pemain selesai mengocok dadu sebanyak <b>5x</b>!
                    </>
                  )}
                </div>
                <div className="trade-section">
                  <div className="trade-sec-head">
                    <span>Daftar 8 Event Kota</span>
                    <span className="trade-sec-sub">Acak tiap 5 putaran</span>
                  </div>
                  <div className="trade-summary-list">
                    {CITY_EVENTS.map((ev) => (
                      <div key={ev.id}>
                        <b>{ev.title}</b> ({ev.badge})
                      </div>
                    ))}
                  </div>
                </div>
                <button className="btn-soft" onClick={() => setEventInfoOpen(false)}>
                  Tutup
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
