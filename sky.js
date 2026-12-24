// Painted world skies (approved mock-up code, .lexicon-build/designs/look; 12 Dec 2026).
// Sky.scene(P) draws the painted scene (sky, sun, clouds, mountains, balloon, pines, house)
// in a 384 x 854 box; Sky.now() picks the palette for the time of day:
// morning M, day D, sunset S, night N.
const Sky = (() => {
let sd = 7; const seed = (n) => (sd = n); const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; const rr = (a, b) => a + rnd() * (b - a);
const C=(x,y,r,f,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity="${o}"/>`;
const ringset=(x,y,cs,r0,st)=>cs.map((c,i)=>C(x,y,r0-i*st,c)).join('');
const petal=(x,y,n,l,w,f,rot=0)=>[...Array(n)].map((_,i)=>`<path d="M0 0C${w} -${l*.35} ${w} -${l*.75} 0 -${l}C-${w} -${l*.75} -${w} -${l*.35} 0 0Z" fill="${f}" transform="translate(${x},${y}) rotate(${rot+i*360/n})"/>`).join('');
const wave=(y,a,c,ph=0,h=90)=>{let d=`M0 ${y}`;for(let x=0;x<=384;x+=8)d+=` L${x} ${(y+Math.sin(x/46+ph)*a).toFixed(1)}`;d+=` L384 ${y+h}`;for(let x=384;x>=0;x-=8)d+=` L${x} ${(y+h+Math.sin(x/46+ph)*a).toFixed(1)}`;return`<path d="${d}Z" fill="${c}"/>`};
const ray=(x,y,n,r1,r2,f,w)=>[...Array(n)].map((_,i)=>`<rect x="${-w/2}" y="${-r2}" width="${w}" height="${r2-r1}" rx="${w/2}" fill="${f}" transform="translate(${x},${y}) rotate(${i*360/n})"/>`).join('');
const G=(id,st,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${st.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const bl=(id,d)=>`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const mt=(x,y,w,h,l,d,sn)=>`<path d="M${x} ${y}L${x+w*.5} ${y-h}L${x+w} ${y}Z" fill="${l}"/><path d="M${x+w*.5} ${y-h}L${x+w} ${y}H${x+w*.42}L${x+w*.56} ${y-h*.45}L${x+w*.47} ${y-h*.62}Z" fill="${d}"/><path d="M${x+w*.5} ${y-h}L${x+w*.375} ${y-h*.75}l${w*.05} -${h*.04} l${w*.04} ${h*.09} l${w*.055} -${h*.1} l${w*.045} ${h*.07} l${w*.06} -${h*.03}Z" fill="${sn}"/>`;
const hill=(y,amp,c,ph=0,k=80)=>{let d=`M0 854 L0 ${y-Math.sin(ph)*amp}`;for(let x=0;x<=384;x+=8)d+=` L${x} ${(y-Math.sin(x/k+ph)*amp).toFixed(1)}`;return`<path d="${d} L384 854Z" fill="${c}"/>`};
const pine=(x,y,h,c)=>`<rect x="${x-h*.04}" y="${y-4}" width="${h*.08}" height="${h*.16}" fill="#3a2440"/><path d="M${x} ${y-h}l${h*.2} ${h*.38}h-${h*.09}l${h*.2} ${h*.34}h-${h*.1}l${h*.17} ${h*.28}h-${h*.76}l${h*.17}-${h*.28}h-${h*.1}l${h*.2}-${h*.34}h-${h*.09}Z" fill="${c}"/>`;
const tree=(x,y,s,c,c2,t='#6b3f2d')=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-4 0C-3 -16 -2 -26 -3 -36h7c-1 10 0 20 2 36Z" fill="${t}"/><circle cx="0" cy="-50" r="22" fill="${c}"/><circle cx="-15" cy="-40" r="14" fill="${c}"/><circle cx="15" cy="-40" r="15" fill="${c}"/><circle cx="-5" cy="-56" r="12" fill="${c2}" opacity=".6"/></g>`;
const cloud=(x,y,s,o=.9,f='#fff')=>`<g transform="translate(${x},${y}) scale(${s})" opacity="${o}" fill="${f}"><ellipse rx="46" ry="15"/><circle cx="-18" cy="-11" r="18"/><circle cx="9" cy="-18" r="24"/><circle cx="31" cy="-6" r="14"/></g>`;
const house=(x,y,s,w='#F4E2C8',r='#C8503C',lit='#FFD873')=>`<g transform="translate(${x},${y}) scale(${s})"><rect x="-20" y="-26" width="40" height="26" fill="${w}"/><path d="M-26 -24L0 -48L26 -24Z" fill="${r}"/><rect x="10" y="-46" width="7" height="16" fill="${r}"/><rect x="-13" y="-18" width="10" height="10" rx="1.500" fill="${lit}"/><rect x="4" y="-17" width="9" height="17" rx="2" fill="#7a4b33"/></g>`;
const balloon=(x,y,s)=>{const bid='bc'+(++uid);return`<g transform="translate(${x},${y}) scale(${s})"><clipPath id="${bid}"><path d="M0 -60C40 -60 52 -26 44 0C36 24 14 38 10 48H-10C-14 38 -36 24 -44 0C-52 -26 -40 -60 0 -60Z"/></clipPath><g clip-path="url(#${bid})"><rect x="-60" y="-70" width="120" height="130" fill="#3FC9BC"/><path d="M-30 -60C-46 -10 -24 30 -8 50L8 50C24 30 46 -10 30 -60Z" fill="#4C7DF0"/><path d="M-16 -62C-24 -10 -12 30 -5 50H5C12 30 24 -10 16 -62Z" fill="#9A6BF5"/><path d="M-6 -62C-9 -10 -5 30 -2 50H2C5 30 9 -10 6 -62Z" fill="#F07FB5"/><ellipse cx="-24" cy="-30" rx="10" ry="22" fill="#fff" opacity=".22"/></g><path d="M-9 48L-6 62M9 48L6 62" stroke="#5b3a2a" stroke-width="1.500"/><rect x="-9" y="61" width="18" height="14" rx="3" fill="#A8683E"/></g>`};
const svg=b=>`<svg class="f" viewBox="0 0 384 854">${b}</svg>`;
const birds=(x,y,c='#3b2a55')=>[[0,0,1],[18,8,.8],[-14,10,.7]].map(([a,b,s])=>`<path d="M${x+a-7*s} ${y+b-3*s}q${4*s} -${3*s} ${7*s} ${3*s}q${3*s} -${6*s} ${7*s} -${3*s}" fill="none" stroke="${c}" stroke-width="1.800" stroke-linecap="round"/>`).join('');
const lantern=(x,y,c1,c2,t,m)=>`<line x1="${x}" y1="${y-60}" x2="${x}" y2="${y}" stroke="#2a1638" stroke-width="2.500"/><circle cx="${x}" cy="${y+44}" r="76" fill="${c1}" opacity=".4" filter="url(#gw)"/><rect x="${x-14}" y="${y-6}" width="28" height="9" rx="4" fill="#2a1638"/><rect x="${x-52}" y="${y}" width="104" height="88" rx="38" fill="url(#${c2})"/><rect x="${x-14}" y="${y+85}" width="28" height="8" rx="4" fill="#2a1638"/><text x="${x}" y="${y+44}" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="25" fill="#3a1a22">${t}</text><text x="${x}" y="${y+66}" text-anchor="middle" font-family="Outfit" font-size="16" fill="#3a1a22">${m}</text>`;
const card=(x,y,w,h,bg,fg,t,s,art)=>`<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:28px;overflow:hidden;background:${bg};color:${fg}"><svg class="f" viewBox="0 0 ${w} ${h}">${art}</svg><div class="a" style="left:17px;top:15px;right:12px;font-weight:700;font-size:25px;line-height:28px;letter-spacing:-.4px">${t}</div></div>`;
const T={
 M:{sky:['#7FA9EE','#C3B5EC','#F9C3CC','#FFDDB0'],rings:['#F9CBC9','#FCD5BE','#FFE2B5','#FFEFC9','#FFFAEA'],sx:128,sy:258,so:0,ao:0,co:.95,cl:'#FFFFFF',m1:'#A992CF',m2:'#8A76B8',m3:'#C7AFDC',m4:'#AB98CC',sn:'#FFF6F2',h1:'#8DB79A',pn:'#4F7F70',g:'#FFF4E4',fg:'#3A2350',sb:'#FFFFFF',sf:'#3A2350',pb:'#3A2350',pf:'#FFFFFF',gb:'#F59AAE',gf:'#40102C',kb:'#B7A6F2',kf:'#2A1C60',db:'#FFFFFF',df:'#3A2350',ob:'#F0765F',of:'#FFFFFF',bb:'#FFFFFF',bf:'#3A2350',hw:'#FFF3DC',hr:'#D9665A',fA:'#FFB39C',rA:['#FFC8B0','#FFDDB4','#FFF2D6','#F58FA8','#FFF2D6'],lA:['#F58FA8','#B58BE0','#FFF2D6']},
 D:{sky:['#39A0EC','#6DBDF3','#A9DDF9','#E2F5EA'],rings:['#66B9F2','#8CCEF6','#C2E8F8','#FFEBA0','#FFD24A'],sx:226,sy:176,so:0,ao:0,co:1,cl:'#FFFFFF',m1:'#7F9BD0',m2:'#6582BC',m3:'#A6BDE3',m4:'#8CA6D4',sn:'#FFFFFF',h1:'#7CC17E',pn:'#3C8456',g:'#F4FAEA',fg:'#14305A',sb:'#FFFFFF',sf:'#14305A',pb:'#14305A',pf:'#FFFFFF',gb:'#FF7A59',gf:'#FFFFFF',kb:'#2E7FE0',kf:'#FFFFFF',db:'#FFFFFF',df:'#14305A',ob:'#2E9F6B',of:'#FFFFFF',bb:'#FFFFFF',bf:'#14305A',hw:'#FFF3DC',hr:'#E0604A',fA:'#3FA9F0',rA:['#6CC0F6','#A9DEFA','#FFF3C4','#FFD24A','#F08A24'],lA:['#4FBF77','#2E9F6B','#FFE893']},
 S:{sky:['#57297F','#B8437C','#F2694A','#FFBE63'],rings:['#F9805A','#FF9A5C','#FFB968','#FFD683','#FFF0C4'],sx:226,sy:262,so:.55,ao:0,co:.45,cl:'#FFB9A0',m1:'#6A4A92',m2:'#4A3275',m3:'#8C5A9A',m4:'#6C4487',sn:'#FFD9CF',h1:'#46337E',pn:'#21174A',g:'#2B1B54',fg:'#FFFFFF',sb:'#FFF3E2',sf:'#2B1B54',pb:'#FFC24B',pf:'#2B1B54',gb:'#D83C62',gf:'#FFFFFF',kb:'#3B57D8',kf:'#FFFFFF',db:'#3D2A70',df:'#FFFFFF',ob:'#FFC24B',of:'#2B1B54',bb:'#2B1B54',bf:'#FFFFFF',hw:'#E9CFC0',hr:'#8E3B55',fA:'#F0532D',rA:['#FF8A5C','#FFC24B','#FFF0D0','#F0532D','#2B1B54'],lA:['#D83C62','#2B1B54','#FFC24B']},
 N:{sky:['#070A22','#141646','#262068','#4A3590'],rings:['#171A50','#20266A','#343E90','#6670C4','#FFF3D0'],sx:226,sy:176,so:1,ao:.85,co:.1,cl:'#8B93EA',m1:'#2D2D70',m2:'#212259',m3:'#3A3A86',m4:'#2C2C70',sn:'#B9C1F5',h1:'#1B1D50',pn:'#0C0E2C',g:'#0E1033',fg:'#FFFFFF',sb:'#23265F',sf:'#FFFFFF',pb:'#7BE0C3',pf:'#0E1033',gb:'#8E2F86',gf:'#FFFFFF',kb:'#2743B0',kf:'#FFFFFF',db:'#1D2058',df:'#FFFFFF',ob:'#7BE0C3',of:'#0E1033',bb:'#1D2058',bf:'#FFFFFF',hw:'#6B6AA8',hr:'#3A2A66',fA:'#252C80',rA:['#333C99','#4A56C0','#8B93EA','#FFF3D0','#2B2F7C'],lA:['#5A3FB5','#2A2470','#7BE0C3']}};

const hx=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)),mixc=(a,b,t)=>'#'+hx(a).map((v,i)=>Math.round(v+(hx(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
const mixP=(A,B,t)=>{const o={};for(const k in A)o[k]=Array.isArray(A[k])?A[k].map((v,i)=>mixc(v,B[k][i],t)):typeof A[k]==='number'?A[k]+(B[k]-A[k])*t:mixc(A[k],B[k],t);return o};
const starf=(x,y,r,f,o=1)=>`<path transform="translate(${x},${y}) scale(${r})" d="M0 -1C.12 -.2 .2 -.12 1 0C.2 .12 .12 .2 0 1C-.12 .2 -.2 .12 -1 0C-.2 -.12 -.12 -.2 0 -1Z" fill="${f}" opacity="${o}"/>`;
/* The three sparkles never touch a button or a line of words (13 Dec 2026: at sunset and night one sat on
   Review's back arrow, one beside the game's close button). While fillAt paints a page's sky, `room`
   knows where the page's buttons and words lie; a sparkle that would touch one moves to the nearest
   free spot of open sky (or, with none, isn't drawn). */
let room=null;
const sparks=(list,h)=>{const put=[];return list.map(([x,y,r])=>{if(room){const p=room(x,y,r,h,put);if(!p)return'';[x,y]=p;}put.push([x,y]);return starf(x,y,r,'#fff');}).join('')};
const stars=(n,h,o)=>{seed(77);return`<g opacity="${o}">`+[...Array(n)].map(()=>C(rr(0,384).toFixed(1),rr(0,h).toFixed(1),rr(.6,1.7).toFixed(1),'#fff',rr(.4,1).toFixed(2))).join('')+sparks([[48,150,8],[300,136,6],[86,236,5]],h)+'</g>'};
let uid=0;
const skyG=(P,h)=>{const id='k'+(++uid);return`<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="${h/854}">${P.sky.map((c,i)=>`<stop offset="${[0,.34,.7,1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>${bl('bz'+id,20)}</defs><rect width="384" height="854" fill="url(#${id})"/>`+stars(60,h*.8,P.so)+`<g opacity="${P.ao}" filter="url(#bz${id})"><path d="M-20 190C60 110 120 210 210 150S340 90 410 150V196C340 140 290 190 210 206S60 170 -20 244Z" fill="#35D6B2" opacity=".75"/><path d="M-20 236C80 180 150 250 240 196S350 170 410 200V230C340 200 290 236 240 246S80 220 -20 280Z" fill="#9A6BF5" opacity=".7"/></g>`};
const sun=(P,x,y,k=1)=>P.rings.map((c,i)=>C(x,y,[122,98,76,56,38][i]*k,c,[.4,.6,.75,.9,1][i])).join('');
const scene=P=>{const n=skyG(P,320)+sun(P,P.sx,P.sy)+cloud(52,178,.62,P.co,P.cl)+cloud(300,238,.5,P.co*.9,P.cl)+mt(-70,330,190,124,P.m3,P.m4,P.sn)+mt(246,330,220,146,P.m3,P.m4,P.sn)+mt(40,330,140,78,P.m1,P.m2,P.sn)+mt(188,330,150,96,P.m1,P.m2,P.sn)+balloon(92,196,.72)+hill(306,9,P.h1,.4);seed(12);
 return n+[...Array(10)].map((_,i)=>pine(6+i*42+rr(-8,8),311+rr(-3,5),rr(22,38),P.pn)).join('')+house(252,322,.72,P.hw,P.hr)+pine(292,326,44,P.pn)+pine(214,324,30,P.pn)+hill(330,9,P.g,2.2)};
  /* Every hour of the day (Design A, user's pick 12 Dec 2026, "The sky all the way down"):
     15 hand-picked key hours, blended minute by minute; the page's ground (g: top, middle,
     bottom), its ink and accent switch at the half hour between a dark and a light key hour,
     so text always stays readable. Copied from .lexicon-build/designs/look/hours.js. */
  const NAMES=['Midnight','Deep night','Deep night','Small hours','Before dawn','First light','Sunrise','Early morning','Morning','Morning','Late morning','Late morning','Noon','Afternoon','Afternoon','Afternoon','Late afternoon','Golden hour','Sunset','Dusk','Blue hour','Night','Night','Late night'];
  const MOON=['#121648','#1A205E','#2A3482','#5C66BC','#FFF3D0'];
  const AN={
   0:{sky:['#04061A','#0A0F36','#161A56','#2A2470'],rings:MOON,sx:210,sy:118,so:1,ao:1,co:.08,cl:'#8B93EA',m3:'#2E2E78',m4:'#222264',sn:'#A9B2EE',h1:'#151848',pn:'#080A24',g:['#141A52','#0E1240','#070922'],base:'#0B0E30',bl:['#1FBF9A','#6B4FD8','#2340B0'],acc:'#7BE0C3',ink:'#FFFFFF'},
   2:{sky:['#03041A','#090B2E','#141346','#251D5A'],rings:MOON,sx:300,sy:170,so:1,ao:.5,co:.05,cl:'#8B93EA',m3:'#2A2870',m4:'#1F1D5E',sn:'#A39DE6',h1:'#131241',pn:'#07071F',g:['#16133F','#0F0D31','#07061B'],base:'#0B0A28',bl:['#5A3FB5','#2A2470','#8E2F86'],acc:'#B5A6FF',ink:'#FFFFFF'},
   4:{sky:['#0B0E33','#1E1C55','#3D2D72','#6B4488'],rings:['#1E1C55','#2A2866','#3E3A82','#7A70B8','#F6EAD0'],sx:350,sy:250,so:.75,ao:.15,co:.15,cl:'#9C8FD0',m3:'#3C3480',m4:'#2E286C',sn:'#C2B4EA',h1:'#1F1A4E',pn:'#0D0B2A',g:['#221C55','#191544','#0E0C2C'],base:'#120F36',bl:['#6B4488','#3D2D72','#2743B0'],acc:'#C9B6FF',ink:'#FFFFFF'},
   5:{sky:['#1C1F5C','#4A3A8C','#A85E98','#F2A28A'],rings:['#C9708E','#DE878E','#F0A690','#FFC9A0','#FFE8C6'],sx:110,sy:336,so:.35,ao:0,co:.35,cl:'#E8A6BE',m3:'#6A4E9A',m4:'#54407F',sn:'#F4C6D6',h1:'#33285E',pn:'#1C1640',g:['#3B2D76','#2B2362','#1B1642'],base:'#1F1848',bl:['#F2A28A','#A85E98','#4A3A8C'],acc:'#FFB3A0',ink:'#FFFFFF'},
   6:{sky:['#7C76D0','#E59CC2','#FFB497','#FFDCA6'],rings:['#FFA98C','#FFBE95','#FFD3A0','#FFE6B8','#FFF8E6'],sx:104,sy:268,so:0,ao:0,co:.9,cl:'#FFEAF0',m3:'#D2A6D0',m4:'#B78DBC',sn:'#FFF1EE',h1:'#C28FB2',pn:'#6E4A80',g:['#FFE4D8','#FBD7E2','#ECCEF0'],base:'#FFF0EA',bl:['#FFB497','#F59AC0','#B8A4F2'],acc:'#C8456A',ink:'#3A2350'},
   7:{sky:['#7E8FDF','#D4A8D8','#FDBBB1','#FFDCAA'],rings:['#FCBAAA','#FDC9A9','#FFDAAA','#FFEAC0','#FFF9E8'],sx:0,sy:0,so:0,ao:0,co:.92,cl:'#FFF3F5',m3:'#CDABD6',m4:'#B193C4',sn:'#FFF4F0',h1:'#A8B894',pn:'#587A6E',g:['#FFEBDF','#FBE1EA','#EDDBF5'],base:'#FFF4EE',bl:['#FFBE9F','#F7A6C4','#B0B4F4'],acc:'#C8505E',ink:'#3A2350'},
   8:{sky:['#7FA9EE','#C3B5EC','#F9C3CC','#FFDDB0'],rings:['#F9CBC9','#FCD5BE','#FFE2B5','#FFEFC9','#FFFAEA'],sx:150,sy:222,so:0,ao:0,co:.95,cl:'#FFFFFF',m3:'#C7AFDC',m4:'#AB98CC',sn:'#FFF6F2',h1:'#8DB79A',pn:'#4F7F70',g:['#FFF3E6','#FBEBF1','#ECE8FB'],base:'#FFF8F1',bl:['#FFC8A8','#F9B3C8','#A9C4F5'],acc:'#C85A4E',ink:'#3A2350'},
   9:{sky:['#5BA0EC','#9CC0F0','#E0D6E8','#FFE6C4'],rings:['#F6D2C4','#FADCBE','#FFE8B8','#FFF2CC','#FFFBEA'],sx:0,sy:0,so:0,ao:0,co:.97,cl:'#FFFFFF',m3:'#BCB6E0',m4:'#A29ED0',sn:'#FFFAF6',h1:'#86BE92',pn:'#467F66',g:['#FFF2EA','#EEF0FB','#DFF2F2'],base:'#FBF7F6',bl:['#FFC8A8','#B8C4F6','#A7E8D4'],acc:'#B5527A',ink:'#2E2A55'},
 10:{sky:['#2FA3D8','#62C4E0','#A8E6E0','#EAF8DC'],rings:['#7CC8EC','#9CDAF0','#CDEFF2','#FFF2B4','#FFDA5A'],sx:190,sy:170,so:0,ao:0,co:1,cl:'#FFFFFF',m3:'#A9CBE0',m4:'#8DB4D0',sn:'#FFFFFF',h1:'#7CC98E',pn:'#3A8A5E',g:['#EAFAF5','#DCF5EE','#CDEFE7'],base:'#F2FCF8',bl:['#7FDCC8','#A7E8D4','#FFE7A8'],acc:'#11806F',ink:'#123C46'},
   12:{sky:['#39A0EC','#6DBDF3','#A9DDF9','#E2F5EA'],rings:['#66B9F2','#8CCEF6','#C2E8F8','#FFEBA0','#FFD24A'],sx:226,sy:136,so:0,ao:0,co:1,cl:'#FFFFFF',m3:'#A6BDE3',m4:'#8CA6D4',sn:'#FFFFFF',h1:'#7CC17E',pn:'#3C8456',g:['#E2F1FF','#D4E8FC','#CBE2FA'],base:'#EEF7FF',bl:['#5FB6F5','#7BB8F0','#FFE08A'],acc:'#1C6FC4',ink:'#14305A'},
 13:{sky:['#3B97E6','#72B9F0','#B0DCF6','#EDF1DA'],rings:['#6DB8F1','#92CDF5','#C5E7F7','#FFEAA0','#FFD04A'],sx:0,sy:0,so:0,ao:0,co:.97,cl:'#FFFFFF',m3:'#A8BCE1',m4:'#8EA4D2',sn:'#FFFFFF',h1:'#84C07A',pn:'#408250',g:['#DCEDFF','#E2EAF8','#F3EADF'],base:'#F3F8FD',bl:['#6FB8F2','#A9D2F6','#FFE6A6'],acc:'#1D6FC2',ink:'#18304F'},
   14:{sky:['#3D8FE2','#78B6EE','#B8DCF4','#F5EBC8'],rings:['#74B8F0','#98CCF4','#C8E6F6','#FFE9A0','#FFCF4A'],sx:272,sy:168,so:0,ao:0,co:.95,cl:'#FFFFFF',m3:'#A9BADF',m4:'#8FA2CF',sn:'#FFFFFF',h1:'#8DBF74',pn:'#45804A',g:['#EEF6FC','#F6F2E8','#FCECD4'],base:'#FAF8F2',bl:['#7FC0F2','#FFD98A','#FFB48A'],acc:'#1F6FC0',ink:'#1E2F4A'},
   16:{sky:['#4A84D4','#98B6E4','#F0D2A6','#FFCF86'],rings:['#F6C98A','#FFD596','#FFE2A6','#FFEFC2','#FFF9E6'],sx:306,sy:214,so:0,ao:0,co:.85,cl:'#FFF4E4',m3:'#B9B0D8',m4:'#9F95C6',sn:'#FFF6EA',h1:'#A8B76E',pn:'#516E3E',g:['#FFF4E0','#FFE9C9','#FFDDB6'],base:'#FFF7EA',bl:['#FFC873','#FF9F7A','#9DB8F0'],acc:'#C2641A',ink:'#4A2A12'},
   17:{sky:['#5A66C0','#D88FA0','#FF9E7A','#FFC48A'],rings:['#FF9A6A','#FFAA74','#FFBE88','#FFD6A8','#FFF0DC'],sx:298,sy:262,so:0,ao:0,co:.7,cl:'#FFD9CC',m3:'#C2849E',m4:'#A26886',sn:'#FFE2D8',h1:'#B9766E',pn:'#5E3442',g:['#FFD6C2','#FCB4A0','#F08E8C'],base:'#FFE3D6',bl:['#FF9A6A','#F27A84','#D866A0'],acc:'#B0304A',ink:'#4A1A22'},
   18:{sky:['#57297F','#B8437C','#F2694A','#FFBE63'],rings:['#F9805A','#FF9A5C','#FFB968','#FFD683','#FFF0C4'],sx:236,sy:300,so:.5,ao:0,co:.45,cl:'#FFB9A0',m3:'#8C5A9A',m4:'#6C4487',sn:'#FFD9CF',h1:'#46337E',pn:'#21174A',g:['#6A2A6C','#45205E','#2B1650'],base:'#2B1650',bl:['#F2694A','#D83C62','#7A2F7C'],acc:'#FFC24B',ink:'#FFFFFF'},
   19:{sky:['#2C2262','#5E3488','#B4588C','#EE8582'],rings:['#E0707E','#E8848A','#F09C96','#F8BCA8','#FFE0C8'],sx:190,sy:346,so:.35,ao:0,co:.3,cl:'#F0A0B8',m3:'#7A4A8E',m4:'#5E3A7A',sn:'#F4C8DA',h1:'#3A2668',pn:'#1E1440',g:['#4A2A7C','#33206A','#1E1446'],base:'#221648',bl:['#EE8582','#B4588C','#5E3488'],acc:'#FF9DBB',ink:'#FFFFFF'},
   20:{sky:['#0F1A52','#22388A','#4766B6','#9890D0'],rings:['#26357E','#304294','#4A5CB0','#8E9AD8','#FFF3D8'],sx:70,sy:236,so:.7,ao:0,co:.15,cl:'#9CB0EA',m3:'#3A4A96',m4:'#2E3C82',sn:'#B9C8F5',h1:'#1C2662',pn:'#0C1234',g:['#1F2C74','#172260','#0E1540'],base:'#0F1644',bl:['#4766B6','#8CCBFF','#6B4FD8'],acc:'#8CCBFF',ink:'#FFFFFF'},
   22:{sky:['#070A22','#141646','#262068','#4A3590'],rings:['#171A50','#20266A','#343E90','#6670C4','#FFF3D0'],sx:140,sy:140,so:1,ao:.85,co:.1,cl:'#8B93EA',m3:'#3A3A86',m4:'#2C2C70',sn:'#B9C1F5',h1:'#1B1D50',pn:'#0C0E2C',g:['#171B56','#101440','#0A0C2A'],base:'#0C0E30',bl:['#35D6B2','#9A6BF5','#252C80'],acc:'#7BE0C3',ink:'#FFFFFF'}};
  const SUNP={0:[342,122],1:[340,150],2:[322,196],3:[300,236],4:[280,266],5:[195,345],6:[192,292],7:[226,262],8:[262,240],9:[316,214],10:[340,170],11:[345,140],12:[340,122],13:[345,140],14:[340,170],15:[318,208],16:[290,236],17:[262,262],18:[220,296],19:[195,345],20:[195,300],21:[262,252],22:[318,200],23:[340,150]};
  const AK = Object.keys(AN).map(Number).sort((a, b) => a - b);
  const lum = (c) => { const v = hx(c).map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const darkG = (X) => lum(X.g[1]) < .2;
  // Settings › Sky "always" choices hold one hour: morning 8, afternoon 1 pm, sunset 6 pm, night 10 pm.
  const LOCK = { M: 8, D: 13, S: 18, N: 22 };
  // mode: the Sky setting, when Settings isn't loaded yet (the opening, before the app's scripts)
  const hourNow = (d = new Date(), fixed, mode) => { if (fixed) return d.getHours() + d.getMinutes() / 60; const m = mode || (typeof Settings !== "undefined" && Settings.skyMode ? Settings.skyMode() : "auto");
    return LOCK[m] != null ? LOCK[m] : d.getHours() + d.getMinutes() / 60; };
  function hour(d, fixed, mode) {
    const h = hourNow(d, fixed, mode), p = AK.filter((k) => k <= h).pop(), n = AK.find((k) => k > h) ?? 24, t = (h - p) / (n - p);
    const A = AN[p], B = AN[n % 24], P = mixP(A, B, t);
    if (darkG(A) !== darkG(B)) { const X = t < .5 ? A : B; P.g = X.g; P.ink = X.ink; P.acc = X.acc; }
    const f = Math.floor(h) % 24, u = h - Math.floor(h), s0 = SUNP[f], s1 = SUNP[(f + 1) % 24];
    P.sx = s0[0] + (s1[0] - s0[0]) * u; P.sy = s0[1] + (s1[1] - s0[1]) * u;
    P.dark = darkG(P); P.h = f; P.name = NAMES[f];
    P.icon = f >= 7 && f <= 16 ? "sun" : [5, 6, 17, 18, 19].includes(f) ? "rise" : "moon";
    const hb = mixc(P.sky[0], P.sky[1], .45), dk = P.dark ? "#1E1B3A" : P.ink;
    P.hInk = con(hb, "#FFFFFF") >= con(hb, dk) ? "#FFFFFF" : dk;      // the word over the sky
    return P;
  }
  // The word page's painted header: the hour's sky, sun or moon, clouds, two mountains, pines and
  // a hill in the page's own colour (the approved word page, coloured by the hour). Drawn 384 x 345,
  // sky continuing upward for taller headers; the caller lines up its bottom with the header's.
  const head = (P) => { seed(5); return `<rect y="-400" width="384" height="400" fill="${P.sky[0]}"/>` + skyG(P, 320) + sun(P, P.sx, P.sy, .62) + cloud(200, 84, .5, P.co, P.cl) + cloud(330, 232, .55, P.co * .9, P.cl)
    + mt(-40, 330, 200, 96, P.m3, P.m4, P.sn) + mt(230, 330, 220, 112, P.m3, P.m4, P.sn) + hill(306, 10, P.h1, 1)
    + [...Array(10)].map((_, i) => pine(6 + i * 42, 312 + rr(-4, 8), rr(20, 36), P.pn)).join("") + hill(334, 8, P.g[0], 3); };
  const ICON = { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', rise: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 5v4M5.6 10.6l1.6 1.6M18.4 10.6l-1.6 1.6"/>' };
  const rgba = (c, a) => `rgba(${hx(c).join(",")},${a})`;
  // Settings › Sky can hold one time; otherwise morning till noon, afternoon till 5, sunset till 7:30, then night.
  // The nearest of the four first skies (for the few colours a page keeps per sky: buttons, chips).
  const now = (d) => { const H = hour(d); return H.dark ? (H.h >= 17 && H.h < 21 ? "S" : "N") : H.h < 12 ? "M" : "D"; };
  const pal = (k) => T[k || now()];
  /* The hour's colours in the shape every painted page draws with (Sky.scene / Sky.game / Sky.paint):
     the sky, sun, mountains, hills and pines of the hour, the page's ground (g = top, gs = all three),
     its ink, and the nearest first sky's button colours. The scene's sun keeps the same path, lowered
     into the part of the sky the pages show. */
  function full(d) {
    const H = typeof d === "number" ? hour(new Date(2026, 0, 1, Math.floor(d), Math.round((d % 1) * 60)), true) : hour(d);
    const B = T[H.dark ? (H.h >= 17 && H.h < 21 ? "S" : "N") : H.h < 12 ? "M" : "D"];
    return { ...B, sky: H.sky, rings: H.rings, sx: H.sx, sy: 200 + (H.sy - 122) * 0.45, so: H.so, ao: H.ao, co: H.co, cl: H.cl,
      m3: H.m3, m4: H.m4, m1: mixc(H.m3, H.pn, 0.3), m2: mixc(H.m4, H.pn, 0.3), sn: H.sn, h1: H.h1, pn: H.pn,
      g: H.g[0], gs: H.g, fg: H.ink, acc: H.acc, dark: H.dark, h: H.h, name: H.name, icon: H.icon, hInk: H.hInk };
  }
  // A deep ground in the hour's own colour, for the side menu and the game (white tiles, a dark
  // keyboard): the hour's page colours at night, the sky's top colour taken down to dusk by day.
  const deep = (P) => P.dark ? P.gs[0] : mixc(P.sky[0], "#0C0A26", 0.62);

  // the whole scene as an <svg> filling its box (cut from the bottom like the mock-up's bands)
  const art = (P, shift = 0, h = 854) => `<svg class="sky-art" viewBox="0 ${shift} 384 ${h}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${scene(P)}</svg>`;
  /* Paint a page: the sky of the hour as a band on top (the mock-up's band(P, shift)),
     the page in the palette's ground colour, text in its ink. Light at morning and
     day, dark at sunset and night. The status bar strip turns solid once scrolled. */
  const rgb = (c) => hx(c).join(",");
  /* hill = how far below the top of the page's content the painted hill sits (the mock-up's
     hill line, y 330, minus its band shift and its 47px status bar). The band covers the
     status bar too, and the scene is scaled to the screen's width exactly like the mock-up. */
  /* The small strip under the clock (owner, 16 Dec 2026, as on Home and the word page; it replaced Top edge B's
     tall band): the hour's sky runs up behind the clock, a plain copy of the sky lies behind each scene, and
     the scene's shapes (hills, sun or moon, balloon, stars) melt in just under the strip, from top + 8 px to
     top + 18 px, as Home's picture does. Painted pages start right at the top again (EDGE 0: no allowance). */
  const EDGE = 0, FADE0 = 8, FADE1 = 18;
  const topPx = () => { const probe = document.createElement("div"); probe.style.cssText = "position:absolute;visibility:hidden;height:var(--top)";
    document.body.append(probe); const t = probe.offsetHeight; probe.remove(); return t; };
  // The scene `sc` in a box whose top is the screen's top: the plain sky behind it (carried on upward), the
  // scene over it fading in from top + FADE0 to top + FADE1. y0 = the scene's y at the box's top, s its scale.
  function edged(P, sc, y0, s, top) {
    const n = ++uid, a = (y0 + (top + FADE0) / s).toFixed(1), b = (y0 + (top + FADE1) / s).toFixed(1);
    const m = sc.match(/<linearGradient id="k\d+" x1="0" x2="0" y1="0" y2="([\d.]+)"/), gh = m ? +m[1] * 854 : 320;   // the scene's own sky's height (the game's is 250)
    return `<defs><linearGradient id="eb${n}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${gh.toFixed(1)}">${P.sky.map((c, i) => `<stop offset="${[0, .34, .7, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient>`
      + `<linearGradient id="ef${n}" gradientUnits="userSpaceOnUse" x1="0" y1="${a}" x2="0" y2="${b}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>`
      + `<mask id="em${n}" maskUnits="userSpaceOnUse" x="-100" y="-2000" width="584" height="4000"><rect x="-100" y="-2000" width="584" height="4000" fill="url(#ef${n})"/></mask></defs>`
      + `<rect x="-100" y="-2000" width="584" height="4000" fill="url(#eb${n})"/><g mask="url(#em${n})">${sc}</g>`;
  }
  // The page's band: the scene so its hill sits `hill` px below the top of the content (EDGE px lower than
  // before, as the page is), scaled to the screen's width exactly like the mock-up; the sky runs up behind the clock.
  // The app's width: on a computer the phone-shaped column (nav.css, "On a computer"), else the screen up to 640.
  function appW() { if (typeof Wide !== "undefined" && Wide.on) return Wide.pageW(); const a = document.getElementById("app"); return (matchMedia("(hover: hover) and (pointer: fine)").matches && a && a.clientWidth) || Math.min(innerWidth, 640); }
  function band(view, hill) {
    // (a bigger screen: one long landscape across the page, its hill at the same height; view._wide: the page's own touches, wide.js pano)
    if (typeof Wide !== "undefined" && Wide.on) { const o = view._wide || {}; view._pwFade = null; Wide.band(view.querySelector(".pw-band"), view._pwP || full(), topPx(), o); return; }
    const top = topPx(), s = appW() / 384, H = top + EDGE + hill + 18, y0 = 330 - (top + EDGE + hill) / s;
    const el = view.querySelector(".pw-band"), P = view._pwP || full();
    el.style.height = H + "px";
    el.innerHTML = `<svg viewBox="0 ${y0.toFixed(1)} 384 ${(H / s).toFixed(1)}" preserveAspectRatio="xMidYMin slice">${edged(P, view._pwEdit ? view._pwEdit(scene(P)) : scene(P), y0, s, top)}</svg>`;
    // the fade stays put under the clock while the page scrolls (paint's scroll watch moves it), so the
    // hills, the sun and the balloon melt into the sky as they rise, never passing through the strip crisp
    const g = el.querySelector('linearGradient[id^="ef"]');
    view._pwFade = g ? { g, a: y0 + (top + FADE0) / s, b: y0 + (top + FADE1) / s, s } : null;
    fadeAt(view);
  }
  function fadeAt(view) {
    const f = view._pwFade; if (!f) return;
    const d = Math.max(0, scrollY) / f.s;
    f.g.setAttribute("y1", (f.a + d).toFixed(1)); f.g.setAttribute("y2", (f.b + d).toFixed(1));
  }
  // The night game's own little scene (approved mock-up): sky, moon, two mountains, pines, ground.
  // o (optional): k the mountains' height, sx/sy where the sun (or moon) sits.
  const game = (P, o = {}) => { const k = o.k ?? 1, n = skyG(P, 250) + sun(P, o.sx ?? 300, o.sy ?? 112, .42) + mt(-50, 250, 190, 92 * k, P.m3, P.m4, P.sn) + mt(210, 250, 220, 110 * k, P.m3, P.m4, P.sn) + hill(232, 8, P.h1, .6);
    return n + [...Array(10)].map((_, i) => pine(8 + i * 42, 236 + rr(-3, 5), rr(18, 32), P.pn)).join("") + hill(252, 8, P.g, 2.2); };
  // Draw `draw(P)` in el so the scene's line `line` lands y px from el's top, scaled to width w.
  // (These skies sit at the top of the screen: the sky runs up behind the clock and the shapes melt in just under its strip.)
  function fillAt(el, P, y, w, draw = scene, line = 330) {
    if (typeof Wide !== "undefined" && Wide.on && w > 500) { Wide.draw(el, P, y + 14, { base: 14, balloon: false, homes: false }); return; }
    const s = w / 384, H = y + 14, y0 = line - y / s, top = topPx();
    el.style.height = H + "px";
    room = roomFor(el, s, y0, H, top);
    try { el.innerHTML = `<svg viewBox="0 ${y0.toFixed(1)} 384 ${(H / s).toFixed(1)}" preserveAspectRatio="xMidYMin slice">${edged(P, draw(P), y0, s, top)}</svg>`; }
    finally { room = null; }
  }
  // Where the sparkles may go in el's sky (scene units, y0 = the scene's line at el's top): clear by 8 px of
  // every button, pill, dot and line of words over it, below the strip under the clock (top + 8 + 4),
  // and apart from each other. Measured with offsets, so a page still sliding or rising in is measured where it
  // will come to rest.
  function roomFor(el, s, y0, H, top) {
    const host = el.parentElement;
    if (!host) return null;
    const at = (n) => { let x = 0, y = 0; for (let e = n; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
    const [ex, ey] = at(el), pad = 8 / s, boxes = [], wide = host.clientWidth * 0.6;
    for (const n of host.querySelectorAll("*")) {
      if (!(n instanceof HTMLElement) || el.contains(n) || !n.offsetWidth || !n.offsetHeight) continue;
      const [x, y] = at(n), t = y - ey;
      if (t > H || t + n.offsetHeight < 0) continue;
      const own = n.matches("button, a, input, [role=button], [aria-label]") || [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
        || (n.offsetWidth < wide && (() => { const cs = getComputedStyle(n); return cs.backgroundImage !== "none" || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor); })());
      if (!own) continue;
      boxes.push([(x - ex) / s - pad, y0 + t / s - pad, (x - ex + n.offsetWidth) / s + pad, y0 + (t + n.offsetHeight) / s + pad]);
    }
    const yTop = y0 + (top + FADE0 + 4) / s;
    return (x, y, r, h, put) => {
      const ok = (X, Y) => Y - r >= yTop && boxes.every(([l, t, rr, b]) => X + r <= l || X - r >= rr || Y + r <= t || Y - r >= b) && put.every(([a, c]) => Math.hypot(a - X, c - Y) > 40);
      if (ok(x, y)) return [x, y];
      let best = null, bd = Infinity;
      for (let Y = Math.max(yTop + r, r + 2); Y <= h - r; Y += 3) for (let X = r + 10; X <= 374 - r; X += 3) {
        const d = (X - x) ** 2 + (Y - y) ** 2;
        if (d < bd && ok(X, Y)) { bd = d; best = [+X.toFixed(1), +Y.toFixed(1)]; }
      }
      return best;
    };
  }
  function paint(view, shift, cls, opt = {}) {
    const P = full(), k = now(), dark = P.dark, root = document.documentElement;
    const hill = 330 - shift - 47;
    if (view.classList.contains("pwp")) {   // the page redrew itself: just put the sky back
      if (opt.band !== false && !view.querySelector(".pw-band")) { view.insertAdjacentHTML("afterbegin", `<div class="pw-band" aria-hidden="true"></div>`); band(view, hill); }
      return { k: view.dataset.pwk, P: view._pwP || full(), dark: view.classList.contains("pwp-dark") };
    }
    view.dataset.pwk = k; view._pwP = P; if (opt.edit) view._pwEdit = opt.edit;   // edit: the page's own touches to its scene (the Library's balloon…)
    view.classList.add("pwp", "pwp-" + k, dark ? "pwp-dark" : "pwp-light", ...(cls ? [cls] : []));
    const pg = (dark ? opt.dark : opt.light) || P.g;   // a page may keep its own ground (Review: cream by day, plum at night)
    view.dataset.top = pg;   // the page's color: Safari's bar, and the strip under the clock once the page scrolls
    for (const [n, v] of [["--pg", pg], ["--pg1", P.gs[1]], ["--pg2", P.gs[2]], ["--pacc", P.acc], ["--pfg", P.fg], ["--pfg-rgb", rgb(P.fg)], ["--psb", P.sb], ["--psf", P.sf], ["--pob", P.ob], ["--pof", P.of]]) view.style.setProperty(n, v);
    view.style.setProperty("--hill", (typeof Wide !== "undefined" && Wide.on ? (view._wide || {}).hill || Wide.hill : hill) + "px");
    // the bottom bar as on Home: liquid glass
    const G = glass(dark, P.fg, P.acc); for (const n in G) view.style.setProperty(n, G[n]);
    if (opt.band !== false) { view.insertAdjacentHTML("afterbegin", `<div class="pw-band" aria-hidden="true"></div>`); band(view, hill); }
    root.classList.add("pw-s"); root.style.setProperty("--pg", pg); root.dataset.pwg = dark ? P.g : "#FFFFFF"; root.dataset.pwd = dark ? "1" : "";
    root.classList.toggle("pw-band", opt.band !== false);   // a page with the sky band: its sky stays behind the clock while it scrolls (wordpaint.css)
    const up = () => { root.classList.toggle("pw-up", scrollY > 8); fadeAt(view); };
    addEventListener("scroll", up, { passive: true }); up();
    const prev = view.cleanup;
    view.cleanup = () => { removeEventListener("scroll", up); root.classList.remove("pw-s", "pw-up", "pw-band"); delete root.dataset.pwg; delete root.dataset.pwd; if (prev) prev(); };
    return { k, P, dark };
  }
  // The bottom bar's liquid glass (user's pick, 12 Dec 2026): clear glass by day with the hour's
  // ink, smoky glass at night, a bright rim, and the open page in a brighter drop of glass.
  function glass(dark, ink, acc) {
    return dark
      ? { "--g1": "rgba(255,255,255,.16)", "--g2": "rgba(255,255,255,.05)", "--gbr": "0.92", "--ghi": "rgba(255,255,255,.42)", "--glo": "rgba(255,255,255,.12)",
          "--gside": "rgba(255,255,255,.14)", "--grim": "rgba(255,255,255,.14)", "--pdocksh": "rgba(0,0,0,.45)", "--gsh2": "rgba(0,0,0,.25)",
          "--gon": "rgba(255,255,255,.20)", "--gacc": "#FFC24B", "--pdockink": "#FFFFFF" }
      : { "--g1": "rgba(255,255,255,.50)", "--g2": "rgba(255,255,255,.26)", "--gbr": "1.06", "--ghi": "rgba(255,255,255,.95)", "--glo": "rgba(255,255,255,.45)",
          "--gside": "rgba(255,255,255,.35)", "--grim": "rgba(255,255,255,.55)", "--pdocksh": rgba(ink, 0.16), "--gsh2": rgba(ink, 0.10),
          "--gon": "rgba(255,255,255,.72)", "--gacc": acc, "--pdockink": ink };
  }
  return { mt, pine, house, balloon, cloud, sun, C, T, now, pal, full, deep, glass, scene, game, art, lantern, svg, mixP, paint, fillAt, edged, EDGE, topPx, hour, head, ICON, rgba, mixc, lum, con, appW };
})();
