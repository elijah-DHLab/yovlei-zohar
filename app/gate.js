// gate.js - password screen. A deterrent only: the site is static, so a determined visitor can still read the files.
const SALT='yz-elijahlab-v1',ITER=150000,HASH='fa458467b8013efc5af341654ecf13f6f9f2b1c17585bba40794011f3bfdacf3',KEY='yz-auth';
const store=()=>sessionStorage.getItem(KEY)||localStorage.getItem(KEY);
export const authed=()=>store()===HASH;
async function digest(pw){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(SALT),iterations:ITER},k,256);return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
export function gate(onOpen){
 if(authed()){document.documentElement.classList.remove('locked');onOpen();return}
 document.documentElement.classList.add('locked');
 const st=document.createElement('style');st.textContent='html.locked body>*:not(#gate){display:none!important}#gate{position:fixed;inset:0;display:grid;place-items:center;background:#18243a;font:16px Arial,sans-serif;direction:rtl}#gate form{background:#fff;border-radius:10px;padding:28px 32px;width:min(92vw,360px);text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.4)}#gate h1{font:700 22px/1.3 "Noto Serif Hebrew",David,serif;margin:0 0 6px;color:#18243a}#gate p{margin:0 0 16px;color:#66736b;font-size:14px}#gate input[type=password]{width:100%;padding:10px;font-size:16px;border:1px solid #c9cfc6;border-radius:6px;box-sizing:border-box}#gate button{margin-top:12px;width:100%;padding:10px;font-size:16px;border:0;border-radius:6px;background:#17675e;color:#fff;cursor:pointer}#gate label{display:flex;gap:6px;align-items:center;justify-content:center;margin-top:10px;font-size:13px;color:#444}#gate .err{color:#b3261e;min-height:1.3em;margin-top:8px;font-size:14px}';document.head.appendChild(st);
 const g=document.createElement('div');g.id='gate';g.innerHTML='<form><h1>זהר שמות</h1><p>מהדורת פרופ\' רונית מרוז<br>הכניסה למורשים בלבד</p><input type="password" id="gatepw" placeholder="סיסמה" autocomplete="current-password" autofocus><label><input type="checkbox" id="gateremember"> זכור במכשיר זה</label><button type="submit">כניסה</button><div class="err" role="alert"></div></form>';document.body.appendChild(g);
 g.querySelector('form').onsubmit=async e=>{e.preventDefault();const err=g.querySelector('.err');err.textContent='';let h;try{h=await digest(g.querySelector('#gatepw').value)}catch{err.textContent='הדפדפן אינו תומך בבדיקת סיסמה (נדרש חיבור מאובטח).';return}
  if(h!==HASH){err.textContent='סיסמה שגויה';g.querySelector('#gatepw').select();return}
  (g.querySelector('#gateremember').checked?localStorage:sessionStorage).setItem(KEY,HASH);g.remove();document.documentElement.classList.remove('locked');onOpen()};
}
export function guardPage(home){if(!authed())location.replace(home)}
