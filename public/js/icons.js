/**
 * Application Icons (SVG) - Thin Stroke "Apple TV" Style
 * Replaces emojis for consistent cross-platform appearance
 */

const iconBase = 'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="icon"';

const Icons = {
    home: `<svg ${iconBase}><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13V10.5"/><path d="M10 20v-5.5h4V20"/></svg>`,
    logo: `<svg ${iconBase}><rect width="20" height="15" x="2" y="7" rx="3" ry="3"/><path d="M8 4.5 12 7l4-2.5"/></svg>`,
    live: `<svg ${iconBase}><rect width="18" height="14" x="3" y="6.5" rx="3" ry="3"/><path d="m10 11 5 2.95L10 17v-6Z" fill="currentColor" stroke="none"/><path d="M7 3.5h10"/><path d="M9 6.5l-2.5-3"/><path d="m15 6.5 2.5-3"/></svg>`,
    guide: `<svg ${iconBase}><rect width="18" height="18" x="3" y="3" rx="4" ry="4"/><path d="M8 3v18"/><path d="M3 8h18"/><path d="M8 13h13"/></svg>`,
    movies: `<svg ${iconBase}><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="7.4" r="1"/><circle cx="16.1" cy="9.3" r="1"/><circle cx="16.1" cy="14.7" r="1"/><circle cx="12" cy="16.6" r="1"/><circle cx="7.9" cy="14.7" r="1"/><circle cx="7.9" cy="9.3" r="1"/></svg>`,
    series: `<svg ${iconBase}><rect width="16" height="14" x="4" y="5" rx="3" ry="3"/><path d="M8 9h8"/><path d="M8 12h8"/><path d="M8 15h5"/><path d="M4 9h2"/><path d="M4 12h2"/><path d="M4 15h2"/></svg>`,
    settings: `<svg ${iconBase}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`, // settings
    logout: `<svg ${iconBase}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>`,
    search: `<svg ${iconBase}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`, // search
    favorite: `<svg ${iconBase} fill="currentColor"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`, // heart (filled)
    favoriteOutline: `<svg ${iconBase}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`, // heart outline
    play: `<svg ${iconBase} fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`, // play
    hide: `<svg ${iconBase}><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`, // eye-off
    save: `<svg ${iconBase}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`, // save
    star: `<svg ${iconBase} fill="#ffd60a" stroke="#ffd60a"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`, // star
    chevronDown: `<svg ${iconBase}><path d="m6 9 6 6 6-6"/></svg>`, // chevron-down
    chevronRight: `<svg ${iconBase}><path d="m9 18 6-6-6-6"/></svg>`, // chevron-right
    expandAll: `<svg ${iconBase}><path d="m8 9 4-4 4 4"/><path d="m16 15-4 4-4-4"/></svg>`, // chevrons-up-down
    collapseAll: `<svg ${iconBase}><path d="m8 15 4-4 4 4"/><path d="m16 9-4 4-4-4"/></svg>`, // chevrons-down-up
    refresh: `<svg ${iconBase}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`, // refresh-cw
    link: `<svg ${iconBase}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`, // link
    check: `<svg ${iconBase}><path d="M20 6 9 17l-5-5"/></svg>`, // check
    circle: `<svg ${iconBase}><circle cx="12" cy="12" r="10"/></svg>`, // circle
    close: `<svg ${iconBase}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`, // x
    fingerprint: `<svg ${iconBase}><path d="M2 12C2 6.5 6.5 2 12 2a10 10 0 0 1 8 4"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M11.5 3A8.5 8.5 0 0 0 4 12c0 2 .5 4 1.5 5.5"/><path d="M15 2v1"/><path d="M15 6v1"/><path d="M15 10v1"/><path d="M15 14v1"/><path d="M15 18v1"/><path d="M15 22v1"/><path d="M19 12c0 3-.5 6-1.5 8.5"/><path d="M22 12A10 10 0 0 0 12 2"/></svg>`, // fingerprint
};

window.Icons = Icons;
