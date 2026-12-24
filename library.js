/* Wordly web — the Library (Collections C, the user's pick, 13 Dec 2026; mock-up
   .lexicon-build/designs/dec13/colls_c.html). "Saved" in the bottom bar became
   "Library": the hour's painted sky on top with the side menu button in its corner,
   then your own words and lists as painted cards (a jar of gold stars for Saved words;
   your lists take turns with a paper boat and a little tent), your recent searches as
   little postcards, and every word collection as its own bright painted scene. At
   night the cards glow in jewel colours instead of going dark.
   The scenes are also the collection pages' painted tops (lists.js). */
"use strict";

const Library = (() => {
  const mix = (a, b, t) => Sky.mixc(a, b, t), rgba = (c, a) => Sky.rgba(c, a);

  // ---- the collections' own painted scenes (approved mock-up code, dec13/arts.js) ------------
  // Each scene is drawn in a 200 x 150 box, ground near y 120, its one bright thing inside
  // x 50..150, so any card shape (wide postcard, page top, little circle) keeps it. Day and night.
  let auid = 0;
  const AC = {   // sky stops, night aurora and day hills per scene
    gre: { d: ["#5FB4F0", "#A9DAF7", "#FFF1D8"], n: ["#0B2550", "#1D4C86", "#3F86B8"], aur: ["#5EF2C8", "#7FB8FF"], hd: ["#A9D7A0", "#7CC48A", "#5DAE74"] },
    ielts: { d: ["#86CBF0", "#CFEAF7", "#FFE2C6"], n: ["#24104F", "#5B2A8E", "#C2629E"], aur: ["#FF9DD0", "#B5A6FF"], hd: ["#BCDDA2", "#94CB86", "#76B874"] },
    core: { d: ["#9FD9BC", "#DDF2DE", "#FFF3D6"], n: ["#082F33", "#0F5F57", "#2E9E86"], aur: ["#9CFFB8", "#5EE6D0"], hd: ["#B5DB9A", "#8BC67E", "#68AE6E"] },
    surprise: { d: ["#FFB295", "#FFD9BD", "#FFF2E2"], n: ["#3E1038", "#86295F", "#E06A86"], aur: ["#FFC2A0", "#FF8FB1"], hd: ["#C9DE9C", "#A4CF88", "#86BE79"] },
    families: { d: ["#B9A8F2", "#E2D9FB", "#FFEEDC"], n: ["#1C1252", "#43299A", "#8B68E0"], aur: ["#C9B6FF", "#7BE0C3"], hd: ["#BFD99A", "#98C784", "#7BB575"] },
    topics: { d: ["#72C3E3", "#C2E8F1", "#FFF4D8"], n: ["#052A44", "#0D567A", "#36A0BE"], aur: ["#7BE0FF", "#B5FFDA"], hd: ["#B1DA9C", "#86C584", "#62AE72"] },
    persuasion: { d: ["#FFBE6E", "#FFE0AE", "#FFF6E4"], n: ["#2E1410", "#7E3418", "#E0783A"], aur: ["#FFD36E", "#FF9A6A"], hd: ["#7FC6E8", "#5AB0DA", "#3F97C6"] },
    curiosities: { d: ["#9FC4FF", "#D3E4FF", "#FCEEFF"], n: ["#0F0B36", "#2A2680", "#6656D0"], aur: ["#9CC8FF", "#E3B6FF"], hd: ["#B7D79E", "#90C489", "#72B07A"] },
    idioms: { d: ["#8ED3CA", "#D0EFE9", "#FFF0DA"], n: ["#082A3A", "#125A6A", "#38A39A"], aur: ["#9CFFE6", "#7FB8FF"], hd: ["#B9DA9E", "#93C88A", "#73B47C"] },
    lost: { d: ["#F2AFCB", "#F9D8E6", "#FFF0E4"], n: ["#1B0D36", "#45206C", "#A04C9A"], aur: ["#FFB6E0", "#B5A6FF"], hd: ["#C7D9A0", "#A3C98C", "#84B57E"] },
    saved: { d: ["#FFC48A", "#FFE4C2", "#FFF6E8"], n: ["#2A1240", "#6A2C6E", "#D9785A"], aur: ["#FFD36E", "#FF9DB0"], hd: ["#BEDB9C", "#98C886", "#7AB676"] },
    boat: { d: ["#7CCFF2", "#C8ECF8", "#FFF3DC"], n: ["#071E44", "#123F7A", "#3A86C8"], aur: ["#7FE0FF", "#B5A6FF"], hd: ["#B3DA9C", "#8CC884", "#6AB274"] },
    tent: { d: ["#A5B9F6", "#D9E3FB", "#FFEAD6"], n: ["#141038", "#3A2470", "#B0508A"], aur: ["#FF9DD0", "#7BE0C3"], hd: ["#C2DB9C", "#9CC988", "#7EB778"] },
    notes: { d: ["#F7A9B8", "#FBD6DC", "#FFF1E2"], n: ["#200E34", "#5A2160", "#C25A86"], aur: ["#FFB6D0", "#FFD36E"], hd: ["#C4DA9E", "#9FC98A", "#80B67C"] },
  };
  const ACOL = ["#FF6B8B", "#FFC24B", "#4FC3BB", "#9A8BF5", "#FF8A5C"];
  const chill = (id, night) => night ? [mix(AC[id].n[1], "#0a0820", 0.38), mix(AC[id].n[0], AC[id].n[1], 0.35), mix(AC[id].n[0], "#05040f", 0.25)] : AC[id].hd;
  function aseed(n) { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  // (x0..x1: a scene drawn wider than its 200 for a card that had to widen keeps its sky and hills to the edges)
  const hillP = (y, amp, ph, k, c, x0 = 0, x1 = 200) => { let d = `M${x0} 150 L${x0} ${y}`; for (let x = x0; x <= x1; x += 5) d += ` L${x} ${(y - Math.sin(x / k + ph) * amp).toFixed(1)}`; return `<path d="${d} L${x1} 150Z" fill="${c}"/>`; };
  const cloudA = (x, y, s, f, o = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="${f}" opacity="${o}"><ellipse rx="22" ry="7"/><circle cx="-8" cy="-5" r="8"/><circle cx="4" cy="-8" r="11"/><circle cx="14" cy="-3" r="6.5"/></g>`;
  const pineA = (x, y, h, c) => `<path d="M${x} ${y - h}l${h * 0.22} ${h * 0.42}h-${h * 0.1}l${h * 0.22} ${h * 0.36}h-${h * 0.12}l${h * 0.2} ${h * 0.3}h-${h * 0.84}l${h * 0.2}-${h * 0.3}h-${h * 0.12}l${h * 0.22}-${h * 0.36}h-${h * 0.1}Z" fill="${c}"/><rect x="${x - 1}" y="${y - 2}" width="2" height="4" fill="${c}"/>`;

  function heroes(id, night, G, rich = false) {
    const gl = (x, y, r, c = "#FFD36E", o = 0.9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${G}g)" opacity="${o}" style="mix-blend-mode:screen"/>`;
    switch (id) {
      case "gre": {   // a striped hot air balloon, its burner lit at night
        const cid = G + "bc";
        return (night ? gl(104, 52, 46) : "") + `<g transform="translate(104,52)"><clipPath id="${cid}"><path d="M0 -32C21 -32 28 -14 23 0C19 12 8 20 6 26H-6C-8 20 -19 12 -23 0C-28 -14 -21 -32 0 -32Z"/></clipPath>
          <g clip-path="url(#${cid})"><rect x="-30" y="-34" width="60" height="62" fill="#FF6B8B"/><path d="M-16 -34C-26 0 -14 18 -5 28H5C14 18 26 0 16 -34Z" fill="#FFC24B"/><path d="M-6 -34C-10 0 -6 18 -2 28H2C6 18 10 0 6 -34Z" fill="#4FC3BB"/>
          <rect x="-30" y="-6" width="60" height="5" fill="#fff" opacity=".55"/>${night ? '<ellipse cx="0" cy="8" rx="16" ry="16" fill="#FFE9A8" opacity=".45"/>' : '<ellipse cx="-9" cy="-14" rx="6" ry="10" fill="#fff" opacity=".35"/>'}</g>
          <path d="M-5 26L-4 33M5 26L4 33" stroke="#6b3f2d" stroke-width="1"/>${night ? '<path d="M0 22c-3 3-2 6 0 8 2-2 3-5 0-8z" fill="#FFB347"/>' : ""}<rect x="-5.5" y="33" width="11" height="8" rx="1.5" fill="#8a5a3c"/><rect x="-5.5" y="33" width="11" height="2.5" fill="#6b3f2d"/></g>
          <g transform="translate(${rich ? "52,50" : "150,30"}) scale(${rich ? 0.36 : 0.42})" opacity="${night ? 0.8 : 0.9}"><path d="M0 -32C21 -32 28 -14 23 0C19 12 8 20 6 26H-6C-8 20 -19 12 -23 0C-28 -14 -21 -32 0 -32Z" fill="#9A8BF5"/><rect x="-5" y="33" width="10" height="7" fill="#8a5a3c"/></g>`;
      }
      case "ielts":   // a paper plane looping round the world
        return `<path d="M34 96 C52 70 40 50 66 52 S96 82 120 62" fill="none" stroke="${night ? "#FFE9A8" : "#fff"}" stroke-width="2" stroke-dasharray="${night ? "0.5 6" : "3 5"}" stroke-linecap="round" opacity="${night ? 1 : 0.95}"/>
          ${night ? gl(132, 56, 34) : ""}<g transform="translate(120,62) rotate(-20)"><path d="M0 0 L36 -12 L12 4Z" fill="#fff"/><path d="M12 4 L36 -12 L18 12Z" fill="${night ? "#D6CCFF" : "#DCE6F2"}"/><path d="M12 4 L36 -12 L14 9Z" fill="${night ? "#B5A6FF" : "#B9C8DC"}"/></g>
          <g transform="translate(66,104)"><circle r="16" fill="${night ? "#4FC3BB" : "#5BB8F0"}"/><path d="M-12 -6c5 1 6-4 11-3s3 6 8 5c3 0 5 2 6 4M-14 4c4-1 8 2 12 1M2 10c3-2 7-1 9-4" stroke="${night ? "#8FF0C8" : "#8BD68B"}" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle r="16" fill="none" stroke="#fff" stroke-opacity=".35"/></g>`;
      case "core":   // an open book on the hill, its pages flying off like birds
        return (night ? `<path d="M100 116 L66 20 L134 20Z" fill="url(#${G}cone)" opacity=".9"/>` + gl(100, 108, 30) : "") +
          `<g transform="translate(100,116)"><path d="M-30 -6 C-20 -12 -8 -12 0 -6 C8 -12 20 -12 30 -6 L30 6 C20 0 8 0 0 6 C-8 0 -20 0 -30 6Z" fill="#C2335A"/>
          <path d="M-28 -8 C-18 -14 -7 -13 0 -7 L0 4 C-7 -2 -18 -2 -28 3Z" fill="#FFF9EE"/><path d="M28 -8 C18 -14 7 -13 0 -7 L0 4 C7 -2 18 -2 28 3Z" fill="#FFF3DE"/>
          <path d="M-22 -7c5-2 10-2 16 1M-22 -3c5-2 10-2 16 1M22 -7c-5-2-10-2-16 1M22 -3c-5-2-10-2-16 1" stroke="#c9b9a6" stroke-width=".8" fill="none"/></g>` +
          [[78, 70, -18, 0.9], [112, 54, 14, 1], [134, 78, -8, 0.8], [92, 34, 22, 0.7]].map(([x, y, r, s]) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})"><path d="M-9 0C-5 -4 0 -4 0 0C0 -4 5 -4 9 0L9 6C5 3 0 3 0 6C0 3 -5 3 -9 6Z" fill="${night ? "#FFF6D8" : "#fff"}" stroke="${night ? "#FFD36E" : "#d9cbb8"}" stroke-width=".6"/></g>`).join("");
      case "surprise": {   // a kite with a bow tail (fairy lights at night)
        const tail = "M118 80 C108 92 90 90 84 104 S74 118 64 122";
        return (night ? gl(118, 50, 40) : "") + `<path d="${tail}" fill="none" stroke="${night ? "#FFE9C8" : "#7a5a8a"}" stroke-width="1.1"/>
          ${[[106, 88], [90, 96], [80, 110]].map(([x, y], i) => `<g transform="translate(${x},${y}) rotate(${i * 25})"><path d="M0 0 L-6 -4 L-6 4Z M0 0 L6 -4 L6 4Z" fill="${ACOL[(i + 1) % 5]}"/></g>`).join("")}
          <g><path d="M118 22 L140 50 L118 80Z" fill="#FFC24B"/><path d="M118 22 L96 50 L118 80Z" fill="#FF6B8B"/><path d="M96 50 L140 50 L118 80Z" fill="#9A8BF5" opacity=".9"/><path d="M118 22 L140 50 L96 50Z" fill="#4FC3BB" opacity=".55"/>
          <path d="M118 22V80M96 50H140" stroke="#fff" stroke-width="1" opacity=".7"/></g>
          ${night ? [[118, 80], [112, 86], [100, 90], [90, 93], [84, 103], [78, 112], [70, 119]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#FFF3B0"/><circle cx="${x}" cy="${y}" r="4" fill="#FFE27A" opacity=".35"/>`).join("") : ""}`;
      }
      case "families": {   // a family tree full of round, colored fruit
        const fr = [[82, 64], [100, 50], [118, 62], [92, 78], [112, 82], [126, 76], [76, 80], [104, 66]];
        return `<rect x="96" y="84" width="8" height="36" rx="3" fill="${night ? "#5a3a4a" : "#8a5a3c"}"/><path d="M100 96 L86 84M100 92 L116 82" stroke="${night ? "#5a3a4a" : "#8a5a3c"}" stroke-width="4" stroke-linecap="round"/>
          <g fill="${night ? "#2E7A66" : "#5DAE74"}"><circle cx="100" cy="64" r="26"/><circle cx="78" cy="74" r="17"/><circle cx="122" cy="72" r="18"/><circle cx="90" cy="50" r="15"/><circle cx="112" cy="48" r="15"/></g>
          <g fill="${night ? "#3D9278" : "#79C489"}" opacity=".8"><circle cx="94" cy="54" r="9"/><circle cx="116" cy="58" r="8"/></g>
          ${fr.map(([x, y], i) => (night ? `<circle cx="${x}" cy="${y}" r="9" fill="${ACOL[i % 5]}" opacity=".35"/>` : "") + `<circle cx="${x}" cy="${y}" r="4.6" fill="${ACOL[i % 5]}"/><circle cx="${x - 1.4}" cy="${y - 1.5}" r="1.4" fill="#fff" opacity=".6"/>`).join("")}`;
      }
      case "topics": {   // a signpost pointing every way, a lamp on top at night
        const board = (y, dir, c, w) => `<path d="${dir > 0 ? `M100 ${y} h${w} l8 7 l-8 7 h-${w}Z` : `M100 ${y} h-${w} l-8 7 l8 7 h${w}Z`}" fill="${c}"/><path d="M${dir > 0 ? 106 : 94 - w + 12} ${y + 7}h${w - 16}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7" stroke-dasharray="5 3"/>`;
        return (night ? gl(100, 40, 34) : "") + `<rect x="97.5" y="44" width="5" height="78" rx="2" fill="${night ? "#6a4a5a" : "#8a5a3c"}"/>` + board(54, 1, "#FF7A59", 34) + board(72, -1, "#4FC3BB", 36) + board(90, 1, "#FFC24B", 30) +
          (night ? '<rect x="94" y="34" width="12" height="11" rx="3" fill="#FFE9A8"/><path d="M92 34h16l-3-5h-10z" fill="#3a2a4a"/>' : '<circle cx="100" cy="42" r="3.4" fill="#8a5a3c"/>');
      }
      case "persuasion":   // a striped lighthouse on the rocks, its beam sweeping at night
        return (night ? `<path d="M100 52 L0 22 L0 74Z" fill="url(#${G}beamL)"/><path d="M100 52 L200 30 L200 70Z" fill="url(#${G}beamR)"/>` + gl(100, 52, 26) : "") +
          `<path d="M78 124 C84 112 92 112 96 118 C102 108 112 110 118 120 L124 124Z" fill="${night ? "#3a2a3a" : "#8c7c7a"}"/>
          <path d="M92 118 L95 60 H105 L108 118Z" fill="#fff"/><path d="M92.6 106 L93.2 94 H106.8 L107.4 106Z M93.9 82 L94.4 70 H105.6 L106.1 82Z" fill="#E0604A"/>
          <rect x="93" y="48" width="14" height="12" rx="2" fill="${night ? "#FFE9A8" : "#BFE3F5"}" stroke="#3a2a4a" stroke-width="1.4"/><path d="M90 48 L100 38 L110 48Z" fill="#E0604A"/><rect x="91" y="59" width="18" height="2.5" fill="#3a2a4a"/>`;
      case "curiosities":   // a brass telescope; a rainbow by day, a comet by night
        return (night ? `<path d="M186 16 L130 46" stroke="url(#${G}tail)" stroke-width="5" stroke-linecap="round"/><circle cx="130" cy="46" r="3.6" fill="#fff"/>` + gl(130, 46, 22, "#B5E6FF") :
          `<g fill="none" stroke-width="5" opacity=".75">${["#FF6B8B", "#FFC24B", "#7BE0A0", "#5BB8F0", "#9A8BF5"].map((c, i) => `<path d="M${40 + i * 5} 122 A${60 - i * 5} ${60 - i * 5} 0 0 1 ${160 - i * 5} 122" stroke="${c}"/>`).join("")}</g>`) +
          `<path d="M92 96 L80 122 M92 96 L104 122 M92 96 L92 122" stroke="${night ? "#8a7a9a" : "#6b4a3a"}" stroke-width="2.4" stroke-linecap="round"/>
          <g transform="translate(92,96) rotate(-32)"><rect x="-8" y="-5.5" width="46" height="11" rx="3" fill="#C98A3A"/><rect x="30" y="-7" width="12" height="14" rx="3" fill="#E0A84A"/><rect x="-14" y="-3.5" width="8" height="7" rx="2" fill="#8a5a2a"/><rect x="8" y="-5.5" width="3" height="11" fill="#8a5a2a"/><rect x="-8" y="-5.5" width="46" height="3" rx="1.5" fill="#fff" opacity=".3"/></g>`;
      case "idioms":   // an umbrella in a shower of rain
        return `${cloudA(100, 28, 1.25, night ? "#B9B4F0" : "#fff", night ? 0.85 : 1)}
          <g stroke="${night ? "#DDE6FF" : "#5BB8F0"}" stroke-width="1.6" stroke-linecap="round" opacity="${night ? 0.8 : 0.85}">${[[62, 46], [76, 56], [134, 44], [146, 60], [70, 74], [138, 80], [86, 40], [122, 38], [58, 92], [148, 96]].map(([x, y]) => `<path d="M${x} ${y} l-3 8"/>`).join("")}</g>
          ${night ? gl(100, 74, 34, "#FFB6E0", 0.6) : ""}<g transform="translate(100,76)"><path d="M-32 0 A32 30 0 0 1 32 0 Q24 -5 16 0 Q8 -5 0 0 Q-8 -5 -16 0 Q-24 -5 -32 0Z" fill="#FF6B8B"/>
          <path d="M-16 0 A16 30 0 0 1 0 -30 A16 30 0 0 1 16 0 Q8 -5 0 0 Q-8 -5 -16 0Z" fill="#FFC24B"/><path d="M-5 0 A5 30 0 0 1 0 -30 A5 30 0 0 1 5 0 Q2 -2 0 0 Q-2 -2 -5 0Z" fill="#4FC3BB"/>
          <path d="M0 -30 v-4" stroke="#3a2a4a" stroke-width="2"/><path d="M0 0 V34 a5 5 0 0 1 -10 0" fill="none" stroke="#3a2a4a" stroke-width="2.6" stroke-linecap="round"/></g>
          <ellipse cx="100" cy="124" rx="34" ry="4" fill="${night ? "#8CCBFF" : "#9ED8F5"}" opacity=".55"/>`;
      case "lost": {   // an owl on a branch under a clock-face moon (asleep by day, wide awake at night)
        const face = `<g transform="translate(146,38)">${night ? gl(0, 0, 34, "#FFF0B8", 0.8) : ""}<circle r="19" fill="${night ? "#FFF3C8" : "#FFFFFF"}" opacity="${night ? 1 : 0.9}"/><circle r="19" fill="none" stroke="${night ? "#E8C878" : "#F2B8CF"}" stroke-width="1.5"/>
          ${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => `<rect x="-.7" y="-16" width="1.4" height="${a % 90 ? 2.5 : 4}" fill="${night ? "#B08A40" : "#C27A9A"}" transform="rotate(${a})"/>`).join("")}
          <path d="M0 0V-11M0 0L7 4" stroke="${night ? "#7a5a2a" : "#8a4a6a"}" stroke-width="1.8" stroke-linecap="round"/></g>`;
        const eyes = night ? '<circle cx="-6" cy="-6" r="6" fill="#FFD36E"/><circle cx="6" cy="-6" r="6" fill="#FFD36E"/><circle cx="-6" cy="-6" r="2.6" fill="#2a1a3a"/><circle cx="6" cy="-6" r="2.6" fill="#2a1a3a"/><circle cx="-5" cy="-7" r=".9" fill="#fff"/><circle cx="7" cy="-7" r=".9" fill="#fff"/>'
          : '<circle cx="-6" cy="-6" r="6" fill="#FFF4E0"/><circle cx="6" cy="-6" r="6" fill="#FFF4E0"/><path d="M-10 -6 q4 3 8 0M2 -6 q4 3 8 0" stroke="#5a3a4a" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
        return face + `<path d="M50 104 C80 98 120 100 156 92" stroke="${night ? "#5a3a5a" : "#7a5a3c"}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M134 96 c6 -6 12 -6 16 -10" stroke="${night ? "#5a3a5a" : "#7a5a3c"}" stroke-width="3" stroke-linecap="round" fill="none"/>
          <ellipse cx="146" cy="84" rx="5" ry="3" fill="${night ? "#3D9278" : "#79C489"}"/>
          <g transform="translate(100,84)"><path d="M-15 -14 L-12 -24 L-6 -16Z M15 -14 L12 -24 L6 -16Z" fill="${night ? "#6A4A8A" : "#9A6A5A"}"/><ellipse cx="0" cy="0" rx="16" ry="20" fill="${night ? "#6A4A8A" : "#9A6A5A"}"/>
          <ellipse cx="0" cy="6" rx="10" ry="12" fill="${night ? "#A88AC8" : "#E8C8A8"}"/>${eyes}<path d="M-2 -1 L0 3 L2 -1Z" fill="#FF9A4A"/><path d="M-6 18 l2 4 M0 19 l0 4 M6 18 l-2 4" stroke="#E0A040" stroke-width="1.6" stroke-linecap="round"/></g>`;
      }
      case "saved": {   // a glass jar of little gold stars, a ribbon round its neck (it glows at night)
        const sp = (x, y, k, f) => `<path transform="translate(${x},${y}) scale(${k})" d="M0 -1C.12 -.2 .2 -.12 1 0C.2 .12 .12 .2 0 1C-.12 .2 -.2 .12 -1 0C-.2 -.12 -.12 -.2 0 -1Z" fill="${f}"/>`;
        const st = night ? "#FFE27A" : "#FFB020";
        return (night ? gl(100, 80, 50) : "") + `<g transform="translate(100,0)"><ellipse cx="0" cy="109" rx="26" ry="4" fill="#000" opacity=".12"/>
          <rect x="-22" y="52" width="44" height="56" rx="13" fill="${night ? "rgba(255,236,180,.22)" : "rgba(255,255,255,.78)"}" stroke="${night ? "#FFE9A8" : "#D9A06A"}" stroke-width="2"/>
          ${night ? '<rect x="-20" y="54" width="40" height="52" rx="12" fill="#FFD36E" opacity=".28"/>' : ""}
          ${sp(-9, 72, 6, st)}${sp(7, 66, 5, st)}${sp(9, 88, 6.5, st)}${sp(-7, 94, 5, st)}${sp(1, 79, 4, night ? "#FFF6D0" : "#FF8A5C")}${sp(-12, 86, 3, night ? "#FFF6D0" : "#FFC24B")}
          <rect x="-16" y="56" width="5" height="40" rx="2.5" fill="#fff" opacity="${night ? 0.35 : 0.7}"/>
          <rect x="-15" y="41" width="30" height="12" rx="3.5" fill="#C8955E"/><rect x="-15" y="41" width="30" height="3.5" rx="1.5" fill="#E2B27A"/>
          <rect x="-18" y="51" width="36" height="5" rx="2.5" fill="#FF6B8B"/><path d="M15 53 q11 -9 13 2 q-7 4 -13 -2Z M15 53 q-2 -12 -11 -6 q4 6 11 6Z" fill="#FF6B8B"/><circle cx="15" cy="53" r="2.4" fill="#E04A6E"/>
          ${sp(-24, 34, 4.5, st)}${sp(25, 28, 3.5, st)}${sp(-6, 24, 3, night ? "#FFF6D0" : "#FFC24B")}</g>`;
      }
      case "boat":   // a folded paper boat on a little pond (a lantern on its sail at night)
        return `<ellipse cx="100" cy="114" rx="58" ry="10" fill="${night ? "#2D5A9A" : "#7FD0F0"}"/><ellipse cx="100" cy="114" rx="58" ry="10" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>
          <path d="M58 116 q8 -3 16 0 M126 112 q8 -3 16 0 M92 120 q8 -3 16 0" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7" stroke-linecap="round"/>
          ${night ? gl(100, 78, 40) : ""}<ellipse cx="100" cy="114" rx="26" ry="3" fill="#000" opacity=".12"/>
          <path d="M100 62 L83 100 H117Z" fill="${night ? "#FFD36E" : "#FFC24B"}"/><path d="M100 62 L100 100 H117Z" fill="${night ? "#F0B040" : "#E8A44A"}"/>
          <path d="M70 98 H130 L117 113 H83Z" fill="${night ? "#E8E2FF" : "#FFFFFF"}"/><path d="M70 98 L83 113 H92 L80 98Z" fill="${night ? "#C9C0EE" : "#E3E9F2"}"/><path d="M130 98 L117 113 H108 L120 98Z" fill="${night ? "#C9C0EE" : "#E3E9F2"}"/>
          ${night ? '<circle cx="100" cy="88" r="4" fill="#FFF6D0"/>' : ""}`;
      case "notes": {   // My notes: an open spiral notebook on the hill, a pencil writing in it, a heart and a star doodled
        // in the margin; at night a little desk lamp lights the page
        const ink = night ? "#7A5A9A" : "#C9B4C2", line = (x, y, w) => `<path d="M${x} ${y}h${w}" stroke="${ink}" stroke-width=".9" stroke-linecap="round"/>`;
        return (night ? gl(100, 98, 46) : "") + `<ellipse cx="100" cy="117" rx="44" ry="4" fill="#000" opacity=".12"/>
          <g transform="translate(100,112) rotate(-4)"><path d="M-40 -28 L0 -24 L0 4 L-42 0Z" fill="${night ? "#FFF3DE" : "#FFFFFF"}"/><path d="M40 -28 L0 -24 L0 4 L42 0Z" fill="${night ? "#FBE8CF" : "#FFF6EC"}"/>
          <path d="M-42 0 L0 4 L42 0 L42 3 L0 7 L-42 3Z" fill="#E0607E"/>
          ${line(-34, -19, 28)}${line(-35, -13, 30)}${line(-35, -7, 22)}${line(6, -17, 20)}${line(6, -11, 30)}${line(6, -5, 26)}
          <path d="M-31 -19.5c3 -3 6 2 9 -1s5 2 8 0" stroke="${night ? "#8E5AB8" : "#3B82D6"}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
          <rect x="-35" y="-15" width="16" height="4" rx="1.5" fill="#FFD36E" opacity=".75"/>
          ${[-21, -15, -9, -3].map((y) => `<circle cx="0" cy="${y}" r="1.6" fill="none" stroke="#9A8A9A" stroke-width="1.1"/>`).join("")}
          <path d="M28 -22 c-2 -3 -6 -1 -4 2 l4 4 l4 -4 c2 -3 -2 -5 -4 -2Z" fill="#E0607E"/></g>
          <g transform="translate(126,84) rotate(38)"><rect x="-3.2" y="-24" width="6.4" height="34" rx="1" fill="#FFC24B"/><rect x="-3.2" y="-24" width="6.4" height="5" fill="#FF8FA6"/>
          <rect x="-3.2" y="-19.5" width="6.4" height="2" fill="#C9C9D6"/><path d="M-3.2 10 L0 18 L3.2 10Z" fill="#F4D8B0"/><path d="M-1.2 15 L0 18 L1.2 15Z" fill="#3a2a3a"/><rect x="-.9" y="-24" width="1.8" height="34" fill="#fff" opacity=".35"/></g>
          <path transform="translate(66,62) scale(5)" d="M0 -1C.12 -.2 .2 -.12 1 0C.2 .12 .12 .2 0 1C-.12 .2 -.2 .12 -1 0C-.2 -.12 -.12 -.2 0 -1Z" fill="${night ? "#FFE27A" : "#FFB020"}"/>
          <path transform="translate(140,52) scale(3.5)" d="M0 -1C.12 -.2 .2 -.12 1 0C.2 .12 .12 .2 0 1C-.12 .2 -.2 .12 -1 0C-.2 -.12 -.12 -.2 0 -1Z" fill="${night ? "#FFF6D0" : "#FF8FA6"}"/>
          ${night ? `<g transform="translate(58,112)"><path d="M0 0 L0 -26 L12 -36" stroke="#3a2a4a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M6 -42 L20 -32 L14 -28 L4 -36Z" fill="#5A3A7A"/>
          <path d="M14 -30 L40 6 L-6 6Z" fill="url(#${G}cone)" opacity=".55"/><ellipse cx="0" cy="1" rx="7" ry="2" fill="#3a2a4a"/></g>` : ""}`;
      }
      case "tent":   // a little tent with a flag, a campfire beside it (the doorway glows at night)
        return (night ? gl(140, 98, 30) + gl(96, 92, 30, "#FFD36E", 0.7) : "") + `<ellipse cx="100" cy="110" rx="44" ry="4" fill="#000" opacity=".12"/>
          <path d="M64 108 L96 56 L128 108Z" fill="#FF8A5C"/><path d="M96 56 L128 108 H112Z" fill="#E0604A"/>
          <path d="M96 70 L85 108 H107Z" fill="${night ? "#FFD36E" : "#9A3A22"}"/>${night ? '<path d="M96 70 L85 108 H107Z" fill="#FFF0B8" opacity=".35"/>' : ""}
          <path d="M96 56 V44" stroke="#6b3f2d" stroke-width="1.6"/><path d="M96 44 L108 47.5 L96 51Z" fill="#FFC24B"/>
          <g transform="translate(140,108)"><path d="M-8 0 L8 -4 M-8 -4 L8 0" stroke="#7a4b2a" stroke-width="3" stroke-linecap="round"/>
          <path d="M0 -4 C-7 -10 -3 -16 0 -22 C2 -16 8 -12 0 -4Z" fill="#FF8A3D"/><path d="M0 -5 C-3 -9 -1 -12 0 -15 C1 -12 4 -9 0 -5Z" fill="#FFE27A"/></g>`;
    }
    return "";
  }

  /* The whole little scene as an <svg> filling its box. fit: how it fills (xMidYMax slice keeps the
     ground); rich: the big page-top version (sun to the right, a house, birds, a second balloon left). */
  function colArt(id, night, fit = "xMidYMid slice", rich = false, span = 200) {
    const x0 = Math.min(0, 100 - span / 2), x1 = Math.max(200, 100 + span / 2);
    if (!AC[id]) id = "topics";
    const G = "lba" + (++auid), A = AC[id], sky = night ? A.n : A.d, H = chill(id, night), r = aseed(id.length * 97 + (night ? 7 : 3));
    const water = id === "persuasion";
    let s = `<defs><linearGradient id="${G}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".62" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
      <radialGradient id="${G}g"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".95"/><stop offset=".45" stop-color="#FFC24B" stop-opacity=".35"/><stop offset="1" stop-color="#FFC24B" stop-opacity="0"/></radialGradient>
      <linearGradient id="${G}cone" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></linearGradient>
      <linearGradient id="${G}beamL" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".8"/><stop offset="1" stop-color="#FFF0B8" stop-opacity="0"/></linearGradient>
      <linearGradient id="${G}beamR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".7"/><stop offset="1" stop-color="#FFF0B8" stop-opacity="0"/></linearGradient>
      <linearGradient id="${G}tail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B5E6FF" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <filter id="${G}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs>
      <rect x="${x0}" width="${x1 - x0}" height="150" fill="url(#${G}s)"/>`;
    if (night) {
      s += `<g filter="url(#${G}b)" opacity=".8"><path d="M-10 52 C40 20 80 60 120 34 S180 20 214 40" stroke="${A.aur[0]}" stroke-width="14" fill="none"/><path d="M-10 70 C50 44 90 76 140 52 S190 46 214 58" stroke="${A.aur[1]}" stroke-width="10" fill="none" opacity=".7"/></g>`;
      for (let i = 0; i < 26; i++) s += `<circle cx="${(r() * 200).toFixed(1)}" cy="${(r() * 80).toFixed(1)}" r="${(r() * 0.9 + 0.35).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.4).toFixed(2)}"/>`;
      const mx = rich ? 168 : 38;
      if (id !== "lost") s += `<circle cx="${mx}" cy="28" r="9" fill="#FFF3D0"/><circle cx="${mx + 4}" cy="25" r="8" fill="${sky[0]}"/>`;
    } else {
      const sx = rich ? 166 : 40;
      if (id !== "lost") s += `<circle cx="${sx}" cy="30" r="22" fill="#FFF6D0" opacity=".55"/><circle cx="${sx}" cy="30" r="13" fill="#FFE27A"/>`;
      s += rich ? cloudA(28, 40, 0.7, "#fff", 0.9) + cloudA(150, 62, 0.5, "#fff", 0.8) + cloudA(186, 48, 0.4, "#fff", 0.7) : cloudA(160, 30, 0.8, "#fff", 0.9) + cloudA(66, 54, 0.55, "#fff", 0.8);
      if (rich) s += [[80, 30, 1], [90, 36, 0.8], [72, 38, 0.7]].map(([x, y, k]) => `<path d="M${x - 4 * k} ${y}q${2 * k} -${2 * k} ${4 * k} 0q${2 * k} -${2 * k} ${4 * k} 0" stroke="#3b4a6a" stroke-width="1" fill="none" stroke-linecap="round"/>`).join("");
    }
    s += hillP(104, 7, 0.6, 22, H[0], x0, x1);
    for (let i = 0; i < 6; i++) { const x = [12, 30, 164, 182, 148, 50][i]; s += pineA(x, 104 + r() * 4, 12 + r() * 9, night ? mix(H[0], A.n[0], 0.55) : "#4F8F66"); }
    if (water) s += `<rect x="${x0}" y="114" width="${x1 - x0}" height="36" fill="${night ? "#1D3A6A" : "#5AB0DA"}"/>${[118, 126, 134, 142].map((y, i) => `<path d="M${i * 13} ${y} q8 -3 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" stroke="#fff" stroke-opacity="${night ? 0.25 : 0.5}" fill="none" stroke-width="1.2"/>`).join("")}`;
    else s += hillP(116, 6, 2.2, 30, H[1], x0, x1) + hillP(128, 5, 4, 26, H[2], x0, x1);
    if (rich && !water && id !== "notes") s += `<g transform="translate(140,112) scale(.55)"><rect x="-14" y="-18" width="28" height="18" fill="${night ? "#5a4a7a" : "#F4E2C8"}"/><path d="M-18 -16L0 -32L18 -16Z" fill="${night ? "#3a2a5a" : "#C8503C"}"/><rect x="-8" y="-12" width="7" height="7" rx="1" fill="${night ? "#FFD873" : "#FFE9A8"}"/><rect x="3" y="-11" width="6" height="11" rx="1" fill="#7a4b3a"/></g>`;
    s += heroes(id, night, G, rich);
    if (night && !water) for (let i = 0; i < 7; i++) { const x = (r() * 180 + 10).toFixed(1), y = (r() * 22 + 118).toFixed(1); s += `<circle cx="${x}" cy="${y}" r="3.2" fill="#E8FF8A" opacity=".25"/><circle cx="${x}" cy="${y}" r="1.1" fill="#F4FFB0"/>`; }
    return `<svg viewBox="${x0} 0 ${x1 - x0} 150" preserveAspectRatio="${fit}" aria-hidden="true">${s}</svg>`;
  }

  /* ---- the same scenes on a bigger screen (owner, 24 Dec 2026, wide.js) --------------------------
     A wide card or a whole page's width must never blow the subject up: the scene keeps its size and simply
     goes on to both sides, with its own sky, clouds, stars, hills and pines, and the subject stands whole
     where `at` puts it (a share of the width). w x h: the box in px; y0..y1: the lines of the scene's 150
     that fill its height; ground: the page's own colour, drawn as the last hill (the top of a page); keep: a stretch
     (px) left free of clouds and birds, where the way back stands. */
  const wideOn = () => typeof Wide !== "undefined" && Wide.on;
  function wideArt(id, night, w, h, { at = 0.5, ground = "", y0 = 8, y1 = 132, keep = [0, 0] } = {}) {
    if (!AC[id]) id = "topics";
    const G = "lbw" + (++auid), A = AC[id], sky = night ? A.n : A.d, H = chill(id, night), r = aseed(id.length * 97 + (night ? 7 : 3)), water = id === "persuasion";
    const k = h / (y1 - y0), span = w / k, x0 = 100 - span * at, x1 = x0 + span, big = !!ground, N = (v) => v.toFixed(1), far = (x) => x < 46 || x > 154;
    // a hill whose line is y0h where the subject stands
    const hill = (yh, a, ph, kk, c) => {
      const f = (x) => Math.sin(x / kk + ph) * a + Math.sin(x / (kk * 2.7) + ph * 2) * a * 0.7, b = yh + f(100);
      let d = `M${N(x0)} 160 L${N(x0)} ${N(b - f(x0))}`; for (let x = x0; x <= x1 + 6; x += 6) d += ` L${N(x)} ${N(b - f(x))}`;
      return [`<path d="${d} L${N(x1 + 6)} 160Z" fill="${c}"/>`, (x) => b - f(x)];
    };
    const [back, by] = hill(105, 6, 0.6, 24, H[0]), [mid] = hill(118, 5, 2.2, 32, H[1]), [front] = hill(130, 4, 4, 28, H[2]);
    let s = `<defs><linearGradient id="${G}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".62" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
      <radialGradient id="${G}g"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".95"/><stop offset=".45" stop-color="#FFC24B" stop-opacity=".35"/><stop offset="1" stop-color="#FFC24B" stop-opacity="0"/></radialGradient>
      <linearGradient id="${G}cone" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></linearGradient>
      <linearGradient id="${G}beamL" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".8"/><stop offset="1" stop-color="#FFF0B8" stop-opacity="0"/></linearGradient>
      <linearGradient id="${G}beamR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".7"/><stop offset="1" stop-color="#FFF0B8" stop-opacity="0"/></linearGradient>
      <linearGradient id="${G}tail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B5E6FF" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <filter id="${G}b" x="-5%" y="-60%" width="110%" height="220%"><feGaussianBlur stdDeviation="7"/></filter></defs>
      <rect x="${N(x0)}" width="${N(span + 1)}" height="150" y="0" fill="url(#${G}s)"/>`;
    const under = (x) => (x - x0) * k > keep[0] - 34 && (x - x0) * k < keep[1] + 34;
    const sunx = big ? Math.min(x1 - 34, 100 + span * (1 - at) * 0.66) : 40;
    if (night) {
      const aur = (y, a, kk, ph) => { let d = ""; for (let x = x0 - 20; x <= x1 + 20; x += 10) d += `${d ? " L" : "M"}${N(x)} ${N(y + Math.sin(x / kk + ph) * a + Math.sin(x / (kk * 2.3) + ph) * a * 0.7)}`; return d; };
      s += `<g filter="url(#${G}b)" opacity=".8" fill="none"><path d="${aur(38, 11, 24, 0.4)}" stroke="${A.aur[0]}" stroke-width="13"/><path d="${aur(60, 9, 30, 2)}" stroke="${A.aur[1]}" stroke-width="9" opacity=".7"/></g>`;
      for (let i = 0; i < span / 7.5; i++) s += `<circle cx="${N(x0 + r() * span)}" cy="${N(y0 + r() * 76)}" r="${(r() * 0.8 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.4).toFixed(2)}"/>`;
      if (id !== "lost") s += `<circle cx="${N(sunx)}" cy="32" r="9" fill="#FFF3D0"/><circle cx="${N(sunx + 4)}" cy="29" r="8" fill="${mix(sky[0], sky[1], 0.25)}"/>`;
    } else {
      if (id !== "lost") s += `<circle cx="${N(sunx)}" cy="34" r="22" fill="#FFF6D0" opacity=".55"/><circle cx="${N(sunx)}" cy="34" r="13" fill="#FFE27A"/>`;
      if (!big) s += cloudA(160, 30, 0.8, "#fff", 0.9) + cloudA(66, 54, 0.55, "#fff", 0.8);
      else for (let x = x0 + 40; x < x1 - 20; x += 84 + r() * 52) if (!under(x) && Math.abs(x - sunx) > 26 && (Math.abs(x - 104) > 42 || (id !== "gre" && id !== "surprise" && id !== "idioms" && id !== "lost"))) s += cloudA(N(x), N(24 + r() * 34), (0.42 + r() * 0.42).toFixed(2), "#fff", (0.72 + r() * 0.2).toFixed(2));
      if (big) for (const c of [x0 + span * at * 0.3, x0 + span * at * 0.76]) if (!under(c)) s += [[0, 0, 1], [10, 6, 0.8], [-9, 8, 0.7]].map(([x, y, q]) => `<path d="M${N(c + x - 4 * q)} ${N(44 + y)}q${2 * q} -${2 * q} ${4 * q} 0q${2 * q} -${2 * q} ${4 * q} 0" stroke="#3b4a6a" stroke-width="1" fill="none" stroke-linecap="round"/>`).join("");
    }
    // far hills in the haze, the hills with their pines, a house among them on a page's top
    if (big && !water) s += hill(94, 9, 1.4, 38, night ? mix(H[0], sky[1], 0.35) : mix(H[0], sky[2], 0.5))[0];
    s += back;
    const pine = night ? mix(H[0], A.n[0], 0.55) : "#4F8F66", hx = 100 - span * at * 0.55;
    if (big) { for (let x = x0 + 4; x < x1; x += 7 + r() * 26) if (far(x) && Math.abs(x - hx) > 15) s += pineA(N(x), N(by(x) + 2 + r() * 3), +N(12 + r() * 11), pine); }
    else for (const x of [-46, -28, -12, 12, 30, 50, 148, 164, 182, 206, 224, 243]) s += pineA(x, N(104 + r() * 4), +N(12 + r() * 9), pine);
    if (water) {
      s += `<rect x="${N(x0)}" y="114" width="${N(span + 1)}" height="46" fill="${night ? "#1D3A6A" : "#5AB0DA"}"/>`;
      [118, 126, 134, 142].forEach((y, i) => { let d = `M${N(x0 + i * 13)} ${y}q8 -3 16 0`; for (let x = x0 + i * 13 + 16; x < x1; x += 16) d += "t16 0"; s += `<path d="${d}" stroke="#fff" stroke-opacity="${night ? 0.25 : 0.5}" fill="none" stroke-width="1.2"/>`; });
      // little sails out at sea
      if (big) for (const [q, c] of [[0.55, 0.9], [0.24, 0.66]]) s += `<g transform="translate(${N(100 - span * at * q)},122) scale(${c})"><path d="M0 -22V-2H-13Z" fill="#fff"/><path d="M2 -18V-2H12Z" fill="${night ? "#FFD36E" : "#FF8A5C"}"/><path d="M-15 0H15L10 6H-10Z" fill="${night ? "#C9B4E8" : "#8a5a3c"}"/></g>`;
    } else s += mid + front;
    if (big && !water && id !== "notes") s += `<g transform="translate(${N(hx)},${N(by(hx) + 6)}) scale(.6)"><rect x="-14" y="-18" width="28" height="20" fill="${night ? "#5a4a7a" : "#F4E2C8"}"/><path d="M-18 -16L0 -32L18 -16Z" fill="${night ? "#3a2a5a" : "#C8503C"}"/><rect x="-8" y="-12" width="7" height="7" rx="1" fill="${night ? "#FFD873" : "#FFE9A8"}"/><rect x="3" y="-11" width="6" height="13" rx="1" fill="#7a4b3a"/></g>`;
    // (the owl's branch grows from a tree here: there is room for one)
    if (id === "lost") s += `<path d="M37 126 C42 104 41 88 40 66 H54 C53 88 53 104 60 126Z" fill="${night ? "#5a3a5a" : "#7a5a3c"}"/><g fill="${night ? "#2E7A66" : "#6FB986"}"><circle cx="46" cy="56" r="21"/><circle cx="28" cy="68" r="14"/><circle cx="66" cy="66" r="14"/><circle cx="46" cy="38" r="13"/></g><g fill="${night ? "#3D9278" : "#8ED09B"}" opacity=".8"><circle cx="40" cy="48" r="8"/><circle cx="60" cy="60" r="7"/></g>`;
    // a second and a third balloon, far off over the hills
    if (big && id === "gre") s += [[0.36, 48, 0.3, "#FF8FA6"], [0.53, 32, 0.22, "#4FC3BB"]].map(([q, y, z, c]) => `<g transform="translate(${N(100 - span * at * q)},${y}) scale(${z})" opacity="${night ? 0.8 : 0.9}"><path d="M0 -32C21 -32 28 -14 23 0C19 12 8 20 6 26H-6C-8 20 -19 12 -23 0C-28 -14 -21 -32 0 -32Z" fill="${c}"/><rect x="-5" y="33" width="10" height="7" fill="#8a5a3c"/></g>`).join("");
    s += heroes(id, night, G, big);
    if (night && !water) for (let i = 0; i < span / 28; i++) { const x = N(x0 + r() * span), y = N(big ? r() * 15 + 97 : r() * 14 + 114);     // (over the hills of a page's top, clear of its ground)
      s += `<circle cx="${x}" cy="${y}" r="3.2" fill="#E8FF8A" opacity=".25"/><circle cx="${x}" cy="${y}" r="1.1" fill="#F4FFB0"/>`; }
    if (ground) s += hill(y1 - 26 / k, 8 / k, 2.2, 90 / k, ground)[0];
    return `<svg viewBox="${N(x0)} ${y0} ${N(span)} ${N(y1 - y0)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
  }
  // A card's scene on a bigger screen: drawn wider than any card, so its height decides its size and the sides are what is cut.
  const cardArt = (id, night) => (wideOn() ? wideArt(id, night, 372, 124) : colArt(id, night));
  // The painted top of a page there: as wide as the page, drawn again whenever the page's width changes.
  const bandH = () => Math.round(Math.min(272, Math.max(196, innerHeight * 0.285)));
  function bandArt(el, id, night, ground) {
    let w0 = 0;
    const go = () => { const w = Math.ceil(el.clientWidth); if (!w || w === w0) return; w0 = w; const b = el.closest(".view")?.querySelector(".cback"), x = b ? b.offsetLeft : 0; el.innerHTML = wideArt(id, night, w, el.clientHeight || bandH(), { at: w > 900 ? 0.7 : 0.66, ground, y0: 6, y1: 142, keep: b ? [x, x + b.offsetWidth] : [0, 0] }); };
    go();
    if ("ResizeObserver" in window) { const ro = new ResizeObserver(() => { if (el.isConnected) go(); else ro.disconnect(); }); ro.observe(el); }
  }

  // Which scene a collection wears: its own (GRE, IELTS, Core), the family tree for a word
  // family, else its section's (every Topics collection the signpost, and so on).
  const SECTION_ART = { "Exam prep": "gre", Topics: "topics", "Persuasion toolkit": "persuasion", Curiosities: "curiosities", "Idioms by theme": "idioms", "Lost words": "lost" };
  function artFor(c) {
    if (!c) return "topics";
    if (AC[c.id] && !["saved", "boat", "tent", "notes"].includes(c.id)) return c.id;
    if (String(c.id || "").startsWith("fam_")) return "families";
    return SECTION_ART[c.group] || "topics";
  }
  // The sky colour above a scene (the page top shows a little more sky than the scene has).
  const skyTop = (id, night) => AC[AC[id] ? id : "topics"][night ? "n" : "d"][0];

  // ---- the hour's colours for cards, postcards and round glass buttons -------------------
  function dress(view, P) {
    const lt = !P.dark;
    const V = {
      "--xfg": lt ? P.fg : "#FFFFFF", "--xmut": lt ? mix(P.fg, P.g, 0.3) : "#CFC8EA", "--xacc": lt ? P.acc : "#FFC24B",
      "--xglass": lt ? "linear-gradient(165deg, rgba(255,255,255,.92), rgba(255,255,255,.74))" : `linear-gradient(165deg, ${mix(P.gs[1], "#FFFFFF", 0.16)}, ${mix(P.gs[1], "#FFFFFF", 0.06)})`,
      "--xrim": lt ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.30)", "--xring": lt ? rgba(P.fg, 0.10) : "rgba(255,255,255,.14)", "--xsh2": lt ? rgba(P.fg, 0.12) : "rgba(0,0,0,.30)",
      "--xchip": lt ? rgba(P.fg, 0.07) : "rgba(255,255,255,.10)",
      // the round glass buttons over a painting (menu, back)
      "--lbbg": lt ? "linear-gradient(165deg,rgba(255,255,255,.90),rgba(255,255,255,.70))" : "linear-gradient(165deg,rgba(255,255,255,.22),rgba(255,255,255,.09))",
      "--lbsh": lt ? `inset 0 1px 1px #fff,inset 0 -1px 1px rgba(255,255,255,.5),0 0 0 .75px rgba(255,255,255,.7),0 10px 26px ${rgba(P.fg, 0.16)}`
        : "inset 0 1px 1px rgba(255,255,255,.45),inset 0 -1px 1px rgba(255,255,255,.12),0 0 0 .75px rgba(255,255,255,.24),0 10px 26px rgba(0,0,0,.38)",
      "--lbink": lt ? P.fg : "#FFFFFF",
      // a soft edge under a bar once words scroll beneath it
      "--lbedge": lt ? `0 8px 18px -8px ${rgba(P.fg, 0.22)}` : "0 10px 20px -8px rgba(0,0,0,.55)",
    };
    for (const k in V) view.style.setProperty(k, V[k]);
  }
  const probeTop = () => { const p = document.createElement("div"); p.style.cssText = "position:absolute;visibility:hidden;height:var(--top)"; document.body.append(p); const t = p.offsetHeight; p.remove(); return t; };

  // ---- the pieces ------------------------------------------------------------------------
  const svg = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    menu: '<path d="M4 7h16M4 12h11M4 17h16"/>', back: '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>', chev: '<path d="m9 6 6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    library: '<path d="M4.5 4h3.5v16H4.5zM10 4h3.5v16H10z"/><path d="m15.6 5.2 3.3-.9 3.6 14.9-3.3.9z"/>', lines: '<path d="M4 6h16M4 10h16M4 14h16M4 18h10"/>',
  };
  const DIE = (s = 20) => `<svg viewBox="0 0 20 20" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="1.4" y="1.4" width="17.2" height="17.2" rx="4.6"/><g fill="currentColor" stroke="none"><circle cx="6" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="6" cy="14" r="1.7"/><circle cx="14" cy="14" r="1.7"/></g></svg>`;

  /* A painted card (Collections A): the scene on top, the name and a line under it. White by
     day; at night it glows in its own scene's jewel colour with a rim of its aurora. */
  function card({ art, night, name, blurb, href, cls = "" }) {
    const A = AC[art];
    const st = night ? `background:linear-gradient(180deg, ${mix(A.n[1], A.n[0], 0.35)}, ${mix(A.n[0], "#000000", 0.08)});box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 0 0 1px ${rgba(A.aur[0], 0.28)},0 10px 24px rgba(0,0,0,.35);--lbb:${mix(A.aur[0], "#ffffff", 0.55)}` : "";
    return `<a class="lbc ${cls}" data-press="0.97" href="${href}" style="${st}"><span class="lbart" data-art="${art}"${night ? " data-night" : ""}>${cardArt(art, night)}</span><b data-fit="${cls === "sm" ? (wideOn() ? 1 : 0.8) : 0.6}"${cls === "sm" && !wideOn() ? ' data-grow=".lbc"' : ""}>${esc(name)}</b>${blurb ? `<small${cls === "sm" ? ` data-fit="0.8"${wideOn() ? "" : ' data-grow=".lbc"'}` : ""}>${esc(blurb)}</small>` : ""}</a>`;
  }

  // A stretch of the hour's landscape for a word without a picture (as Search's postcards):
  // painted an hour or two from now (never crossing day and night), each its own cut.
  const CR = [[150, 234, 347, 0], [0, 234, 347, 0], [150, 234, 347, 1], [60, 270, 340, 0], [120, 200, 333, 0], [0, 234, 347, 1]];
  function cut(P, k, ratio) {
    const H = P.h + 0.5, o = [-1.5, 1.5, -0.75, 0.75, -2, 2, 0, 1][k % 8];
    let Pk = P;
    for (const f of [1, 0.5, 0]) { const Q = Sky.full((H + o * f + 24) % 24); if (Q.dark === P.dark) { Pk = Q; break; } }
    const [x, w, yb, m] = CR[k % CR.length], h = w * ratio;
    return `<svg viewBox="${x} ${yb - h} ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${m ? `<g transform="translate(384 0) scale(-1 1)">${Sky.scene(Pk)}</g>` : Sky.scene(Pk)}</svg>`;
  }
  // A recent word as a little postcard: its memory picture, whole (else a stretch of the sky), and its name.
  function postcard(e, k, P) {
    const p = typeof Painted !== "undefined" ? Painted.pic(e.word) : null;
    return `<a class="lbp" data-press="0.96" href="#/word/${e.id}"><span class="lbpi"${p && p[2] ? ` style="background:${p[2]}"` : ""}>${p ? `<img src="data/pics/${p[0]}.webp" alt="" loading="lazy">` : cut(P, k + 2, 0.75)}</span><b data-fit="${wideOn() ? 0.62 : 0.75}"${wideOn() ? "" : ' data-grow=".lbp"'}>${esc(e.word)}</b></a>`;
  }

  // The collections' cards: the exam lists, Surprise me, Word families, then each section.
  const BLURB = { surprise: "A random word", families: "One root unlocks a family of words", Topics: "Words by subject, from law to emotions", "Persuasion toolkit": "The words of rhetoric and argument",
    Curiosities: "Idioms, word stories, look-alikes", "Idioms by theme": "Sorted by what they’re about", "Lost words": "Forgotten words from dawn to midnight" };
  async function collectionCards() {
    const cols = await collections();
    const open = cols.filter((c) => c.group === OPEN_SECTION);
    const groups = [...new Set(cols.map((c) => c.group))].filter((g) => g !== OPEN_SECTION);
    return [...open.map((c) => ({ art: artFor(c), name: c.title, blurb: c.blurb, href: `#/collection/${c.id}` })),
      { art: "surprise", name: "Surprise me", blurb: BLURB.surprise, href: "#/random" },
      { art: "families", name: "Word families", blurb: BLURB.families, href: "#/families" },
      ...groups.map((g) => ({ art: SECTION_ART[g] || "topics", name: g, blurb: BLURB[g] || (SECTION[g] || [""])[0], href: `#/section/${encodeURIComponent(g)}` }))];
  }

  // Your own words and lists: Saved words (the star jar), the Wishlist and each list you made
  // (taking turns with the paper boat and the tent). The line under each: its newest two words.
  function mine() {
    // (just the newest when the two together would not fit the card's one line)
    const pair = (ws) => (ws.length > 1 && ws.join(", ").length > 22 ? ws.slice(0, 1) : ws).join(", ");
    const two = (rows) => pair([...rows].sort((a, b) => (b.ts || 0) - (a.ts || 0)).map((r) => data.byId.get(r.id)).filter(Boolean).slice(0, 2).map((e) => e.word));
    const out = [{ art: "saved", name: "Saved words", blurb: two(saved()) || "Nothing saved yet", href: "#/lists/saved" }];
    const turn = () => (out.length % 2 ? "boat" : "tent");
    const w = wishlist();
    if (w.length) out.push({ art: turn(), name: "Wishlist", blurb: pair(w.slice(0, 2).map((r) => r.word)), href: "#/lists/wishlist" });
    const items = Lists.L.items();
    for (const l of Lists.L.lists()) out.push({ art: turn(), name: l.name, blurb: two(items[l.id] || []) || "Nothing here yet", href: `#/lists/${l.id}` });
    return out;
  }

  // ---- the Library page (#/library; #/library?at=collections opens at the collections) ----
  async function page(view, { at = null, returning = false } = {}) {
    await Painted.load().catch(() => {});
    const cards = await collectionCards();
    // as the mock-up: the balloon floats on the right; the cloud (and the night's big star) under the clock
    // come down into the sky that shows (Sky.paint's edit: kept when the band is drawn again)
    // (a bigger screen: the long landscape, the title on the ground under it, wide-lists.css)
    const r = Sky.paint(view, 145, "pwlib", { edit: (sc) => sc.replace("translate(92,196) scale(0.72)", "translate(300,252) scale(0.4)")
      .split("translate(52,178) scale(0.62)").join("translate(30,250) scale(0.5)").split("translate(48,150) scale(8)").join("translate(30,210) scale(6)") });   // the hill 138 px under the clock, as in the mock-up
    const P = r.P, night = P.dark;
    dress(view, P);
    const recents = recent().map((x) => data.byId.get(x.id)).filter(Boolean).slice(0, 10);
    const last = wideOn() && Wide.desk, recs = recents.length ? `<div class="lbh" data-r><h2>Recent searches</h2><a href="#/lists/recent">See all${svg(IC.chev, 2.6)}</a></div>
        <div class="lbrow lbrec" data-r>${recents.map((e, k) => postcard(e, k, P)).join("")}</div>` : "";
    view.insertAdjacentHTML("beforeend", `
      <div class="lbtop"><div class="lbbar" aria-hidden="true"><b>Library</b></div></div>
      <div class="lbhead"><h1>Library</h1><p>Your words and lists, and ours to explore</p></div>${wideOn() ? '<div class="lbh" data-r><h2>Your lists</h2></div>' : ""}
      <div class="lbrow lbmine" data-r>${mine().map((m) => card({ ...m, night, cls: "sm" })).join("")}
        <button class="lbnew" data-press="0.95">${svg(IC.plus, 2.4)}<span>New list</span></button></div>
      ${last ? "" : recs}
      <div class="lbh lbcolh" data-r><h2>Collections</h2></div>
      <div class="lbgrid">${cards.map((c) => card({ ...c, night })).join("")}</div>${last ? recs : ""}
      <div class="explore-pad"></div>${Painted.dock("saved")}`);
    view.querySelectorAll("[data-r], .lbgrid > .lbc").forEach((el) => tracker.add(el));
    // No side menu button on the Library (owner, 13 Dec 2026): the side menu opens from Home.
    view.querySelector(".lbnew").onclick = () => Lists.askNewList(null, (id) => go(`#/lists/${id}`));
    // Scrolled, the title folds into a slim bar (the big title folds away before any of it reaches the strip
    // under the clock).
    const top = probeTop() + Sky.EDGE, h1 = view.querySelector(".lbhead h1");
    let queued = false;
    const fold = () => { queued = false; if (h1.isConnected) view.classList.toggle("lbfold", h1.getBoundingClientRect().bottom < top + 56); };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(fold); } };
    addEventListener("scroll", onScroll, { passive: true });
    const prev = view.cleanup;
    view.cleanup = () => { removeEventListener("scroll", onScroll); prev && prev(); };
    // From the side menu's "Word collections": open at the collections (after the router has set the scroll).
    if (at === "collections" && !returning) setTimeout(() => {
      const h = view.querySelector(".lbcolh");
      if (h && h.isConnected) { scrollTo(0, Math.max(0, h.getBoundingClientRect().top + scrollY - top - 74)); fold(); }
    }, 0);
    fold();
  }

  /* ---- one line, never cut (the user, 13 Dec 2026: "if the word is too long, it should not spill to the
     next line") ------------------------------------------------------------------------------------
     A word or a name that is too wide for its one line keeps that line and its whole self: its type
     steps down just enough (never cut with "...", never broken inside a word). Only a phrase too long
     even at the smallest size goes onto a second line, between its words. Every word card's word
     (.lcard .wrow .w) and every element marked data-fit (its value: the smallest size, as a share of
     its own) is fitted as it comes into view, wherever it is in the app. */
  // How far the text runs past its box (to the fraction of a pixel: scrollWidth is rounded, and a
  // text over by half a pixel still gets cut).
  function overBy(el) {
    const cs = getComputedStyle(el), box = el.getBoundingClientRect();
    const inner = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    const r = document.createRange(); r.selectNodeContents(el);
    const k = el.offsetWidth ? box.width / el.offsetWidth : 1;   // (a page still growing in: its scale)
    return Math.max(el.scrollWidth - el.clientWidth, (r.getBoundingClientRect().width - inner) / (k || 1));
  }
  function fitLine(el) {
    if (!el.isConnected) return;
    // smallest size: its own (data-fit), else a single word may go down to 45%, a phrase to 70% (then two lines, between words)
    const pron = el.classList.contains("lcp");   // how to say it: one line always, down to half size
    const min = parseFloat(el.dataset.fit) || (pron ? 0.5 : /\s/.test(el.textContent.trim()) ? 0.7 : 0.45);
    el.style.fontSize = ""; el.style.whiteSpace = "nowrap"; el.style.display = ""; el.style.webkitLineClamp = "";
    const cw = el.clientWidth;
    if (!cw) return;                       // not laid out (yet)
    el.dataset.fitted = "1";
    let o = overBy(el);
    if (o <= 0.05) return;
    const base = parseFloat(getComputedStyle(el).fontSize), floor = base * min;
    let size = Math.max(floor, Math.floor(base * cw / (cw + o) * 2) / 2);
    el.style.fontSize = size + "px";
    while (size > floor && (o = overBy(el)) > 0.05) el.style.fontSize = (size = Math.max(floor, size - 0.5)) + "px";
    o = overBy(el);
    // still too wide at its smallest: a card that may (data-grow) widens just enough for it
    const grow = el.dataset.grow && el.closest(el.dataset.grow);
    if (grow && o > 0.05) {
      const was = grow.querySelector(".lbart")?.offsetWidth;
      grow.style.width = Math.ceil(grow.offsetWidth + o + 1) + "px"; grow.dataset.grown = "1";
      // a painted card's scene is drawn wider to match, at the same size (nothing in it cut or stretched)
      const a = grow.querySelector(".lbart[data-art]");
      if (a && was) { a.dataset.base ??= was; a.innerHTML = colArt(a.dataset.art, a.hasAttribute("data-night"), "xMidYMid slice", false, 200 * a.offsetWidth / a.dataset.base); }
      return;
    }
    if (!pron && o > 0.05 && /\s/.test(el.textContent.trim())) {   // a very long phrase: two lines, between its words
      el.style.whiteSpace = "normal"; el.style.webkitLineClamp = "unset"; el.style.overflowWrap = "normal"; el.style.wordBreak = "normal";
      if (getComputedStyle(el).display.includes("box")) el.style.display = "block";
    }
  }
  const FIT = ".lcard .wrow .w, .lcard .lcp, [data-fit]";   // (the card's how-to-say-it line too)
  const fitIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((x) => {
    if (!x.isIntersecting) return;
    fitIO.unobserve(x.target);
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => fitLine(x.target)); else fitLine(x.target);
  }), { rootMargin: "300px 300px" }) : null;
  function fitAll(root) {
    const els = root.matches && root.matches(FIT) ? [root] : [...root.querySelectorAll(FIT)];
    els.forEach((el) => (fitIO ? fitIO.observe(el) : fitLine(el)));
  }
  const app = document.getElementById("app");
  if (app && "MutationObserver" in window) new MutationObserver((ms) => {
    for (const m of ms) {
      for (const n of m.addedNodes) if (n.nodeType === 1) fitAll(n);
      // filled in later (a card learns how its word is said): fit it again
      const t = m.addedNodes.length && m.target.closest && m.target.closest(FIT);
      if (t) (fitIO ? (fitIO.unobserve(t), fitIO.observe(t)) : fitLine(t));
    }
  }).observe(app, { childList: true, subtree: true });
  // a turn of the phone, a wider window or a font that has just arrived (a bold syllable, say): fit again
  let rz = 0;
  const refit = () => { clearTimeout(rz); rz = setTimeout(() => {
    document.querySelectorAll("[data-grown]").forEach((g) => { g.style.width = ""; delete g.dataset.grown; const a = g.querySelector(".lbart[data-base]"); if (a) { delete a.dataset.base; a.innerHTML = colArt(a.dataset.art, a.hasAttribute("data-night")); } });
    document.querySelectorAll("[data-fitted]").forEach((el) => fitIO ? fitIO.observe(el) : fitLine(el));
  }, 120); };
  addEventListener("resize", refit);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", refit);

  return { AC, colArt, wideOn, bandH, bandArt, artFor, skyTop, dress, card, page, probeTop, DIE, IC, svg, fitLine, fitAll };
})();
