import React from "react";

function CityLandmarkArtwork({ cityName }: { cityName: string }) {
  switch (cityName) {
    case "Jl. Maple":
      return (
        <>
          <rect x="6" y="38" width="36" height="4" rx="2" fill="#b6dfc1" />
          <path d="M12 24 L24 13 L36 24 Z" fill="#f3b0c3" stroke="#7d5c6c" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="29" y="13" width="3.5" height="6" fill="#d996a8" stroke="#7d5c6c" strokeWidth="1" />
          <rect x="14" y="24" width="20" height="14" fill="#fff7ed" stroke="#7d5c6c" strokeWidth="1.3" />
          <rect x="21.5" y="29" width="5" height="9" rx="1" fill="#a9cce9" stroke="#7d5c6c" strokeWidth="1" />
          <rect x="16" y="27" width="3.5" height="3.5" fill="#d7ebf9" stroke="#7d5c6c" strokeWidth="0.9" />
          <circle cx="40" cy="27" r="5" fill="#f5b88a" stroke="#9e6d4b" strokeWidth="1.1" />
          <rect x="39" y="32" width="2" height="6" fill="#9e6d4b" />
        </>
      );

    case "Jl. Cedar":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="2" fill="#b7dec0" />
          <polygon points="11,38 15,25 19,38" fill="#8cc49d" stroke="#537a60" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points="12,30 15,20 18,30" fill="#a2d5b0" stroke="#537a60" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M19 25 L30 15 L41 25 Z" fill="#dfbe9a" stroke="#7a6049" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="21" y="25" width="18" height="13" fill="#f4dec2" stroke="#7a6049" strokeWidth="1.3" />
          <rect x="27.5" y="30" width="5" height="8" fill="#b88f6a" stroke="#7a6049" strokeWidth="1" />
          <rect x="23" y="27.5" width="3.5" height="3.5" fill="#fdeacb" stroke="#7a6049" strokeWidth="0.9" />
          <rect x="33.5" y="27.5" width="3.5" height="3.5" fill="#fdeacb" stroke="#7a6049" strokeWidth="0.9" />
        </>
      );

    case "Jl. Pine":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="2" fill="#c3e2cc" />
          <rect x="11" y="18" width="13" height="20" rx="1" fill="#fdeacb" stroke="#7a6e5b" strokeWidth="1.3" />
          <rect x="24" y="14" width="13" height="24" rx="1" fill="#dcebf8" stroke="#5d758c" strokeWidth="1.3" />
          <path d="M10 18 L17.5 12 L25 18 Z" fill="#f5a8c0" stroke="#7a6e5b" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M23 14 L30.5 8 L38 14 Z" fill="#a9cce9" stroke="#5d758c" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="14" y="22" width="3" height="3.5" fill="#a9cce9" />
          <rect x="19" y="22" width="3" height="3.5" fill="#a9cce9" />
          <rect x="27" y="18" width="3" height="3.5" fill="#fdeacb" />
          <rect x="31.5" y="18" width="3" height="3.5" fill="#fdeacb" />
          <rect x="15.5" y="31" width="4" height="7" fill="#d996a8" />
          <rect x="28.5" y="30" width="4" height="8" fill="#7caad1" />
        </>
      );

    case "Teluk Birch":
      return (
        <>
          <path d="M4 37 Q12 34 20 37 Q28 40 36 37 Q41 35 44 37 L44 42 L4 42 Z" fill="#a9d4f2" />
          <polygon points="19,36 21.5,14 26.5,14 29,36" fill="#ffffff" stroke="#5c768d" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="20.4,24 27.6,24 28,28 20,28" fill="#ef9cb6" />
          <polygon points="21.1,17 26.9,17 27.2,20 20.8,20" fill="#ef9cb6" />
          <rect x="20.5" y="10.5" width="7" height="3.5" fill="#fde39c" stroke="#5c768d" strokeWidth="1.1" />
          <path d="M19.5 10.5 L24 6 L28.5 10.5 Z" fill="#ef8fae" stroke="#5c768d" strokeWidth="1.1" strokeLinejoin="round" />
          <line x1="30" y1="11" x2="36" y2="9" stroke="#f5c66a" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="18" y1="11" x2="12" y2="9" stroke="#f5c66a" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );

    case "Lisbon":
      return (
        <>
          <path d="M4 37 Q14 34 24 37 Q34 40 44 37 L44 42 L4 42 Z" fill="#9bcbed" />
          <rect x="9" y="28" width="20" height="9" rx="1" fill="#f7e8d3" stroke="#756352" strokeWidth="1.2" />
          <rect x="23" y="12" width="11" height="25" rx="1" fill="#fbf1e3" stroke="#756352" strokeWidth="1.3" />
          <rect x="22" y="10" width="13" height="3" fill="#e5c8a2" stroke="#756352" strokeWidth="1" />
          <path d="M11 28 L11 25 L14 25 L14 28 M17 28 L17 25 L20 25 L20 28" fill="#ebd2b0" stroke="#756352" strokeWidth="0.9" />
          <rect x="26.5" y="16" width="4" height="6" rx="2" fill="#a9cce9" stroke="#756352" strokeWidth="0.9" />
          <rect x="26.5" y="26" width="4" height="6" rx="2" fill="#a9cce9" stroke="#756352" strokeWidth="0.9" />
          <polygon points="26,10 28.5,5 31,10" fill="#ef9cb6" stroke="#756352" strokeWidth="1" />
        </>
      );

    case "Istanbul":
      return (
        <>
          <rect x="6" y="37" width="36" height="4" rx="1.5" fill="#d7e4ef" />
          <rect x="9" y="13" width="3" height="24" fill="#f2e6d8" stroke="#6c7b8c" strokeWidth="1.1" />
          <polygon points="8.5,13 10.5,7 12.5,13" fill="#8ec2e6" stroke="#6c7b8c" strokeWidth="1" />
          <rect x="36" y="13" width="3" height="24" fill="#f2e6d8" stroke="#6c7b8c" strokeWidth="1.1" />
          <polygon points="35.5,13 37.5,7 39.5,13" fill="#8ec2e6" stroke="#6c7b8c" strokeWidth="1" />
          <rect x="14" y="24" width="20" height="13" fill="#f7efe5" stroke="#6c7b8c" strokeWidth="1.3" />
          <path d="M14 24 Q24 11 34 24 Z" fill="#9bc7e8" stroke="#6c7b8c" strokeWidth="1.3" />
          <path d="M17 24 Q24 16 31 24 Z" fill="#b7d8f0" stroke="#6c7b8c" strokeWidth="1" />
          <line x1="24" y1="13" x2="24" y2="9.5" stroke="#c99b4a" strokeWidth="1.4" />
          <circle cx="24" cy="8.5" r="1.4" fill="none" stroke="#c99b4a" strokeWidth="1.2" />
          <rect x="21.5" y="29" width="5" height="8" rx="2.5" fill="#8fa7bd" />
        </>
      );

    case "Amsterdam":
      return (
        <>
          <rect x="4" y="37" width="40" height="5" rx="1.5" fill="#9ecae8" />
          <rect x="7" y="19" width="11" height="18" fill="#f7c8d6" stroke="#6e5a65" strokeWidth="1.2" />
          <polygon points="7,19 10,19 10,15 15,15 15,19 18,19 12.5,12" fill="#f7c8d6" stroke="#6e5a65" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="18" y="16" width="12" height="21" fill="#fde3bd" stroke="#6e5a65" strokeWidth="1.2" />
          <path d="M18 16 Q24 9 30 16 Z" fill="#f5c66a" stroke="#6e5a65" strokeWidth="1.2" />
          <rect x="30" y="20" width="11" height="17" fill="#c7e4cf" stroke="#536b5c" strokeWidth="1.2" />
          <polygon points="30,20 35.5,13 41,20" fill="#a2cfa9" stroke="#536b5c" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="10" y="23" width="2.2" height="4" fill="#fff" />
          <rect x="13.5" y="23" width="2.2" height="4" fill="#fff" />
          <rect x="21" y="20" width="2.4" height="4.5" fill="#fff" />
          <rect x="25" y="20" width="2.4" height="4.5" fill="#fff" />
          <rect x="33" y="24" width="2.2" height="4" fill="#fff" />
          <rect x="36.5" y="24" width="2.2" height="4" fill="#fff" />
        </>
      );

    case "Madrid":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#d8e3ee" />
          <rect x="9" y="18" width="30" height="20" fill="#f7e8d3" stroke="#7c6d5c" strokeWidth="1.3" />
          <polygon points="18,18 24,11 30,18" fill="#ebd3b5" stroke="#7c6d5c" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="12" y="15" width="24" height="3" fill="#e6c8a2" stroke="#7c6d5c" strokeWidth="1.1" />
          <path d="M12 38 L12 26 Q14.5 22 17 26 L17 38 Z" fill="#a9cce9" stroke="#7c6d5c" strokeWidth="1" />
          <path d="M21 38 L21 24 Q24 19 27 24 L27 38 Z" fill="#a9cce9" stroke="#7c6d5c" strokeWidth="1" />
          <path d="M31 38 L31 26 Q33.5 22 36 26 L36 38 Z" fill="#a9cce9" stroke="#7c6d5c" strokeWidth="1" />
          <circle cx="24" cy="9" r="1.8" fill="#f5c66a" stroke="#7c6d5c" strokeWidth="0.9" />
        </>
      );

    case "Bangkok":
      return (
        <>
          <rect x="6" y="38" width="36" height="4" rx="1.5" fill="#cce3f4" />
          <polygon points="11,38 14,22 17,38" fill="#f7e3b5" stroke="#8c7143" strokeWidth="1.1" />
          <polygon points="31,38 34,22 37,38" fill="#f7e3b5" stroke="#8c7143" strokeWidth="1.1" />
          <polygon points="17,38 24,8 31,38" fill="#f7d188" stroke="#8c7143" strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="24" y1="4.5" x2="24" y2="9" stroke="#b8833a" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="19" y="28" width="10" height="3" rx="1" fill="#ef9cb6" stroke="#8c7143" strokeWidth="0.9" />
          <rect x="20.5" y="21" width="7" height="2.5" rx="1" fill="#b6e0c4" stroke="#8c7143" strokeWidth="0.9" />
          <rect x="22" y="32" width="4" height="6" rx="1.5" fill="#9c7a44" />
        </>
      );

    case "Barcelona":
      return (
        <>
          <rect x="6" y="38" width="36" height="4" rx="1.5" fill="#e2e8f0" />
          <polygon points="12,38 14,15 16.5,38" fill="#f2d3b1" stroke="#7a6452" strokeWidth="1.1" />
          <polygon points="18,38 20.5,9 23,38" fill="#f7dfbe" stroke="#7a6452" strokeWidth="1.1" />
          <polygon points="25,38 27.5,9 30,38" fill="#f7dfbe" stroke="#7a6452" strokeWidth="1.1" />
          <polygon points="31.5,38 34,15 36,38" fill="#f2d3b1" stroke="#7a6452" strokeWidth="1.1" />
          <rect x="16" y="25" width="16" height="13" fill="#f5d8b8" stroke="#7a6452" strokeWidth="1.1" />
          <circle cx="24" cy="29" r="3" fill="#a9cce9" stroke="#7a6452" strokeWidth="1" />
          <circle cx="20.5" cy="8.5" r="1.4" fill="#f5c66a" />
          <circle cx="27.5" cy="8.5" r="1.4" fill="#f5c66a" />
        </>
      );

    case "Jakarta":
      return (
        <>
          <rect x="6" y="38" width="36" height="4" rx="1.5" fill="#cce3d4" />
          <rect x="12" y="33" width="24" height="5" rx="1" fill="#f2ece1" stroke="#6d7682" strokeWidth="1.2" />
          <polygon points="18,33 20,28 28,28 30,33" fill="#f8f5ef" stroke="#6d7682" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="21.5,28 22.7,11 25.3,11 26.5,28" fill="#ffffff" stroke="#6d7682" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="20.5" y="10" width="7" height="2" rx="0.8" fill="#e6ecf2" stroke="#6d7682" strokeWidth="0.9" />
          <path d="M24 3.5 Q26.5 6.5 25.2 10 L22.8 10 Q21.5 6.5 24 3.5 Z" fill="#f5c66a" stroke="#b57d24" strokeWidth="1" />
        </>
      );

    case "Vienna":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#d9e8dc" />
          <rect x="10" y="25" width="28" height="13" fill="#fbf2d8" stroke="#7c735a" strokeWidth="1.2" />
          <path d="M17 25 Q24 14 31 25 Z" fill="#98c9b0" stroke="#5b7e6d" strokeWidth="1.2" />
          <polygon points="22,16 24,7 26,16" fill="#98c9b0" stroke="#5b7e6d" strokeWidth="1.1" />
          <rect x="12" y="28" width="3" height="5" fill="#a9cce9" />
          <rect x="17" y="28" width="3" height="5" fill="#a9cce9" />
          <rect x="28" y="28" width="3" height="5" fill="#a9cce9" />
          <rect x="33" y="28" width="3" height="5" fill="#a9cce9" />
          <rect x="22" y="30" width="4" height="8" rx="2" fill="#c79e6b" />
        </>
      );

    case "Prague":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#e8dff2" />
          <rect x="11" y="20" width="8" height="18" fill="#f6e0c8" stroke="#6c5f78" strokeWidth="1.2" />
          <rect x="29" y="20" width="8" height="18" fill="#f6e0c8" stroke="#6c5f78" strokeWidth="1.2" />
          <polygon points="10.5,20 15,7 19.5,20" fill="#7c87a6" stroke="#515a75" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="28.5,20 33,7 37.5,20" fill="#7c87a6" stroke="#515a75" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="19" y="24" width="10" height="14" fill="#ebd1b7" stroke="#6c5f78" strokeWidth="1.2" />
          <polygon points="19,24 24,18 29,24" fill="#ef9cb6" stroke="#6c5f78" strokeWidth="1.1" />
          <circle cx="24" cy="29" r="3" fill="#fde39c" stroke="#6c5f78" strokeWidth="1" />
        </>
      );

    case "Tokyo":
      return (
        <>
          <rect x="8" y="38" width="32" height="4" rx="1.5" fill="#dce7f2" />
          <path d="M13 38 L22 14 L26 14 L35 38 L30 38 L24 29 L18 38 Z" fill="#f5989d" stroke="#a64b56" strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="17" y="24" width="14" height="3.2" rx="1" fill="#ffffff" stroke="#a64b56" strokeWidth="1" />
          <rect x="20" y="16" width="8" height="2.6" rx="0.8" fill="#ffffff" stroke="#a64b56" strokeWidth="1" />
          <line x1="24" y1="5" x2="24" y2="14" stroke="#a64b56" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="24" cy="5" r="1.5" fill="#fde39c" />
        </>
      );

    case "Paris":
      return (
        <>
          <rect x="8" y="38" width="32" height="4" rx="1.5" fill="#e8e2f0" />
          <path d="M13 38 Q21 25 22.5 8 L25.5 8 Q27 25 35 38 L29.5 38 Q27 31 24 31 Q21 31 18.5 38 Z" fill="#dcb98a" stroke="#7d6448" strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="17" y="26.5" width="14" height="2.5" rx="1" fill="#c79e6b" stroke="#7d6448" strokeWidth="0.9" />
          <rect x="20" y="18" width="8" height="2.2" rx="0.8" fill="#c79e6b" stroke="#7d6448" strokeWidth="0.9" />
          <line x1="24" y1="4.5" x2="24" y2="8.5" stroke="#7d6448" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );

    case "Kyoto":
      return (
        <>
          <rect x="6" y="38" width="36" height="4" rx="1.5" fill="#f9d8e2" />
          <rect x="14" y="18" width="3.2" height="20" fill="#ef868d" stroke="#9e434b" strokeWidth="1" />
          <rect x="30.8" y="18" width="3.2" height="20" fill="#ef868d" stroke="#9e434b" strokeWidth="1" />
          <path d="M8 14 Q24 18 40 14 L39 17.5 Q24 20.5 9 17.5 Z" fill="#ef868d" stroke="#9e434b" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="11" y="21.5" width="26" height="2.6" rx="1" fill="#ef868d" stroke="#9e434b" strokeWidth="1" />
          <rect x="22.3" y="17.5" width="3.4" height="4" fill="#fde39c" stroke="#9e434b" strokeWidth="0.9" />
          <circle cx="11" cy="29" r="3.5" fill="#f7b2c7" />
          <circle cx="37" cy="29" r="3.5" fill="#f7b2c7" />
        </>
      );

    case "Venice":
      return (
        <>
          <rect x="4" y="34" width="40" height="8" rx="2" fill="#9bcbed" />
          <path d="M7 34 Q24 18 41 34 L36 34 Q24 25 12 34 Z" fill="#f5e3cc" stroke="#7a6856" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M11 32 Q24 14 37 32" fill="none" stroke="#7a6856" strokeWidth="1.3" />
          <path d="M13 38 Q24 41 35 38 L33 36 L15 36 Z" fill="#4f6073" />
          <rect x="20" y="34" width="6" height="2.2" rx="1" fill="#f5a8c0" />
        </>
      );

    case "Rome":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#ebd9c3" />
          <path d="M8 38 L8 17 L27 17 L31 23 L40 23 L40 38 Z" fill="#f2d2ad" stroke="#85694e" strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="8" y1="24" x2="39" y2="24" stroke="#85694e" strokeWidth="1" />
          <line x1="8" y1="31" x2="40" y2="31" stroke="#85694e" strokeWidth="1" />
          <rect x="11" y="26.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
          <rect x="17" y="26.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
          <rect x="23" y="26.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
          <rect x="11" y="33.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
          <rect x="17" y="33.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
          <rect x="23" y="33.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
          <rect x="29" y="33.5" width="3" height="4.5" rx="1.5" fill="#85694e" opacity="0.55" />
        </>
      );

    case "Milan":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#e1e9f2" />
          <path d="M9 38 L9 24 L15 19 L19 14 L24 7 L29 14 L33 19 L39 24 L39 38 Z" fill="#fbf5ee" stroke="#7d6f7a" strokeWidth="1.2" strokeLinejoin="round" />
          <line x1="15" y1="19" x2="15" y2="14" stroke="#7d6f7a" strokeWidth="1.1" />
          <line x1="24" y1="7" x2="24" y2="3.5" stroke="#c99b4a" strokeWidth="1.3" />
          <line x1="33" y1="19" x2="33" y2="14" stroke="#7d6f7a" strokeWidth="1.1" />
          <circle cx="24" cy="21" r="2.2" fill="#a9cce9" stroke="#7d6f7a" strokeWidth="0.8" />
          <rect x="13" y="29" width="3" height="9" rx="1.5" fill="#c7d8e8" />
          <rect x="22" y="27" width="4" height="11" rx="2" fill="#a9cce9" />
          <rect x="32" y="29" width="3" height="9" rx="1.5" fill="#c7d8e8" />
        </>
      );

    case "London":
      return (
        <>
          <rect x="8" y="38" width="32" height="4" rx="1.5" fill="#dce4ec" />
          <rect x="19" y="18" width="10" height="20" fill="#ebd0ab" stroke="#75614a" strokeWidth="1.3" />
          <rect x="18" y="13.5" width="12" height="6" rx="1" fill="#f5dfbe" stroke="#75614a" strokeWidth="1.2" />
          <polygon points="18.5,13.5 24,5 29.5,13.5" fill="#89a1b8" stroke="#53687c" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="24" cy="16.5" r="2.5" fill="#ffffff" stroke="#75614a" strokeWidth="0.9" />
          <line x1="24" y1="16.5" x2="24" y2="15" stroke="#4a5a6a" strokeWidth="0.9" />
          <line x1="24" y1="16.5" x2="25.3" y2="16.5" stroke="#4a5a6a" strokeWidth="0.9" />
          <rect x="21" y="23" width="2.2" height="12" fill="#caa87c" />
          <rect x="24.8" y="23" width="2.2" height="12" fill="#caa87c" />
        </>
      );

    case "New York":
      return (
        <>
          <rect x="13" y="33" width="22" height="8" rx="1.5" fill="#d3dce4" stroke="#627385" strokeWidth="1.2" />
          <path d="M18 33 L20 19 L28 19 L30 33 Z" fill="#9cd3c0" stroke="#4e7d6e" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="24" cy="16" r="3" fill="#9cd3c0" stroke="#4e7d6e" strokeWidth="1.1" />
          <path d="M20 14 L22 11 L24 13 L26 11 L28 14" fill="none" stroke="#4e7d6e" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="20" y1="21" x2="14" y2="13" stroke="#4e7d6e" strokeWidth="2" strokeLinecap="round" />
          <circle cx="14" cy="10.5" r="2.2" fill="#f7c86b" stroke="#b8833a" strokeWidth="0.9" />
          <rect x="27" y="21" width="3.5" height="4.5" rx="0.6" fill="#c7e8dc" stroke="#4e7d6e" strokeWidth="0.9" />
        </>
      );

    case "Seoul":
      return (
        <>
          <path d="M7 39 Q24 27 41 39 Z" fill="#b7dec0" stroke="#5c8467" strokeWidth="1.1" />
          <rect x="22" y="17" width="4" height="19" fill="#eef4fa" stroke="#5c768d" strokeWidth="1.2" />
          <rect x="16" y="13.5" width="16" height="4.5" rx="2" fill="#f3a8c0" stroke="#8c556a" strokeWidth="1.2" />
          <rect x="18.5" y="11" width="11" height="2.8" rx="1.2" fill="#a9cce9" stroke="#5c768d" strokeWidth="1" />
          <line x1="24" y1="4.5" x2="24" y2="11" stroke="#5c768d" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );

    case "Singapore":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#b4daf2" />
          <rect x="10" y="17" width="6" height="21" rx="1" fill="#cfe2f2" stroke="#5a7691" strokeWidth="1.1" />
          <rect x="21" y="17" width="6" height="21" rx="1" fill="#cfe2f2" stroke="#5a7691" strokeWidth="1.1" />
          <rect x="32" y="17" width="6" height="21" rx="1" fill="#cfe2f2" stroke="#5a7691" strokeWidth="1.1" />
          <path d="M6 15 Q24 19 42 13 L41 17.5 Q24 21 7 18 Z" fill="#f5c66a" stroke="#8c6d32" strokeWidth="1.2" strokeLinejoin="round" />
          <line x1="13" y1="22" x2="13" y2="35" stroke="#85a7c4" strokeWidth="1.1" />
          <line x1="24" y1="22" x2="24" y2="35" stroke="#85a7c4" strokeWidth="1.1" />
          <line x1="35" y1="22" x2="35" y2="35" stroke="#85a7c4" strokeWidth="1.1" />
        </>
      );

    case "Dubai":
      return (
        <>
          <rect x="6" y="38" width="36" height="4" rx="1.5" fill="#f0dec2" />
          <rect x="16" y="31" width="16" height="7" fill="#b8d9ef" stroke="#54748f" strokeWidth="1.1" />
          <rect x="18.5" y="23" width="11" height="8" fill="#c7e2f4" stroke="#54748f" strokeWidth="1.1" />
          <rect x="20.5" y="15" width="7" height="8" fill="#d6eaf8" stroke="#54748f" strokeWidth="1.1" />
          <polygon points="22,15 24,4 26,15" fill="#e5f2fb" stroke="#54748f" strokeWidth="1.1" strokeLinejoin="round" />
          <line x1="24" y1="2" x2="24" y2="5" stroke="#54748f" strokeWidth="1.2" strokeLinecap="round" />
        </>
      );

    case "Sydney":
      return (
        <>
          <rect x="4" y="36" width="40" height="6" rx="2" fill="#9bcbed" />
          <rect x="7" y="33" width="34" height="3.5" rx="1" fill="#e3d6c5" stroke="#7d7265" strokeWidth="1" />
          <path d="M9 33 Q12 18 22 15 Q20 26 21 33 Z" fill="#ffffff" stroke="#627c94" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M19 33 Q23 15 33 13 Q30 25 31 33 Z" fill="#f7fafd" stroke="#627c94" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M29 33 Q33 21 39 20 Q37 28 38 33 Z" fill="#ffffff" stroke="#627c94" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      );

    case "Bali":
      return (
        <>
          <rect x="4" y="36" width="40" height="6" rx="2" fill="#a5d2ef" />
          <polygon points="10,36 16,14 19,14 19,36" fill="#dfbfa1" stroke="#7a604b" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points="38,36 32,14 29,14 29,36" fill="#dfbfa1" stroke="#7a604b" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points="19,36 24,25 29,36" fill="#9ccaa7" stroke="#557d5f" strokeWidth="1" />
          <polygon points="20,27 24,18 28,27" fill="#b4dbbd" stroke="#557d5f" strokeWidth="1" />
          <polygon points="21,19 24,11 27,19" fill="#cce9d2" stroke="#557d5f" strokeWidth="1" />
        </>
      );

    case "Zurich":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#cde3ef" />
          <rect x="13" y="21" width="7" height="17" fill="#f2e6d8" stroke="#6b7785" strokeWidth="1.2" />
          <rect x="28" y="21" width="7" height="17" fill="#f2e6d8" stroke="#6b7785" strokeWidth="1.2" />
          <path d="M12.5 21 Q16.5 11 20.5 21 Z" fill="#ef9cb6" stroke="#6b7785" strokeWidth="1.2" />
          <path d="M27.5 21 Q31.5 11 35.5 21 Z" fill="#ef9cb6" stroke="#6b7785" strokeWidth="1.2" />
          <rect x="20" y="26" width="8" height="12" fill="#e6d5c1" stroke="#6b7785" strokeWidth="1.1" />
          <circle cx="16.5" cy="25" r="1.5" fill="#ffffff" stroke="#6b7785" strokeWidth="0.8" />
          <circle cx="31.5" cy="25" r="1.5" fill="#ffffff" stroke="#6b7785" strokeWidth="0.8" />
        </>
      );

    case "Petra":
      return (
        <>
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#f2d6be" />
          <rect x="9" y="12" width="30" height="26" rx="1.5" fill="#f0b6a3" stroke="#8e5848" strokeWidth="1.3" />
          <polygon points="15,24 24,18 33,24" fill="#f7cab9" stroke="#8e5848" strokeWidth="1.1" strokeLinejoin="round" />
          <rect x="13" y="24" width="2.5" height="14" fill="#fbe2d7" stroke="#8e5848" strokeWidth="0.9" />
          <rect x="19" y="24" width="2.5" height="14" fill="#fbe2d7" stroke="#8e5848" strokeWidth="0.9" />
          <rect x="26.5" y="24" width="2.5" height="14" fill="#fbe2d7" stroke="#8e5848" strokeWidth="0.9" />
          <rect x="32.5" y="24" width="2.5" height="14" fill="#fbe2d7" stroke="#8e5848" strokeWidth="0.9" />
          <rect x="21.8" y="30" width="4.4" height="8" fill="#704237" />
          <rect x="21" y="13.5" width="6" height="4.5" fill="#f7cab9" stroke="#8e5848" strokeWidth="0.9" />
        </>
      );

    case "Cairo":
      return (
        <>
          <circle cx="36" cy="13" r="4.5" fill="#fde39c" />
          <rect x="4" y="37" width="40" height="5" rx="2" fill="#f3dcb2" />
          <polygon points="6,37 18,15 30,37" fill="#f2ca85" stroke="#997338" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="18,15 30,37 22,37" fill="#dfb36c" />
          <polygon points="22,37 32,20 42,37" fill="#f6d598" stroke="#997338" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="32,20 42,37 35,37" fill="#e4bc78" />
        </>
      );

    case "Monaco":
      return (
        <>
          <rect x="4" y="36" width="40" height="6" rx="2" fill="#9bcbed" />
          <rect x="9" y="22" width="30" height="14" rx="1.5" fill="#fbf2e6" stroke="#7c6375" strokeWidth="1.2" />
          <path d="M16 22 Q24 13 32 22 Z" fill="#ef9cb6" stroke="#7c6375" strokeWidth="1.2" />
          <rect x="11" y="16" width="5" height="6" fill="#f5e6d8" stroke="#7c6375" strokeWidth="1" />
          <path d="M10.5 16 Q13.5 11 16.5 16 Z" fill="#a9cce9" stroke="#7c6375" strokeWidth="1" />
          <rect x="32" y="16" width="5" height="6" fill="#f5e6d8" stroke="#7c6375" strokeWidth="1" />
          <path d="M31.5 16 Q34.5 11 37.5 16 Z" fill="#a9cce9" stroke="#7c6375" strokeWidth="1" />
          <rect x="21.5" y="28" width="5" height="8" rx="2.5" fill="#f5c66a" stroke="#7c6375" strokeWidth="1" />
        </>
      );

    case "Pelabuhan Indah":
      return (
        <>
          <rect x="4" y="36" width="40" height="6" rx="2" fill="#9bcbed" />
          <rect x="13" y="13" width="3.2" height="23" fill="#ef9199" stroke="#9e4d55" strokeWidth="1.1" />
          <rect x="31.8" y="13" width="3.2" height="23" fill="#ef9199" stroke="#9e4d55" strokeWidth="1.1" />
          <path d="M5 24 Q10 24 13 14 Q24 28 35 14 Q38 24 43 24" fill="none" stroke="#9e4d55" strokeWidth="1.3" />
          <rect x="4" y="28" width="40" height="3" fill="#d9e4ee" stroke="#5c768d" strokeWidth="1" />
        </>
      );

    case "Puncak Awan":
      return (
        <>
          <path d="M9 37 Q6 37 6 34 Q6 31 9 31 Q11 27 16 28 Q20 25 25 28 Q30 26 34 29 Q39 29 40 33 Q42 37 37 37 Z" fill="#ffffff" stroke="#9db8d1" strokeWidth="1.2" />
          <rect x="16" y="16" width="16" height="16" rx="2" fill="#d2e7f8" stroke="#567694" strokeWidth="1.2" />
          <polygon points="20,16 24,6 28,16" fill="#f5c66a" stroke="#917033" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="19" y="19" width="3" height="3" fill="#ffffff" />
          <rect x="26" y="19" width="3" height="3" fill="#ffffff" />
          <rect x="19" y="24" width="3" height="3" fill="#ffffff" />
          <rect x="26" y="24" width="3" height="3" fill="#ffffff" />
        </>
      );

    case "Stasiun Utara":
      return (
        <>
          <rect x="4" y="37" width="40" height="4" rx="1.5" fill="#cbd8e6" />
          <path d="M9 21 L24 12 L39 21 Z" fill="#8ea8c3" stroke="#53687e" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="11" y="21" width="26" height="16" rx="1.5" fill="#f3f7fb" stroke="#53687e" strokeWidth="1.2" />
          <rect x="16" y="24" width="16" height="10" rx="2.5" fill="#a9cce9" stroke="#53687e" strokeWidth="1.1" />
          <rect x="19" y="26.5" width="4" height="3.5" rx="0.8" fill="#ffffff" />
          <rect x="25" y="26.5" width="4" height="3.5" rx="0.8" fill="#ffffff" />
          <circle cx="19.5" cy="32" r="1.1" fill="#fde39c" />
          <circle cx="28.5" cy="32" r="1.1" fill="#fde39c" />
        </>
      );

    case "Stasiun Timur":
      return (
        <>
          <rect x="4" y="37" width="40" height="4" rx="1.5" fill="#cbd8e6" />
          <path d="M7 33 L15 20 Q18 17 24 17 L40 17 L40 33 Z" fill="#e8f2fc" stroke="#4f6d8c" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M12 25 L40 25 L40 28 L10 28 Z" fill="#8ec2e6" />
          <rect x="17" y="20" width="5" height="3.5" rx="1" fill="#ffffff" stroke="#4f6d8c" strokeWidth="0.9" />
          <rect x="25" y="20" width="5" height="3.5" rx="1" fill="#ffffff" stroke="#4f6d8c" strokeWidth="0.9" />
          <rect x="33" y="20" width="4.5" height="3.5" rx="1" fill="#ffffff" stroke="#4f6d8c" strokeWidth="0.9" />
          <circle cx="15" cy="35" r="2" fill="#5b7085" />
          <circle cx="26" cy="35" r="2" fill="#5b7085" />
          <circle cx="35" cy="35" r="2" fill="#5b7085" />
        </>
      );

    case "Bandara Selatan":
      return (
        <>
          <rect x="5" y="37" width="38" height="4" rx="1.5" fill="#d5e2ee" />
          <rect x="10" y="26" width="16" height="11" rx="1.5" fill="#eef5fc" stroke="#536d87" strokeWidth="1.2" />
          <rect x="30" y="17" width="5" height="20" fill="#dce9f5" stroke="#536d87" strokeWidth="1.1" />
          <polygon points="27,17 38,17 36,12 29,12" fill="#a9cce9" stroke="#53687e" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M8 16 L24 11 L21 15 L27 18 L24 20 L18 18 L13 21 L12 18 Z" fill="#f5a8c0" stroke="#9e4d68" strokeWidth="1" strokeLinejoin="round" />
          <rect x="13" y="29" width="4" height="4" fill="#a9cce9" />
          <rect x="19" y="29" width="4" height="4" fill="#a9cce9" />
        </>
      );

    case "Pelabuhan Barat":
      return (
        <>
          <path d="M4 36 Q14 33 24 36 Q34 39 44 36 L44 42 L4 42 Z" fill="#9bcbed" />
          <path d="M9 28 L37 28 L33 36 L13 36 Z" fill="#ffffff" stroke="#526f8a" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="14" y="22" width="17" height="6" rx="1" fill="#dcebf8" stroke="#526f8a" strokeWidth="1.1" />
          <rect x="18" y="16" width="4" height="6" fill="#ef9199" stroke="#8c444d" strokeWidth="1" />
          <rect x="24" y="18" width="4" height="4" fill="#f5c66a" stroke="#8a6c2d" strokeWidth="1" />
          <circle cx="18" cy="25" r="1.2" fill="#526f8a" />
          <circle cx="23" cy="25" r="1.2" fill="#526f8a" />
          <circle cx="28" cy="25" r="1.2" fill="#526f8a" />
        </>
      );

    case "Listrik Kota":
      return (
        <>
          <rect x="7" y="38" width="34" height="4" rx="1.5" fill="#d3ebd6" />
          <circle cx="24" cy="23" r="13" fill="#fef2cb" stroke="#d1a243" strokeWidth="1.3" />
          <polygon points="26,11 17,24 23.5,24 21.5,35 31,21.5 24.5,21.5" fill="#f5c66a" stroke="#9e711f" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      );

    case "Air Bersih":
      return (
        <>
          <rect x="7" y="38" width="34" height="4" rx="1.5" fill="#cce6f4" />
          <path d="M24 8 Q34 21 34 28 A10 10 0 1 1 14 28 Q14 21 24 8 Z" fill="#9bcbed" stroke="#477aa3" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M19 29 Q20 33 24 34" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="20" cy="24" r="1.6" fill="#ffffff" opacity="0.85" />
        </>
      );

    default: {
      let hash = 0;
      for (let i = 0; i < cityName.length; i++) {
        hash = (hash * 31 + cityName.charCodeAt(i)) >>> 0;
      }
      const fills = ["#dcebf8", "#f7d6e0", "#fdeacb", "#d6efdc", "#e5ddf3"];
      const fill = fills[hash % fills.length];
      return (
        <>
          <rect x="7" y="38" width="34" height="4" rx="1.5" fill="#d5e2ee" />
          <rect x="13" y="15" width="22" height="23" rx="2" fill={fill} stroke="#5c768d" strokeWidth="1.3" />
          <polygon points="12,15 24,7 36,15" fill="#a9cce9" stroke="#5c768d" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="17" y="19" width="4" height="4" fill="#ffffff" stroke="#5c768d" strokeWidth="0.8" />
          <rect x="27" y="19" width="4" height="4" fill="#ffffff" stroke="#5c768d" strokeWidth="0.8" />
          <rect x="21" y="29" width="6" height="9" rx="1" fill="#8fb3d4" />
        </>
      );
    }
  }
}

export const LandmarkIcon: React.FC<{ cityName: string; mode?: "tile" | "deed" }> = ({
  cityName,
  mode = "tile",
}) => {
  const isDeed = mode === "deed";
  return (
    <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      {isDeed && (
        <>
          <circle cx="24" cy="24" r="22" fill="#ffffff" opacity="0.65" />
          <circle cx="11" cy="11" r="2" fill="#ffffff" opacity="0.9" />
          <circle cx="37" cy="9" r="1.4" fill="#ffffff" opacity="0.85" />
        </>
      )}
      <CityLandmarkArtwork cityName={cityName} />
    </svg>
  );
};
