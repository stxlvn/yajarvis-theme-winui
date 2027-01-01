// Берёт рисунки Fluent UI System Icons (Microsoft, MIT) и кладёт их в src/icons.json: node src/fetch-icons.mjs
// «имя» — контур, «имя+» — заливка, «имя=» — контур и скрытая заливка для выбранного, «имя*» — двойная галочка.
import fs from "node:fs";
const at=f=>new URL(f,import.meta.url), map=JSON.parse(fs.readFileSync(at("icons-map.json"),"utf8"));
const want={}, ask=new Set();
for(const [icon,raw] of Object.entries(map)){ const n=raw.replace(/[+=*]$/,""), line=n+"-20-regular", fill=n+"-20-filled";
  want[icon]=/\+$/.test(raw)?[fill]:/=$/.test(raw)?[line,fill]:[line]; want[icon].double=/\*$/.test(raw); want[icon].forEach(x=>ask.add(x)); }
const got={}, list=[...ask];
for(let i=0;i<list.length;i+=60){ const part=list.slice(i,i+60), r=await(await fetch("https://api.iconify.design/fluent.json?icons="+part.join(","))).json();
  const get=n=>r.icons[n]?.body??(r.aliases?.[n]?get(r.aliases[n].parent):undefined); for(const n of part) got[n]=get(n); }
const shift=(b,dx)=>b.replace(/ d="M(-?[\d.]+)/,(_,x)=>` d="M${+(+x+dx).toFixed(3)}`), icons={};
for(const [icon,n] of Object.entries(want)){ let d=n.map(x=>{const b=got[x]; if(!b) console.log("пусто",icon,x); return (b||"").replaceAll(' fill="currentColor"',"")});
  if(n.double){ if(/d="M[^"]*[MLHVCSQTA]/.test(d[0].replace(/d="M/,'d="'))) console.log("у галочки есть абсолютные команды",d[0]); d=[shift(d[0],-3.2)+shift(d[0],2.2)]; }
  icons[icon]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">${d[0]}${d[1]?d[1].replace("<path",'<path opacity="0"'):""}</svg>`; }
fs.writeFileSync(at("icons.json"),JSON.stringify({name:"Fluent UI System Icons",author:"Microsoft",icons},null,1)); console.log(Object.keys(icons).length,"значков",fs.statSync(at("icons.json")).size,"байт");
