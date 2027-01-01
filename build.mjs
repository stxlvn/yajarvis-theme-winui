// node build.mjs → theme.json и theme.css в корне (тёмная, их читает каталог панели)
// и dist/: jarvis-theme.zip (тёмная) и winui-light.zip (светлая) для релиза. С «local» — без ссылок на снимки из репозитория.
import fs from "node:fs"; import zlib from "node:zlib";
const read=f=>fs.readFileSync(new URL(f,import.meta.url),"utf8");
const pal=JSON.parse(read("src/palette.json")), icons=JSON.parse(read("src/icons.json")), src=read("src/theme.css")+read("src/settings.css")+read("src/player.css");
// Вес двух id: правила темы сильнее правил панели без !important, а между собой спорят по обычным законам.
const UP=":not(#m#m)";
const split=(s,by)=>{const out=[];let d=0,q="",cur="";for(const c of s){if(q){if(c===q)q=""}else if(c==='"'||c==="'")q=c;else if("([".includes(c))d++;else if(")]".includes(c))d--;if(!d&&!q&&c===by){out.push(cur);cur=""}else cur+=c}out.push(cur);return out.map(x=>x.trim()).filter(Boolean)};
function rules(css){const out=[];let i=0;while(i<css.length){const b=css.indexOf("{",i);if(b<0)break;let d=1,j=b+1;for(;d&&j<css.length;j++){if(css[j]==="{")d++;else if(css[j]==="}")d--}if(d)throw new Error("Нет закрывающей скобки: "+css.slice(i,i+80));out.push([css.slice(i,b).trim(),css.slice(b+1,j-1).trim()]);i=j}return out}
const emit=css=>rules(css).map(([head,body])=>/^@(media|supports|container)/.test(head)?`${head}{${emit(body)}}`:head.startsWith("@")?`${head}{${body.replace(/\s+/g," ")}}`
  :`${split(head,",").map(s=>s.startsWith("&")?"html"+UP+s.slice(1):UP+" "+s).join(",")}{${split(body,";").map(x=>x.replace(/\s+/g," ").replace(/^([\w-]+)\s*:\s*/,"$1:")).join(";")}}`).join("\n");
const {name,author,icons:set}=icons;
function crc(b){let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0}
function zip(files){const parts=[],dir=[];let at=0;for(const [n,t] of files){const nb=Buffer.from(n),raw=Buffer.from(t),data=zlib.deflateRawSync(raw,{level:9}),h=Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt32LE(0x5c9f0000,10);h.writeUInt32LE(crc(raw),14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(nb.length,26);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);h.copy(c,6,4,30);c.writeUInt32LE(at,42);dir.push(c,nb);parts.push(h,nb,data);at+=30+nb.length+data.length}
  const d=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...parts,d,e])}
// Свои SVG в CSS темы запрещены, поэтому шеврон, галочку и динамик рисуем маленькими PNG: f(x,y) — закрашена ли точка.
function png(w,h,k,hex,f){const W=w*k,H=h*k,rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),raw=Buffer.alloc((W*4+1)*H),q=[.125,.375,.625,.875];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0;for(const sy of q)for(const sx of q)if(f((x+sx)/k,(y+sy)/k))a++;const o=y*(W*4+1)+1+x*4;raw[o]=rgb[0];raw[o+1]=rgb[1];raw[o+2]=rgb[2];raw[o+3]=Math.round(a*255/16)}
  const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(8+d.length+4);o.writeUInt32BE(d.length);b.copy(o,4);o.writeUInt32BE(crc(b),8+d.length);return o},ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=6;
  return "url(data:image/png;base64,"+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch("IHDR",ih),ch("IDAT",zlib.deflateSync(raw,{level:9})),ch("IEND",Buffer.alloc(0))]).toString("base64")+")"}
const seg=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-ax-t*dx,y-ay-t*dy)};
const chevron=hex=>png(12,12,3,hex,(x,y)=>Math.min(seg(x,y,2,4.2,6,8.2),seg(x,y,6,8.2,10,4.2))<=.55);
const tick=hex=>png(12,12,3,hex,(x,y)=>Math.min(seg(x,y,2.2,6.4,4.8,9),seg(x,y,4.8,9,9.8,3.4))<=.6);
const volume=png(20,20,3,"#000000",(x,y)=>x>=3&&x<=11&&(x<=6?y>=7.5&&y<=12.5:Math.abs(y-10)<=2.5+(x-6)*.9)&&!(x>=4&&x<=10&&(x<=6.5?y>=8.5&&y<=11.5:Math.abs(y-10)<=1.3+(x-6)*.9))||x>=12.5&&Math.abs(Math.hypot(x-9.5,y-10)-4.6)<=.55);
const SHOTS=scheme=>["home","player","settings","voices","phone"].map(n=>`https://raw.githubusercontent.com/stxlvn/yajarvis-theme-winui/main/screenshots/${scheme}-${n}.png`);
// Шрифт лежит в архиве темы: панель хранит его на колонке, Google Fonts не нужен.
const font=JSON.stringify({name:"Open Sans",faces:[{weight:"400 600",data:fs.readFileSync(new URL("src/open-sans.woff2",import.meta.url)).toString("base64")}]});
export const out={};
for(const scheme of ["dark","light"]){const c=pal[scheme],title=scheme==="dark"?"WinUI, тёмная":"WinUI, светлая",id="winui-"+scheme,ink=c.t1solid||c.t1;
  const vars={"--bg0":c.base,"--bg":c.layer,"--card":c.card,"--side-bg":c.base,"--chat-bg":c.card,"--soft":c.card,"--raise":c.raise,"--raise2":c.raise2,
    "--fg":ink,"--fg2":c.t2solid,"--fg3":c.t2solid,"--ink2":ink,"--line":c.line,"--line2":c.line,"--line3":c.line3,"--soft-line":c.line,
    "--acc":c.acc,"--on-acc":c.onacc,"--acc-ink":c.acc,"--acc-soft":scheme==="dark"?"#2f4b5a":"#d6e6f5","--ok":c.ok,"--ok-soft":c.okb,"--warn":c.warn,"--bad":c.bad,"--bad-soft":c.badb,"--bg-glow":"rgb(0 0 0 / 0)","--radius":"8px"};
  // Акцент и фон берём из палитры панели: сменили их в редакторе — тема идёт за ними.
  const link={acc:"--acc",onacc:"--on-acc",base:"--bg0",layer:"--bg",ok:"--ok",okb:"--ok-soft",warn:"--warn",bad:"--bad",badb:"--bad-soft"};
  const roles=Object.entries(c).filter(([k])=>src.includes(`var(--w-${k})`)||Object.values(c).some(v=>v.includes(`var(--w-${k})`))).map(([k,v])=>`--w-${k}:${link[k]?`var(${link[k]})`:v}`).join(";");
  const css=(`&{${roles};--w-chev:${chevron(scheme==="dark"?"#cfcfcf":"#5c5c5c")};--w-tick:${tick(c.onacc)};--w-vol:${volume}}\n`+src).replace(/\/\*[\s\S]*?\*\//g,"");
  const body=emit(css).replace(/font-variation-settings:"wght" (\d+)/g,"--w:$1").replace("--WGHT:0",'font-weight:var(--w);font-variation-settings:"wght" var(--w);letter-spacing:0').replace(/\[class\*="([\w-]+)"\]/g,"[class*=$1]").replaceAll("transparent","#0000");
  const head=`/* ${title}. Собрано из src/: github.com/stxlvn/yajarvis-theme-winui. Значения из WinUI (Microsoft, MIT), значки Fluent UI System Icons (Microsoft, MIT). */\n`;
  const theme={id,name:title,author:"stxlvn",scheme,vars,backdrop_blur:0,bg_opacity:0.28,font:"Open Sans",...(process.argv.includes("local")?{}:{screenshots:SHOTS(scheme)}),style:{controls_radius:5,border:1,shadow:"none",buttons:"flat",background:"plain"}};
  const full=head+body; if(Buffer.byteLength(full)>65536) throw new Error("CSS больше 64 КБ: "+Buffer.byteLength(full)); if(full.includes("\\")) throw new Error("В CSS есть обратная черта");
  const files=[["theme.json",JSON.stringify(theme,null,2)],["theme.css",full],["icons.json",JSON.stringify({name,author,icons:set})],["font.json",font]];
  const file=new URL(scheme==="dark"?"dist/jarvis-theme.zip":"dist/winui-light.zip",import.meta.url);fs.mkdirSync(new URL("dist/",import.meta.url),{recursive:true});fs.writeFileSync(file,zip(files));
  if(scheme==="dark") for(const [n,t] of files.slice(0,2)) fs.writeFileSync(new URL(n,import.meta.url),t.trimEnd()+"\n");
  out[scheme]={theme,css:full}; console.log(id,"css",Buffer.byteLength(full),"zip",fs.statSync(file).size);
}
