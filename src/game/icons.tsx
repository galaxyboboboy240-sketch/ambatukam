import React from "react";
import type { PawnKey, Tile } from "./types";
import { LandmarkIcon } from "./landmarks";

export const PawnIcon: React.FC<{ pawn: PawnKey }> = ({ pawn }) => {
  switch (pawn) {
    case "car":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(0,3)">
            <path d="M3 11 L6 6 Q7 5 8.5 5 L15.5 5 Q17 5 18 6 L21 11" fill="#ef8fae" stroke="#c96a8a" strokeWidth="1" />
            <rect x="2" y="11" width="20" height="4.5" rx="2" fill="#f5a8c0" stroke="#c96a8a" strokeWidth="0.8" />
            <circle cx="7" cy="15.5" r="2" fill="#4a5568" />
            <circle cx="17" cy="15.5" r="2" fill="#4a5568" />
            <circle cx="7" cy="15.5" r="0.8" fill="#a0aec0" />
            <circle cx="17" cy="15.5" r="0.8" fill="#a0aec0" />
            <rect x="8" y="6.5" width="7" height="3.5" rx="1" fill="#fff0f5" opacity="0.85" />
          </g>
        </svg>
      );
    case "rocket":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(3,0)">
            <path d="M9 1 L14 13 L4 13 Z" fill="#6fb1dd" stroke="#4a8ab8" strokeWidth="0.8" />
            <rect x="5" y="13" width="8" height="3" fill="#8ec2e6" stroke="#4a8ab8" strokeWidth="0.6" />
            <path d="M5 13 L4 18 L6 18 Z" fill="#a9cce9" />
            <path d="M13 13 L14 18 L12 18 Z" fill="#a9cce9" />
            <path d="M6 16 L9 23 L12 16 Z" fill="#f5c66a" opacity="0.9" />
            <circle cx="9" cy="8" r="2" fill="#e8f4fc" stroke="#4a8ab8" strokeWidth="0.6" />
          </g>
        </svg>
      );
    case "crown":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 17 L4 8 L9 12 L12 5 L15 12 L20 8 L21 17 Z" fill="#f5c66a" stroke="#a67c32" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="4" y="17" width="16" height="3" rx="1" fill="#e8b855" stroke="#a67c32" strokeWidth="1" />
          <circle cx="12" cy="4.5" r="1.3" fill="#ef8fae" />
          <circle cx="4" cy="7.5" r="1.2" fill="#8ec2e6" />
          <circle cx="20" cy="7.5" r="1.2" fill="#8ec2e6" />
        </svg>
      );
    case "cat":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 11 L6 4 L10 7.5 Q12 7 14 7.5 L18 4 L19 11 Q20 15 18 18 Q15 20 12 20 Q9 20 6 18 Q4 15 5 11 Z" fill="#e5ddf3" stroke="#7a6ba8" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="9.5" cy="12.5" r="1.2" fill="#4a5568" />
          <circle cx="14.5" cy="12.5" r="1.2" fill="#4a5568" />
          <polygon points="11,14.5 13,14.5 12,16" fill="#ef8fae" />
          <path d="M10 16.5 Q12 18 14 16.5" fill="none" stroke="#7a6ba8" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
    case "dino":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 19 L7 11 Q7 5 13 5 Q18 5 19 8.5 Q19.5 11 16.5 11.5 L14 11.5 L14 14 Q16 14 17 16 L17 19 L14 19 L14 17 L10.5 17 L10.5 19 Z" fill="#9bd4a8" stroke="#4f8e64" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M5.5 15.5 L7 13 L7 17 Z" fill="#7ec290" stroke="#4f8e64" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M8.5 6.5 L9.5 4.2 L11 6 M12 5.2 L13.2 3.2 L14.5 5.2" fill="#f5c66a" stroke="#4f8e64" strokeWidth="0.7" strokeLinejoin="round" />
          <circle cx="15" cy="8" r="1.1" fill="#3a4d5c" />
          <path d="M15.5 10.2 Q17 10.4 18 9.8" fill="none" stroke="#4f8e64" strokeWidth="0.8" strokeLinecap="round" />
        </svg>
      );
    case "robot":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <line x1="12" y1="3" x2="12" y2="6.5" stroke="#5d7f9c" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="12" cy="2.6" r="1.4" fill="#ef8fae" stroke="#5d7f9c" strokeWidth="0.8" />
          <rect x="5" y="6.5" width="14" height="11" rx="3" fill="#b8daf0" stroke="#5d7f9c" strokeWidth="1.1" />
          <rect x="7.5" y="9" width="9" height="4.5" rx="1.5" fill="#435a6e" />
          <circle cx="10" cy="11.2" r="1.1" fill="#8be0b8" />
          <circle cx="14" cy="11.2" r="1.1" fill="#8be0b8" />
          <path d="M9 15.3 L15 15.3" stroke="#5d7f9c" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="3" y="10" width="2" height="4" rx="0.8" fill="#f5c66a" stroke="#5d7f9c" strokeWidth="0.8" />
          <rect x="19" y="10" width="2" height="4" rx="0.8" fill="#f5c66a" stroke="#5d7f9c" strokeWidth="0.8" />
          <rect x="8" y="17.5" width="8" height="3" rx="1" fill="#9bc2df" stroke="#5d7f9c" strokeWidth="0.9" />
        </svg>
      );
    case "ship":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <line x1="11.5" y1="3" x2="11.5" y2="15" stroke="#6f879e" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M11.5 3.5 L19 13.5 L11.5 13.5 Z" fill="#fde5b4" stroke="#c9954d" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M11 5.5 L5.5 13.5 L11 13.5 Z" fill="#f5b6c9" stroke="#b96a86" strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M3 15 L21 15 L18.5 19.5 Q12 20.5 5.5 19.5 Z" fill="#8ec2e6" stroke="#4f7c9e" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M4 21 Q8 19.8 12 21 Q16 22.2 20 21" fill="none" stroke="#7fb8dc" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case "bear":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="6.5" cy="7" r="3" fill="#e9c496" stroke="#a67c4e" strokeWidth="1.1" />
          <circle cx="17.5" cy="7" r="3" fill="#e9c496" stroke="#a67c4e" strokeWidth="1.1" />
          <circle cx="6.5" cy="7" r="1.4" fill="#f5d9b5" />
          <circle cx="17.5" cy="7" r="1.4" fill="#f5d9b5" />
          <circle cx="12" cy="13" r="7.2" fill="#f0cfa3" stroke="#a67c4e" strokeWidth="1.1" />
          <ellipse cx="12" cy="14.8" rx="3.1" ry="2.3" fill="#fff3e0" />
          <circle cx="9.3" cy="11.5" r="1.1" fill="#4a5568" />
          <circle cx="14.7" cy="11.5" r="1.1" fill="#4a5568" />
          <ellipse cx="12" cy="14" rx="1.2" ry="0.9" fill="#7a5330" />
          <path d="M10.8 15.6 Q12 16.7 13.2 15.6" fill="none" stroke="#7a5330" strokeWidth="0.9" strokeLinecap="round" />
        </svg>
      );
  }
};

export const GameIcon: React.FC<{ iconKey: string }> = ({ iconKey }) => {
  switch (iconKey) {
    case "t_start":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="2" width="1.8" height="20" rx=".9" fill="#7ba868" />
          <path d="M5.8 3 L20 6.5 L5.8 10 Z" fill="#e8a0b4" />
        </svg>
      );
    case "t_chance":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" fill="#fdeacb" stroke="#e8b96a" strokeWidth="1.5" />
          <path d="M9 9 Q9 6 12 6 Q15 6 15 9 Q15 11 12 12 L12 14" fill="none" stroke="#b8833a" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="17" r="1.1" fill="#b8833a" />
        </svg>
      );
    case "t_community":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="9" width="18" height="11" rx="1.5" fill="#e8c99a" stroke="#a08050" strokeWidth="1.3" />
          <path d="M3 9 Q3 5 7 5 L17 5 Q21 5 21 9" fill="#f0d5a8" stroke="#a08050" strokeWidth="1.3" />
          <rect x="10.5" y="9" width="3" height="4" fill="#c9a060" />
          <rect x="3" y="13" width="18" height="1.2" fill="#a08050" />
        </svg>
      );
    case "t_tax":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="8" width="18" height="10" rx="1.5" fill="#f9dcc0" stroke="#c9925c" strokeWidth="1.2" />
          <circle cx="12" cy="13" r="3.4" fill="#f0d0a0" stroke="#c9925c" strokeWidth="1" />
          <text x="12" y="14.5" textAnchor="middle" fontSize="4" fontWeight="700" fill="#c9925c" fontFamily="Arial,sans-serif">Rp</text>
          <rect x="2" y="18" width="20" height="1.8" fill="#c9925c" />
        </svg>
      );
    case "t_jail":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="3" width="16" height="18" fill="#e5ddf3" stroke="#7a6ba8" strokeWidth="1.3" />
          <line x1="8" y1="3" x2="8" y2="21" stroke="#7a6ba8" strokeWidth="1.5" />
          <line x1="12" y1="3" x2="12" y2="21" stroke="#7a6ba8" strokeWidth="1.5" />
          <line x1="16" y1="3" x2="16" y2="21" stroke="#7a6ba8" strokeWidth="1.5" />
        </svg>
      );
    case "t_free":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" fill="#c5dcee" stroke="#55708a" strokeWidth="1.5" />
          <text x="12" y="17" textAnchor="middle" fontSize="13" fontWeight="700" fill="#55708a" fontFamily="Arial,sans-serif">P</text>
        </svg>
      );
    case "t_gotojail":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="3" width="11" height="18" fill="#e5ddf3" stroke="#7a6ba8" strokeWidth="1.2" />
          <line x1="13" y1="3" x2="13" y2="21" stroke="#7a6ba8" strokeWidth="1.2" />
          <line x1="16" y1="3" x2="16" y2="21" stroke="#7a6ba8" strokeWidth="1.2" />
          <line x1="19" y1="3" x2="19" y2="21" stroke="#7a6ba8" strokeWidth="1.2" />
          <path d="M3 12 L9 12 M6 9 L9 12 L6 15" fill="none" stroke="#c96a8a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "c_flag":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="2" width="1.8" height="20" rx=".9" fill="#7ba868" />
          <path d="M5.8 3 L20 6.5 L5.8 10 Z" fill="#e8a0b4" />
        </svg>
      );
    case "c_money":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" fill="#b6e0c4" stroke="#4f9a70" strokeWidth="1.5" />
          <text x="12" y="15.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4f9a70" fontFamily="Arial,sans-serif">Rp</text>
        </svg>
      );
    case "c_heart":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 20 Q4 14 4 9 Q4 5 8 5 Q10 5 12 8 Q14 5 16 5 Q20 5 20 9 Q20 14 12 20 Z" fill="#f5a8c0" stroke="#c96a8a" strokeWidth="1.3" />
        </svg>
      );
    case "c_trophy":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 4 L17 4 L17 9 Q17 13 12 15 Q7 13 7 9 Z" fill="#f5c66a" stroke="#b8833a" strokeWidth="1.2" />
          <path d="M7 6 Q4 6 4 9 Q4 11 7 11" fill="none" stroke="#b8833a" strokeWidth="1.2" />
          <path d="M17 6 Q20 6 20 9 Q20 11 17 11" fill="none" stroke="#b8833a" strokeWidth="1.2" />
          <rect x="10" y="15" width="4" height="3" fill="#b8833a" />
          <rect x="8" y="18" width="8" height="2" rx="0.5" fill="#f5c66a" stroke="#b8833a" strokeWidth="1" />
        </svg>
      );
    case "c_warning":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 3 L21 20 L3 20 Z" fill="#fdeacb" stroke="#b8833a" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="11" y="9" width="2" height="6" fill="#b8833a" />
          <circle cx="12" cy="17.3" r="1" fill="#b8833a" />
        </svg>
      );
    case "c_bank":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 10 L12 4 L22 10 Z" fill="#c5dcee" stroke="#55708a" strokeWidth="1.2" />
          <rect x="4" y="10" width="16" height="9" fill="#dcebf8" stroke="#55708a" strokeWidth="1.2" />
          <rect x="7" y="12" width="2" height="5" fill="#55708a" />
          <rect x="11" y="12" width="2" height="5" fill="#55708a" />
          <rect x="15" y="12" width="2" height="5" fill="#55708a" />
          <rect x="2" y="19" width="20" height="2" fill="#55708a" />
        </svg>
      );
    case "c_book":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 4 L12 6 L21 4 L21 19 L12 21 L3 19 Z" fill="#b6e0c4" stroke="#4f9a70" strokeWidth="1.2" />
          <line x1="12" y1="6" x2="12" y2="21" stroke="#4f9a70" strokeWidth="1.2" />
        </svg>
      );
    case "c_gear":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="7" fill="none" stroke="#55708a" strokeWidth="3.2" />
          <circle cx="12" cy="12" r="2.6" fill="#55708a" />
          <rect x="10.5" y="1.5" width="3" height="4" fill="#55708a" />
          <rect x="10.5" y="18.5" width="3" height="4" fill="#55708a" />
          <rect x="1.5" y="10.5" width="4" height="3" fill="#55708a" />
          <rect x="18.5" y="10.5" width="4" height="3" fill="#55708a" />
        </svg>
      );
    case "c_jail":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="3" width="16" height="18" fill="#e5ddf3" stroke="#7a6ba8" strokeWidth="1.4" />
          <line x1="8" y1="3" x2="8" y2="21" stroke="#7a6ba8" strokeWidth="1.6" />
          <line x1="12" y1="3" x2="12" y2="21" stroke="#7a6ba8" strokeWidth="1.6" />
          <line x1="16" y1="3" x2="16" y2="21" stroke="#7a6ba8" strokeWidth="1.6" />
        </svg>
      );
    case "c_chart":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="14" width="5" height="7" fill="#c5dcee" stroke="#55708a" strokeWidth="1" />
          <rect x="10" y="9" width="5" height="12" fill="#a9cce9" stroke="#55708a" strokeWidth="1" />
          <rect x="17" y="4" width="5" height="17" fill="#8ec2e6" stroke="#55708a" strokeWidth="1" />
        </svg>
      );
    case "c_briefcase":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="7" width="18" height="13" rx="1.5" fill="#e8c99a" stroke="#a08050" strokeWidth="1.3" />
          <rect x="9" y="4" width="6" height="4" rx="1" fill="none" stroke="#a08050" strokeWidth="1.4" />
          <rect x="10" y="12" width="4" height="2" fill="#a08050" />
        </svg>
      );
    case "c_gift":
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="10" width="18" height="11" fill="#f5a8c0" stroke="#c96a8a" strokeWidth="1.2" />
          <rect x="3" y="7" width="18" height="3" fill="#ef8fae" stroke="#c96a8a" strokeWidth="1.2" />
          <rect x="10.5" y="7" width="3" height="14" fill="#fdeacb" stroke="#c96a8a" strokeWidth="1" />
          <path d="M10 7 Q7 3 10.5 3 Q12 4 12 7" fill="#fdeacb" stroke="#c96a8a" strokeWidth="1" />
          <path d="M14 7 Q17 3 13.5 3 Q12 4 12 7" fill="#fdeacb" stroke="#c96a8a" strokeWidth="1" />
        </svg>
      );
    case "c_shield":
    default:
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 3 L20 6 L20 12 Q20 18 12 21 Q4 18 4 12 L4 6 Z" fill="#c5dcee" stroke="#55708a" strokeWidth="1.4" />
          <path d="M8 12 L11 15 L16 9" fill="none" stroke="#55708a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const TileIcon: React.FC<{ tile: Tile; mode?: "tile" | "deed" }> = ({ tile, mode = "tile" }) => {
  if (tile.type === "property" || tile.type === "station" || tile.type === "utility") {
    return <LandmarkIcon cityName={tile.name} mode={mode} />;
  }
  if (tile.type === "start") return <GameIcon iconKey="t_start" />;
  if (tile.type === "chance") return <GameIcon iconKey="t_chance" />;
  if (tile.type === "community") return <GameIcon iconKey="t_community" />;
  if (tile.type === "tax") return <GameIcon iconKey="t_tax" />;
  if (tile.type === "jail") return <GameIcon iconKey="t_jail" />;
  if (tile.type === "free") return <GameIcon iconKey="t_free" />;
  if (tile.type === "gotojail") return <GameIcon iconKey="t_gotojail" />;
  return <GameIcon iconKey="t_chance" />;
};
