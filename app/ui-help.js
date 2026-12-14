// ui-help.js - small "i" explanations and the full-verse popover (text from Sefaria).
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEGEND=`<div class="legend-list">
<p><span class="lineMark">|</span> סוף שורה בכתב היד</p>
<p><span class="padMark">———</span> לעד הזה אין כאן טקסט ולעדים אחרים יש. אורך הקו ליישור בלבד</p>
<p><span class="sourceUnderline">מילה</span> קריאה של מיעוט בטור (קו תחתון במקור). אינה דירוג של עדיפות</p>
<p><del>מילה</del> מחיקה של הסופר</p>
<p><span class="pageMark">[מ ב ע"א]</span> מעבר דף או טור (אדום במקור)</p>
<p><span class="supMark">[מילה]</span> תוספת של המהדירה</p>
<p><span class="unclearMark">{מילה}</span> טקסט קשה לקריאה</p>
<p><span class="angleMark">&lt;מילה&gt;</span> כתוב בין השיטין או בשוליים</p>
<p><span class="fillerMark">א^</span> אות ריפוד בסוף שורה</p>
<p><span class="editorMark">הערה</span> הערת סופר (רקע צהוב)</p>
<p><span class="bibMark">[שמ' א א]</span> מראה מקום במקרא. מעבר עכבר מציג את הפסוק</p>
<p>ﱟ ¨ ˜ סימן קיצור בתוך מילה, במקום גרשיים</p></div>`;
const HELP={
 modes:['אופן הקריאה','<b>רציפה</b> – כל נוסח כטקסט קריא ברצף.<br><b>סינופטית</b> – הנוסחים זה לצד זה, בלוק מול בלוק.<br><b>מילים</b> – יישור מילה מול מילה בין שני נוסחים פתוחים.<br><b>פרטיטורה</b> – כל עד בשורת המקור שלו כפי שב-Word, עם הרווחים והטאבים.'],
 layers:['שכבות וסימנים','מדליקים ומכבים כל סוג של סימון מקור (דפים, הערות, קו תחתון, מקפים ועוד). כיבוי שכבה אינו מוחק את הקריאה.'+LEGEND,'signs'],
 marks:['מה הסימנים בטקסט?',LEGEND,'signs'],
 addcol:['הוספת נוסח','מוסיף עד נוסח כטור נוסף, כדי לקרוא ולהשוות אותו מול הנוסחים הפתוחים.'],
 jump:['סעיף / בלוק','קפיצה לפסקה מיושרת. הבלוק הוא קבוצת השורות המקבילות של כל העדים.'],
 spaces:['מרחבי עבודה','<b>קריאה והשוואה</b> – הטקסט עצמו.<br><b>מעבדת מחקר</b> – חיפושים וכלים על המילים.<br><b>מעבדה פילולוגית</b> – סדר, דפים, הפניות והערות.<br><b>מבנה ומסירה</b> – חטיבות, גרסאות ומצאי העדים.<br><b>ניתוח מתקדם</b> – משפחות, עדים, סינופסיס מלא ושינויי סדר.'],
 col:['כפתורי הטור','<b>אפרטוס</b> – חילופי הנוסח בכל פסקה מול העדים שנבחרו.<br><b>עדים להשוואה</b> – בחירת העדים והרמה (מדויק, בלי ניקוד, כתיב מקורב).<br><b>ייצוא טקסט</b> – הטור כקובץ טקסט.<br><b>סדר קריאה</b> – סידור מוצע על ידך (השערה, לא סדר מאומת של כתב היד).<br><b>הזז / הסר</b> – מיקום הטור.']
};
let pop;
const mk=(id)=>{let e=document.createElement('div');e.id=id;e.className='uipop';e.hidden=true;e.setAttribute('role','dialog');document.body.appendChild(e);return e};
function place(el,t){el.hidden=false;const r=t.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;let x=Math.min(Math.max(8,r.left+r.width/2-w/2),innerWidth-w-8),y=r.bottom+8;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-8);el.style.left=x+'px';el.style.top=y+'px'}
function hide(){document.querySelectorAll('.uipop').forEach(e=>e.hidden=true);help=null}
let help=null;
function showHelp(btn){if(help===btn){hide();return}hide();help=btn;const [t,h,info]=HELP[btn.dataset.help]||[];if(!t)return;pop??=mk('helpPop');pop.innerHTML=`<strong>${esc(t)}</strong><div>${h}</div>${info?`<button data-info="${info}" class="linklike">למקראה המלאה ←</button>`:''}`;place(pop,btn)}
const verses=new Map();
function verse(ref){if(!verses.has(ref)){const m=ref.match(/^(.*) (\d+):(\d+)$/);const api=m?`${m[1].replace(/ /g,'_')}.${m[2]}.${m[3]}`:ref;const p=fetch('https://www.sefaria.org/api/texts/'+encodeURIComponent(api)+'?context=0&commentary=0&pad=0&wrapLinks=0').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>{let he=j.he;if(Array.isArray(he))he=he.flat(3).join(' ');he=new DOMParser().parseFromString(String(he||''),'text/html').body.textContent.replace(/\s+/g,' ').trim();if(!he)throw Error('empty');return {he,heRef:j.heRef||ref}});verses.set(ref,p);p.catch(()=>verses.delete(ref))}return verses.get(ref)}
let vtimer,vfor=null,vpop;
async function showVerse(a){const ref=a.dataset.ref;if(!ref)return;if(vfor===a&&!vpop.hidden)return;hide();vfor=a;if(!vpop){vpop=mk('versePop');vpop.onmouseleave=()=>{vtimer=setTimeout(()=>vpop.hidden=true,300)};vpop.onmouseenter=()=>clearTimeout(vtimer)}const link=`<a href="https://www.sefaria.org/${encodeURIComponent(ref.replace(/ /g,'_'))}" target="_blank" rel="noopener">פתיחה בספריא ↗</a>`;vpop.innerHTML=`<strong>${esc(a.textContent.replace(/[\[\]]/g,''))}</strong><div class="verse">טוען את הפסוק…</div>${link}`;place(vpop,a);try{const v=await verse(ref);if(vfor!==a)return;vpop.innerHTML=`<strong>${esc(v.heRef)}</strong><div class="verse">${esc(v.he)}</div>${link}<small>מקור הטקסט: ספריא</small>`}catch{if(vfor!==a)return;vpop.innerHTML=`<strong>${esc(ref)}</strong><div class="verse muted">לא ניתן לטעון את הפסוק (נדרש חיבור לאינטרנט).</div>${link}`}place(vpop,a)}
document.addEventListener('click',e=>{const i=e.target.closest('.ibtn');if(i){e.preventDefault();showHelp(i);return}const a=e.target.closest('.bibMark[data-ref]');if(a){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();clearTimeout(vtimer);if(vfor===a&&!vpop.hidden)hide();else showVerse(a);return}if(e.target.closest('.uipop')){if(e.target.closest('[data-info]'))hide();return}hide()});
document.addEventListener('mouseover',e=>{const a=e.target.closest?.('.bibMark[data-ref]');if(a&&matchMedia('(hover:hover)').matches){clearTimeout(vtimer);vtimer=setTimeout(()=>showVerse(a),220)}});
document.addEventListener('mouseout',e=>{const a=e.target.closest?.('.bibMark[data-ref]');if(a){clearTimeout(vtimer);vtimer=setTimeout(()=>{if(!vpop?.matches(':hover'))vpop&&(vpop.hidden=true)},350)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
