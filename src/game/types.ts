export type TileType =
  | "start"
  | "property"
  | "station"
  | "utility"
  | "chance"
  | "community"
  | "tax"
  | "jail"
  | "free"
  | "gotojail";

export interface Tile {
  name: string;
  type: TileType;
  price?: number;
  amount?: number;
  landmark?: string;
  group?: string;
  groupName?: string;
  groupColor?: string;
}

export type PawnKey = "car" | "rocket" | "crown" | "cat" | "dino" | "robot" | "ship" | "bear";
export type GameMode = "ffa" | "2v2" | "1v1";
export type GamePhase = "roll" | "moving" | "buy" | "build" | "debt" | "over";
export type BotDifficulty = "easy" | "normal" | "hard";
export type CityEventId =
  | "tourism"
  | "construction"
  | "tax_free"
  | "transport"
  | "start_bonus"
  | "recession"
  | "free_park"
  | "redeem_promo";

export interface CityEventDef {
  id: CityEventId;
  title: string;
  badge: string;
  desc: string;
  tone: "gold" | "mint" | "sky" | "rose" | "violet";
}

export interface SeatConfig {
  kind: "player" | "bot";
  name: string;
  pawn?: PawnKey;
}

export interface Player {
  name: string;
  money: number;
  pos: number;
  jailTurns: number;
  jailCards: number;
  pawn: PawnKey;
  team: number;
  isBot: boolean;
  bankrupt: boolean;
}

export interface PlayerStats {
  rolls: number;
  rentPaid: number;
  rentEarned: number;
  taxPaid: number;
  cardsDrawn: number;
}

export interface CardEffect {
  type: "money" | "advance" | "move" | "transfer" | "repairs" | "jailfree";
  amount?: number;
  to?: number;
  money?: number;
  passStart?: boolean;
  steps?: number;
  perHouse?: number;
  perHotel?: number;
}

export interface CardDef {
  title: string;
  iconKey: string;
  body: string;
  effect: CardEffect;
}

export interface CardPopupState {
  type: "chance" | "community";
  title: string;
  iconKey: string;
  body: string;
}

export interface TradeOffer {
  from: number;
  to: number;
  offerProps: number[];
  offerCash: number;
  wantProps: number[];
  wantCash: number;
}

export interface GameState {
  mode: GameMode;
  botDifficulty?: BotDifficulty;
  cityEventsEnabled?: boolean;
  cityEvent?: CityEventId | null;
  cityEventNextRoll?: number;
  currency: "IDR";
  players: Player[];
  owners: (number | null)[];
  buildings: number[];
  mortgaged: boolean[];
  turn: number;
  phase: GamePhase;
  dice1: number | null;
  dice2: number | null;
  doublesCount: number;
  extraTurn: boolean;
  pendingIndex: number | null;
  winner: number | null;
  winnerTeam: number | null;
  winReason: string;
  cardPopup: CardPopupState | null;
  cardLandingPending: boolean;
  freeParkPot: number;
  tradeOffer: TradeOffer | null;
  botTradeCooldown?: number;
  stats: PlayerStats[];
  chanceDeck: number[];
  communityDeck: number[];
  lastChanceIdx: number | null;
  lastCommunityIdx: number | null;
  log: string[];
}

export interface SavedSession {
  roomCode: string;
  isHost: boolean;
  myIndex: number;
  offlineMode: boolean;
  state: GameState;
  savedAt: number;
}
