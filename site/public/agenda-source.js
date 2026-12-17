import {slides} from './risk-agenda-data.js';

// Keep the PPT wording, punctuation and paragraph breaks separate from commentary.
export const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export const sourceRows=n=>slides[n].shapes.map(lines=>lines.map(escape));
