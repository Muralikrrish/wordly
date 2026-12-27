/* The opening (owner's pick, 27 Dec 2026: "Sunrise" with the Storybook's name): the hour's sun, or the moon, comes up
   behind the W while it writes itself, the name under it; then the sun itself becomes the round window onto Home
   (Motion.liftSplash / openWindow). Drawn by the script right after #splash, before the page's first picture.
   All sizes in the drawing's units (a phone 384 wide, 832 high), S px each. */
const Opening = (() => {
  const box = document.getElementById("splash");
  const CY = 346 / 832, K = 2.5, R0 = 38 * K, RINGS = [134, 108, 76, 56, 38], OP = [.4, .6, .8, 1, 1];
  // "Wordly" in Outfit SemiBold, as a shape: the font may not be there yet (1000 units high, NAME_W wide)
  const NAME_W = 3328, NAME = "M250 0 22 -703H156L325 -162H280L446 -703H547L713 -162H667L837 -703H971L742 0H641L474 -540H518L352 0ZM1231 10Q1158 10 1100 -24Q1041 -57 1006 -114Q972 -172 972 -243Q972 -314 1006 -370Q1040 -427 1099 -460Q1158 -494 1230 -494Q1304 -494 1362 -460Q1421 -427 1455 -370Q1489 -314 1489 -243Q1489 -172 1455 -114Q1421 -57 1362 -24Q1304 10 1231 10ZM1230 -112Q1267 -112 1296 -128Q1324 -145 1340 -174Q1355 -204 1355 -242Q1355 -280 1339 -309Q1323 -338 1295 -354Q1267 -371 1230 -371Q1194 -371 1166 -354Q1138 -338 1122 -309Q1106 -280 1106 -242Q1106 -204 1122 -174Q1138 -145 1166 -128Q1194 -112 1230 -112ZM1579 0V-483H1710V0ZM1710 -267 1659 -301Q1668 -390 1711 -442Q1754 -493 1835 -493Q1870 -493 1898 -482Q1926 -470 1949 -444L1867 -350Q1856 -362 1840 -368Q1825 -374 1805 -374Q1763 -374 1736 -348Q1710 -321 1710 -267ZM2217 10Q2150 10 2097 -23Q2044 -56 2014 -113Q1983 -170 1983 -241Q1983 -313 2014 -370Q2044 -427 2096 -460Q2149 -493 2217 -493Q2269 -493 2310 -472Q2352 -451 2378 -414Q2403 -376 2405 -329V-157Q2403 -110 2378 -72Q2353 -34 2311 -12Q2269 10 2217 10ZM2239 -111Q2276 -111 2304 -128Q2331 -144 2346 -174Q2362 -203 2362 -242Q2362 -280 2346 -310Q2331 -339 2304 -356Q2276 -372 2240 -372Q2203 -372 2176 -355Q2148 -338 2132 -309Q2117 -280 2117 -242Q2117 -203 2132 -174Q2148 -144 2176 -128Q2204 -111 2239 -111ZM2485 0H2355V-130L2376 -248L2354 -364V-723H2485ZM2607 0V-723H2738V0ZM3012 4 2810 -483H2952L3086 -111H3038L3177 -483H3320L3105 4ZM2878 202 3025 -109 3105 4 3017 202Z";
  // the greeting's letters in Outfit Regular, as shapes too: [width, shape]
  const LETTERS = {" ":[208,""],",":[275,"M71 110 133 -9 165 -17Q160 -6 152 1Q145 8 134 8Q113 8 96 -10Q78 -27 78 -53Q78 -82 97 -102Q116 -121 145 -121Q171 -121 191 -102Q211 -82 211 -53Q211 -42 206 -26Q202 -11 189 13L123 138Z"],"G":[773,"M396 10Q323 10 260 -18Q196 -45 148 -94Q101 -143 74 -208Q47 -273 47 -348Q47 -423 74 -488Q101 -552 149 -601Q197 -650 262 -677Q326 -704 402 -704Q485 -704 555 -672Q625 -640 672 -580L607 -515Q574 -563 520 -588Q466 -614 402 -614Q326 -614 268 -580Q209 -546 176 -486Q144 -426 144 -348Q144 -269 177 -209Q210 -149 266 -115Q322 -81 394 -81Q467 -81 520 -109Q574 -137 603 -192Q632 -246 632 -325L689 -284H389V-370H729V-356Q729 -235 686 -154Q644 -72 568 -31Q493 10 396 10Z"],"H":[706,"M82 0V-694H176V0ZM530 0V-694H624V0ZM146 -316V-402H553V-316Z"],"M":[839,"M82 0V-694H148L442 -211H397L691 -694H757V0H663V-529L685 -523L453 -142H387L155 -523L176 -529V0Z"],"R":[630,"M145 -302V-381H333Q394 -381 427 -412Q460 -443 460 -496Q460 -546 428 -579Q395 -612 334 -612H145V-694H337Q403 -694 452 -668Q501 -643 528 -599Q554 -555 554 -498Q554 -439 528 -395Q501 -351 452 -326Q403 -302 337 -302ZM82 0V-694H176V0ZM482 0 230 -311 319 -342 601 0Z"],"S":[555,"M275 10Q193 10 135 -20Q77 -50 32 -107L96 -171Q129 -125 172 -102Q215 -78 278 -78Q340 -78 378 -105Q415 -132 415 -179Q415 -218 397 -242Q379 -266 348 -282Q318 -297 282 -310Q246 -322 210 -336Q174 -351 144 -372Q114 -394 96 -429Q77 -464 77 -517Q77 -576 106 -618Q134 -659 184 -682Q233 -704 295 -704Q363 -704 417 -678Q471 -651 505 -608L441 -544Q410 -580 374 -598Q339 -616 293 -616Q237 -616 204 -592Q171 -567 171 -523Q171 -488 190 -466Q208 -445 238 -430Q268 -415 304 -402Q341 -390 377 -375Q413 -360 443 -337Q473 -314 492 -278Q510 -241 510 -186Q510 -94 446 -42Q383 10 275 10Z"],"T":[625,"M266 0V-674H360V0ZM30 -608V-694H595V-608Z"],"U":[683,"M342 10Q265 10 204 -24Q144 -59 109 -120Q74 -180 74 -257V-694H168V-259Q168 -204 191 -164Q214 -124 254 -102Q293 -80 342 -80Q393 -80 432 -102Q470 -124 492 -164Q515 -204 515 -258V-694H610V-256Q610 -179 575 -119Q540 -59 480 -24Q420 10 342 10Z"],"W":[981,"M259 0 32 -694H126L306 -128H279L456 -694H524L701 -128H675L855 -694H948L722 0H655L477 -565H503L326 0Z"],"a":[582,"M268 10Q203 10 150 -22Q97 -55 66 -111Q36 -167 36 -237Q36 -307 66 -363Q97 -419 150 -452Q202 -485 268 -485Q322 -485 364 -462Q407 -440 433 -400Q459 -361 462 -309V-166Q459 -115 434 -75Q408 -35 366 -12Q323 10 268 10ZM283 -75Q350 -75 391 -120Q432 -166 432 -237Q432 -286 414 -322Q395 -359 361 -380Q327 -400 282 -400Q237 -400 202 -379Q168 -358 148 -322Q129 -285 129 -238Q129 -190 148 -154Q168 -117 203 -96Q238 -75 283 -75ZM426 0V-128L443 -244L426 -359V-475H517V0Z"],"b":[582,"M316 10Q262 10 218 -12Q175 -35 149 -75Q123 -115 120 -166V-309Q123 -361 150 -400Q176 -440 220 -462Q263 -485 316 -485Q381 -485 434 -452Q486 -419 516 -363Q546 -307 546 -237Q546 -167 516 -111Q486 -55 434 -22Q381 10 316 10ZM66 0V-714H156V-359L139 -244L156 -128V0ZM301 -75Q346 -75 380 -96Q414 -117 434 -154Q454 -190 454 -238Q454 -285 434 -322Q414 -359 380 -380Q346 -400 302 -400Q257 -400 223 -380Q189 -359 170 -322Q151 -285 151 -237Q151 -190 170 -154Q188 -117 222 -96Q257 -75 301 -75Z"],"c":[489,"M283 10Q213 10 156 -23Q100 -56 68 -112Q35 -169 35 -238Q35 -308 68 -364Q100 -420 156 -452Q213 -485 283 -485Q338 -485 385 -464Q432 -444 466 -405L406 -345Q384 -371 352 -384Q321 -398 283 -398Q238 -398 203 -378Q168 -357 148 -321Q128 -285 128 -238Q128 -191 148 -155Q168 -119 203 -98Q238 -77 283 -77Q321 -77 352 -90Q384 -104 407 -130L466 -70Q433 -32 386 -11Q338 10 283 10Z"],"d":[582,"M267 10Q201 10 149 -22Q97 -55 66 -111Q36 -167 36 -237Q36 -307 66 -363Q97 -419 149 -452Q201 -485 267 -485Q320 -485 363 -462Q406 -440 432 -400Q459 -361 462 -309V-166Q459 -115 433 -75Q407 -35 364 -12Q321 10 267 10ZM282 -75Q327 -75 360 -96Q394 -117 413 -154Q432 -190 432 -237Q432 -286 412 -322Q393 -358 360 -379Q326 -400 281 -400Q236 -400 202 -379Q168 -358 148 -322Q129 -285 129 -238Q129 -190 148 -154Q168 -117 202 -96Q237 -75 282 -75ZM517 0H426V-128L443 -244L426 -359V-714H517Z"],"e":[536,"M286 10Q215 10 158 -22Q101 -55 68 -111Q35 -167 35 -238Q35 -308 68 -364Q100 -420 156 -452Q211 -485 280 -485Q346 -485 396 -455Q447 -425 476 -372Q504 -319 504 -252Q504 -242 503 -230Q502 -219 499 -204H98V-279H451L418 -250Q418 -298 401 -332Q384 -365 353 -384Q322 -402 278 -402Q232 -402 197 -382Q162 -362 143 -326Q124 -290 124 -241Q124 -191 144 -154Q164 -116 201 -96Q238 -75 286 -75Q326 -75 360 -89Q393 -103 417 -131L475 -72Q441 -32 392 -11Q342 10 286 10Z"],"f":[399,"M134 0V-546Q134 -599 157 -638Q180 -678 220 -701Q261 -724 315 -724Q356 -724 386 -710Q416 -696 441 -669L382 -611Q369 -625 353 -632Q337 -640 314 -640Q271 -640 248 -615Q224 -590 224 -546V0ZM17 -393V-475H375V-393Z"],"g":[579,"M263 209Q190 209 134 182Q77 155 43 106L101 47Q130 84 170 104Q210 123 265 123Q338 123 380 84Q423 46 423 -19V-137L439 -244L423 -350V-475H513V-19Q513 49 482 100Q450 151 394 180Q337 209 263 209ZM263 -8Q198 -8 146 -39Q95 -70 65 -124Q35 -179 35 -247Q35 -315 65 -368Q95 -422 146 -454Q198 -485 263 -485Q319 -485 362 -463Q405 -441 430 -402Q456 -362 458 -309V-183Q455 -131 430 -92Q404 -52 361 -30Q318 -8 263 -8ZM281 -93Q325 -93 358 -112Q392 -131 410 -166Q428 -200 428 -246Q428 -292 410 -326Q391 -361 358 -380Q325 -400 280 -400Q235 -400 201 -380Q167 -361 148 -326Q128 -292 128 -247Q128 -202 148 -167Q167 -132 202 -112Q236 -93 281 -93Z"],"h":[548,"M402 0V-277Q402 -331 368 -366Q334 -401 280 -401Q244 -401 216 -385Q188 -369 172 -341Q156 -313 156 -277L119 -298Q119 -352 143 -394Q167 -436 210 -460Q253 -485 307 -485Q361 -485 402 -461Q444 -437 468 -394Q492 -351 492 -295V0ZM66 0V-714H156V0Z"],"i":[224,"M67 0V-475H157V0ZM112 -570Q87 -570 71 -586Q55 -603 55 -628Q55 -652 71 -668Q87 -685 112 -685Q137 -685 153 -668Q169 -652 169 -628Q169 -603 153 -586Q137 -570 112 -570Z"],"l":[222,"M66 0V-714H156V0Z"],"m":[855,"M66 0V-475H156V0ZM387 0V-287Q387 -340 354 -370Q322 -401 273 -401Q240 -401 214 -387Q188 -373 172 -348Q156 -323 156 -288L119 -306Q119 -360 142 -400Q166 -440 207 -462Q248 -485 299 -485Q349 -485 390 -463Q430 -441 454 -401Q477 -361 477 -306V0ZM708 0V-287Q708 -340 676 -370Q643 -401 595 -401Q562 -401 536 -387Q509 -373 493 -348Q477 -323 477 -288L426 -306Q429 -361 456 -400Q482 -440 524 -462Q566 -485 616 -485Q668 -485 709 -463Q750 -441 774 -401Q799 -361 799 -305V0Z"],"n":[548,"M402 0V-277Q402 -331 368 -366Q334 -401 280 -401Q244 -401 216 -385Q188 -369 172 -341Q156 -313 156 -277L119 -298Q119 -352 143 -394Q167 -436 210 -460Q253 -485 307 -485Q361 -485 402 -458Q444 -431 468 -388Q492 -344 492 -295V0ZM66 0V-475H156V0Z"],"o":[566,"M283 10Q213 10 157 -23Q101 -56 68 -112Q35 -169 35 -239Q35 -308 68 -364Q101 -419 157 -452Q213 -485 283 -485Q352 -485 408 -452Q465 -420 498 -364Q531 -308 531 -239Q531 -169 498 -112Q465 -56 408 -23Q352 10 283 10ZM283 -77Q328 -77 363 -98Q398 -119 418 -156Q438 -192 438 -239Q438 -285 418 -321Q397 -357 362 -378Q328 -398 283 -398Q238 -398 203 -378Q168 -357 148 -321Q128 -285 128 -239Q128 -192 148 -156Q168 -119 203 -98Q238 -77 283 -77Z"],"p":[582,"M316 10Q262 10 218 -12Q175 -35 149 -75Q123 -115 120 -166V-309Q123 -361 150 -400Q176 -440 220 -462Q263 -485 316 -485Q381 -485 434 -452Q486 -419 516 -363Q546 -307 546 -237Q546 -167 516 -111Q486 -55 434 -22Q381 10 316 10ZM66 199V-475H156V-350L139 -235L156 -119V199ZM301 -75Q346 -75 380 -96Q414 -117 434 -154Q454 -190 454 -238Q454 -285 434 -322Q414 -359 380 -380Q346 -400 302 -400Q257 -400 223 -380Q189 -359 170 -322Q151 -285 151 -237Q151 -190 170 -154Q188 -117 222 -96Q257 -75 301 -75Z"],"r":[419,"M66 0V-475H156V0ZM156 -271 122 -286Q122 -377 164 -431Q206 -485 285 -485Q321 -485 350 -472Q379 -460 404 -431L345 -370Q330 -386 312 -393Q294 -400 270 -400Q220 -400 188 -368Q156 -336 156 -271Z"],"s":[427,"M217 10Q177 10 142 0Q106 -11 76 -30Q46 -50 24 -77L82 -135Q108 -103 142 -88Q176 -72 218 -72Q260 -72 283 -86Q306 -101 306 -127Q306 -153 288 -168Q269 -182 240 -192Q211 -201 178 -210Q146 -220 117 -235Q88 -250 70 -276Q51 -302 51 -345Q51 -388 72 -420Q93 -451 130 -468Q168 -485 221 -485Q277 -485 320 -466Q364 -446 392 -407L334 -349Q314 -375 284 -389Q255 -403 218 -403Q179 -403 158 -390Q138 -376 138 -352Q138 -328 156 -315Q174 -302 204 -293Q233 -284 265 -274Q297 -265 326 -249Q355 -233 374 -206Q392 -179 392 -135Q392 -68 344 -29Q297 10 217 10Z"],"t":[368,"M139 0V-674H229V0ZM22 -393V-475H346V-393Z"],"u":[516,"M258 10Q199 10 152 -16Q106 -43 80 -90Q54 -137 54 -199V-475H144V-203Q144 -164 158 -136Q171 -107 197 -92Q223 -77 258 -77Q311 -77 341 -110Q371 -144 371 -203V-475H461V-199Q461 -137 435 -90Q409 -43 364 -16Q318 10 258 10Z"],"v":[511,"M229 0 11 -475H111L286 -74H228L404 -475H500L282 0Z"],"w":[750,"M202 0 14 -475H108L244 -105H214L349 -475H401L536 -105H506L642 -475H736L549 0H496L359 -359H392L254 0Z"],"y":[514,"M222 4 16 -475H116L269 -100H237L398 -475H498L276 4ZM86 199 226 -88 276 4 186 199Z"],"z":[447,"M28 -49 310 -426H416L134 -49ZM28 0V-49L108 -82H410V0ZM45 -393V-475H416V-426L333 -393Z"]};
  // The greetings and their hours (24 and on = after midnight), by the reader's own clock, whatever sky they chose. A new
  // one each time the app opens (owner, 27 Dec 2026: friendly, poetic and beautiful words mixed, now and then a plain
  // "Good morning"): the one not seen for longest, so none comes back before the hour's others have had their turn.
  const HELLOS = [["Hello, early bird", 4, 9],
    ["Hello, aurora", 4, 9],
    ["Rise and shine", 4, 10],
    ["The day is yours", 4, 12],
    ["Good morning", 4, 12],
    ["Hello, sunshine", 9, 17],
    ["Stay curious", 9, 17],
    ["Halcyon hours", 12, 17],
    ["Good afternoon", 12, 17],
    ["Hello, golden hour", 17, 19],
    ["Happy gloaming", 17, 20],
    ["Unwind with words", 17, 22],
    ["Good evening", 17, 22],
    ["Hello, stargazer", 19, 28],
    ["Words by moonlight", 20, 28],
    ["Hello, night owl", 22, 28],
    ["Midnight oil", 22, 28]];
  let said = "";
  const greeting = () => {
    if (said) return said;
    const h = new Date().getHours(), t = h < 4 ? h + 24 : h, fit = HELLOS.filter(([, a, b]) => t >= a && t < b).map((x) => x[0]);
    let seen = []; try { seen = JSON.parse(localStorage.getItem("hellos")) || []; } catch (e) {}
    const fresh = fit.filter((x) => !seen.includes(x));
    said = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : fit.sort((x, y) => seen.indexOf(x) - seen.indexOf(y))[0];
    try { localStorage.setItem("hellos", JSON.stringify([...seen.filter((x) => x !== said), said])); } catch (e) {}
    return said;
  };
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16));
  const mix = (a, b, t) => "#" + hx(a).map((v, i) => Math.round(v + (hx(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  const lum = (c) => { const [r, g, b] = hx(c).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  let at = null, w0 = 0, h0 = 0;

  function draw(still) {
    if (!box) return;
    const W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight;
    if (W === w0 && H === h0) return;
    w0 = W; h0 = H;
    const P = Sky.hour(undefined, false, window.openSky), T = Sky.pal(P.dark ? (P.h >= 17 && P.h < 21 ? "S" : "N") : P.h < 12 ? "M" : "D");
    const night = P.dark && !(P.h >= 17 && P.h < 20);
    const S = Math.min(W / 384, H / 832, 1.35), w = W / S, h = H / S, mid = w / 2, cy = h * CY;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const svg = (cls, body, st = "") => `<svg class="${cls}" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" width="${W}" height="${H}" style="${st}" aria-hidden="true">${body}</svg>`;
    // the sun: the hour's own rings, a cream middle for the W (a little yellow round it by day)
    const ring = P.rings.map((c, i) => i === 4 ? (night ? "#FFF6DC" : P.dark ? "#FFF3D2" : "#FFFCEE") : i === 3 && !P.dark ? mix(c, "#FFD24A", .62) : c);
    const sunR = RINGS[0] * K, sun = `<svg viewBox="${-sunR} ${-sunR} ${2 * sunR} ${2 * sunR}" aria-hidden="true">${ring.map((c, i) => `<circle r="${RINGS[i] * K}" fill="${c}" opacity="${OP[i]}"/>`).join("")}</svg>`;
    // stars
    let stars = "";
    if (P.so > 0) { const n = Math.round(90 * w / 384); for (let i = 0; i < n; i++) stars += `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * (h - 250)).toFixed(1)}" r="${(.6 + rnd() * 1.1).toFixed(1)}" fill="#fff" opacity="${((.4 + rnd() * .6) * P.so).toFixed(2)}"/>`; }
    // the land: mountains, pines on a hill, a house, the page's own ground; on a wide screen it goes on to both sides
    const hy = h - 94, m1 = mix(P.m3, P.pn, .3), m2 = mix(P.m4, P.pn, .3), n = Math.ceil((mid - 192) / 334) + 1, o = mid - 192;
    let land = "", small = "", trees = "", homes = "";
    const line = (y, a, ph, k) => { let d = `M0 ${h}`; for (let x = 0; x <= w + 8; x += 8) d += `L${x} ${(y - Math.sin((x - o) / k + ph) * a).toFixed(1)}`; return d + `V${h}Z`; };
    for (let i = -n; i <= n; i++) {
      const x = o + i * 334;
      land += Sky.mt(x - 96, hy + 6, 236, 122 * (i % 2 ? .86 : 1), P.m3, P.m4, P.sn) + Sky.mt(x + 78, hy + 6, 200, 76, P.m3, P.m4, P.sn);
      small += Sky.mt(x - 20, hy + 6, 140, 66, m1, m2, P.sn) + Sky.mt(x + 132, hy + 6, 150, 54, m1, m2, P.sn);
      if (i % 2 === 0) homes += Sky.house(x + 306, hy + 14, .66, T.hw, T.hr);
    }
    for (let x = -6 + o % 40 - 40; x < w + 20; x += 40) trees += Sky.pine(x + rnd() * 14, hy + rnd() * 8, 26 + rnd() * 20, P.pn);
    land += small + `<path d="${line(hy - 8, 8, 1, 70)}" fill="${P.h1}"/>` + trees + homes
      + `<linearGradient id="opg" x1="0" y1="0" x2="0" y2="1">${P.g.map((c, i) => `<stop offset="${[0, .55, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient><path d="${line(hy + 28, 9, 2.2, 80)}" fill="url(#opg)"/>`;
    // the name belongs to the sun (owner, 27 Dec 2026: it "should blend seamlessly with the rest of the screen"): as
    // wide as the W, set in the band between two of the sun's rings, in the sun's own cream when the hour is dark,
    // else in the ink of the hour softened with its mountains, as far as it still reads well there
    const ny = cy + 245, f = Math.min(1, (ny - 14) / (h - 92)), st = [0, .34, .7, 1], j = f < .34 ? 0 : f < .7 ? 1 : 2;
    const back = mix(mix(mix(P.sky[j], P.sky[j + 1], (f - st[j]) / (st[j + 1] - st[j])), ring[0], OP[0]), ring[1], OP[1]);
    let ink = ring[4];
    if (!P.dark) for (let k = .5; k >= 0; k -= .05) { ink = mix(P.ink, P.m4, k); if (contrast(ink, back) >= 4.5) break; }
    const nk = 108 / NAME_W, name = `<g transform="translate(${mid - 54},${ny}) scale(${nk.toFixed(5)})"><path d="${NAME}" fill="${ink}"/></g>`;
    // the greeting (owner, 27 Dec 2026) lies along the same ring above the sun, as far from it as the name below
    const say = greeting(), gk = .0255, GR = 221, GAP = 14, full = [...say].reduce((a, ch) => a + LETTERS[ch][0] + GAP, -GAP) * gk;
    let gx = -full / 2, hi = "";
    for (const ch of say) { const [aw, d] = LETTERS[ch], mw = aw * gk / 2; if (d) hi += `<path d="${d}" transform="rotate(${((gx + mw) / GR * 180 / Math.PI).toFixed(2)}) translate(${(-mw).toFixed(2)},${-GR}) scale(${gk})"/>`; gx += (aw + GAP) * gk; }
    hi = `<g transform="translate(${mid},${cy})" fill="${ink}">${hi}</g>`;
    const px = (v) => (v * S).toFixed(1) + "px", X = W / 2, Y = cy * S;
    box.querySelectorAll(".op").forEach((x) => x.remove());
    box.insertAdjacentHTML("afterbegin",
      `<div class="op op-scene" style="background:linear-gradient(${P.sky.map((c, i) => `${c} ${([0, .34, .7, 1][i] * (h - 92) * S).toFixed(0)}px`).join(",")})">${stars ? svg("op-stars", stars) : ""}`
      + `<div class="op-sun" style="left:${X - sunR * S}px;top:${Y - sunR * S}px;width:${px(2 * sunR)};height:${px(2 * sunR)};--from:${px(h - cy + 30)}">${sun}</div>`
      + ["a", "b"].map((k) => `<i class="op-wave ${k}" style="left:${X - sunR * S}px;top:${Y - sunR * S}px;width:${px(2 * sunR)};height:${px(2 * sunR)};--wv:${night ? "214,208,255" : P.dark ? "255,240,204" : "255,255,255"}"></i>`).join("")
      + svg("op-cl a", Sky.cloud(mid - 150, cy - 152, .6, P.co, P.cl) + (w > 620 ? Sky.cloud(mid - 330, cy - 60, .74, P.co, P.cl) : "")) + svg("op-cl b", Sky.cloud(mid + 146, cy - 132, .52, P.co, P.cl) + (w > 620 ? Sky.cloud(mid + 350, cy - 190, .7, P.co, P.cl) : ""))
      + svg("op-land", land) + `</div>`
      + `<div class="op op-disc" style="left:${X - R0 * S - 1.5}px;top:${Y - R0 * S - 1.5}px;width:${2 * R0 * S + 3}px;height:${2 * R0 * S + 3}px;background:${ring[4]}"></div>`
      + svg("op op-name", name) + svg("op op-hi", hi));
    const icon = box.querySelector(".splash-icon"), size = 254 * S;
    icon.style.cssText = `width:${size}px;height:${size}px;left:${X - size / 2}px;top:${Y - size / 2}px;--sh:${night ? "rgba(26,21,80,.35)" : "rgba(122,74,16,.24)"}`;
    box.style.setProperty("--sun", `${X}px ${Y}px`);            // what the heartbeat moves about (home.css)
    box.classList.toggle("still", !!still);
    document.querySelector('meta[name="theme-color"]').setAttribute("content", P.sky[0]);
    at = { x: X, y: Y, r: R0 * S };
  }
  try { draw(); } catch (e) {}
  const again = () => { try { draw(true); } catch (e) {} };
  addEventListener("resize", again);
  return { get at() { return at; }, since: performance.now(), done() { removeEventListener("resize", again); } };
})();
