"""Rebuild row cycles from original .doc using antiword text and DocBook.
Usage: python scripts/reimport-v5.py /path/to/original-docs
Requires antiword and lxml. Keeps v4 dataset in data/v4-original for audit.
"""
from pathlib import Path
import re, sys, subprocess, json, collections, shutil, unicodedata
from lxml import etree as E
R=Path(__file__).resolve().parents[1]; D=R/'data'; src=Path(sys.argv[1]); old=D/'v4-original'; old.mkdir(exist_ok=True)
for n in ['index.json','units']:
 if not (old/n).exists():
  if (D/n).is_dir(): shutil.copytree(D/n,old/n)
  else: shutil.copy2(D/n,old/n)
idx=json.loads((old/'index.json').read_text()); U={u['id']:u for u in idx['units']}; files=sorted(src.glob('SYNOPTIC*.doc'),key=lambda p:int(re.search(r'SYNOPTIC (\d+)',p.name)[1])); report=collections.Counter(); anomalies=[]; sourceinfo=[]; new=collections.defaultdict(list); witnesses={w['siglum']:w for w in idx['witnesses']}; rawintro={}; heads=collections.defaultdict(list)
rowre=re.compile(r'^\s*([0-9]{0,3}[A-Za-z]{1,3}[0-9]{0,3}(?:[a-z])?|[0-9]{1,3} +[A-Za-z]{1,3}|[0-9]{1,3}(?=\t))\s+(.+)$'); sectionre=re.compile(r'^\s*(?:המשך\s*)?\[(?:המשך\s*)?([\d\s–\-]+[a-zA-Z]?\s*;[^\]]+|[א-ת]{1,5}|\d+)\](?:\s*(גרסה[^\n]*))?\s*$'); unitre=re.compile(r'^\s*יחידה\s+([א-ת]{1,3})(?=\s|\*|\(|$)'); note_re=re.compile(r'^\s*(?:[א-ת]\s*)?\[(\d+)\]\s*(.*)'); gem={c:v for c,v in zip('אבגדהוזחטיכלמנסעפצקרשת',[1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100,200,300,400])}
def key(s):return re.sub(r'\s+','',unicodedata.normalize('NFC',s or ''))
def canon(s):return re.sub(r'\s+','',s).upper()
def run(f,xml=False):return subprocess.check_output(['antiword']+(['-x','db'] if xml else ['-m','UTF-8.txt','-w','0'])+[str(f)],stderr=subprocess.DEVNULL).decode('utf-8','replace')
def tokens(el,refs,notes,roles=()):
 out=[]
 def add(t,roles):
  if t:out.append({'text':t,**({'bold':True} if 'bold' in roles else {}),**({'underline':True} if 'underline' in roles else {}),**({'deletion':True} if 'strikethrough' in roles else {}),**({'subscript':True} if 'subscript' in roles else {})})
 def walk(e,roles):
  if e.tag=='footnote':
   n=refs[e];out.append({'text':f'[fn:{n}]','footnoteRef':str(n),'footnoteText':notes.get(n,''),'isFootnoteMarker':True});return
  if e.tag=='emphasis':roles=(*roles,e.get('role',''))
  if e.tag=='subscript':roles=(*roles,'subscript')
  add(e.text,roles)
  for c in e:walk(c,roles);add(c.tail,roles)
 walk(el,roles);return out
def trim_prefix(ts,n):
 out=[];remain=n
 for t in ts:
  v=t['text']; cut=min(remain,len(v));remain-=cut;v=v[cut:]
  if v:out.append({**t,'text':v})
 return out
def display(ts):return ''.join('['+t['footnoteRef']+']' if t.get('footnoteRef') else t['text'] for t in ts)
def bare(ts):return ''.join(t['text'] for t in ts if not t.get('footnoteRef'))
def oldstyles(unit):
 d=collections.defaultdict(list)
 for b in json.loads((old/U[unit]['file']).read_text())['alignmentBlocks']:
  for r in b['rows']:
   ts=r.get('tokens',[]); k=key(bare(ts));
   if k:d[k].append((r['witness'],ts))
 return d
stylecache={};
def style_overlay(ts,oldrows,sig):
 # Only transfer colour/highlight when the entire reading text is an exact whitespace-insensitive match.
 k=key(bare(ts)); candidates=oldrows.get(k,[]); same=[x for x in candidates if x[0]==sig]; candidates=same or candidates
 if not candidates:return ts,False
 def colors(ots):
  arr=[]
  for t in ots:
   if t.get('footnoteRef'):continue
   flags={k:t[k] for k in ['textColor','backgroundColor','sourceHighlight'] if t.get(k)}
   arr.extend([flags for c in unicodedata.normalize('NFC',t['text']) if not c.isspace()])
  return arr
 c=colors(candidates[0][1]);
 if any(colors(x[1])!=c for x in candidates[1:]):return ts,False
 # Avoid offset ambiguities with combining sequences.
 if len(c)!=sum(1 for t in ts if not t.get('footnoteRef') for x in t['text'] if not x.isspace()):return ts,False
 out=[];i=0
 for t in ts:
  if t.get('footnoteRef'):out.append(t);continue
  for x in t['text']:
   flags=c[i] if i<len(c) and not x.isspace() else {};i+=not x.isspace(); z={**t,**flags,'text':x};
   if out and not out[-1].get('footnoteRef') and {k:v for k,v in out[-1].items() if k!='text'}=={k:v for k,v in z.items() if k!='text'}:out[-1]['text']+=x
   else:out.append(z)
 return out,True
for f in files:
 lines=run(f).splitlines(); firstnotes=next((i for i,l in enumerate(lines) if re.match(r'^\[1\]\s+\S',l) and i>len(lines)*.65),len(lines));notes={}; nn=None
 for l in lines[firstnotes:]:
  m=note_re.match(l)
  if m:nn=int(m[1]);notes[nn]=m[2]
  elif nn and l.strip():notes[nn]+='\n'+l.strip()
 root=E.fromstring(run(f,True).encode(),E.XMLParser(recover=True,resolve_entities=False)); refs={e:i+1 for i,e in enumerate(root.xpath('//footnote'))}; lookup=collections.defaultdict(collections.deque)
 for el in root.xpath('//para[not(ancestor::footnote)]'):
  ts=tokens(el,refs,notes); text=display(ts).strip(); m=rowre.match(text)
  if m:lookup[key(text)].append(ts)
 info={'file':f.name,'footnotesText':len(notes),'footnoteAnchors':len(refs),'rows':0,'xmlMatched':0,'colourMatched':0,'blocks':0,'sections':0}; u=None; sec=''; group=[]; seen=set(); blank=0; part=''; intro=[]; active=False
 def flush(reason):
  global group,seen
  if not group:return
  if u not in U:raise RuntimeError(f'Unmapped unit {u}')
  b={'alignmentIndex':len(new[u])+1,'sourceFile':f.name,'sourceSection':sec,'sourcePart':part,'sourceLine':group[0]['sourceLine'],'boundary':reason,'rows':group};new[u].append(b);info['blocks']+=1;group=[];seen=set()
 for ln,l in enumerate(lines[:firstnotes],1):
  line=l.strip(); h=unitre.match(line)
  if line.startswith('יחידה שלא נכללה במהדורה הביקורתית') and len(line)<90:h=True;target=331
  elif h and all(c in gem for c in h[1]) and sum(gem[c] for c in h[1]) in U:target=sum(gem[c] for c in h[1]);h=bool(re.match(r'^יחידה\s+[א-ת]{1,3}\s*(?:\*|\(|–|$)',line))
  else:h=False
  if h:
   flush('unit-heading');u=target;part=line;heads[u].append({'file':f.name,'line':ln,'heading':line});sec='';active=False;blank=0;continue
  if u is None:continue
  if m:=sectionre.match(line):
   flush('explicit-section');sec='['+m[1]+']'+(' '+m[2] if m[2] else '');info['sections']+=1;active=True;blank=0;continue
  if not line:blank+=1;continue
  if line.startswith('I עדי הנוסח') or line.startswith('II עדי הנוסח') or line.startswith('§') or line.startswith('עדי הנוסח') or line.startswith('כאן מתחיל') or line.startswith('עד כאן') or line.startswith('כאן מצטרפות'):
   flush('editorial-heading');anomalies.append({'file':f.name,'line':ln,'unit':u,'text':line,'type':'editorial heading'});blank=0
   if line.startswith('§') or line.startswith('עדי הנוסח') or 'עדי הנוסח' in line:active=False
   if line.startswith('§'):part=part.split(' | ')[0]+' | '+line;sec='' 
   continue
  m=rowre.match(l)
  if not m and active and re.fullmatch(r'[0-9]{0,3}[A-Za-z]{1,3}[0-9]{0,3}',line):
   sig=canon(line)
   if sig in seen:flush('repeated-siglum')
   if sig not in witnesses:witnesses[sig]={'siglum':sig,'kind':'manuscript','fullName':line,'family':'unclassified'}
   group.append({'witness':sig,'sourceSiglum':line,'sourceLine':ln,'sourceRaw':'','sourceStyle':'explicit-empty','tokens':[],'language':'unknown','isPlaceholder':True,'gapReason':'explicit-empty-row'});seen.add(sig);info['rows']+=1;blank=0;continue
  if not m or not re.search(r'[\u0590-\u05ff\uFB1D-\uFB4F\uFC00-\uFCFF\[\-–—{}.]',m[2]):
   if active and line and group:anomalies.append({'file':f.name,'line':ln,'unit':u,'text':line,'type':'non-row within source text'})
   blank=0;continue
  sig=canon(m[1]);
  # Tabular rows normally have tabs; allow a space-only row after explicit section or first tabular witness.
  if not active and '\t' not in l:continue
  active=True
  if sig in seen:flush('repeated-siglum')
  elif blank>=2 and group:flush('source-blank-lines')
  blank=0
  raw=m[2]; q=lookup.get(key(l)); ts=None
  if q:
   t=q.popleft(); full=display(t); # remove siglum and leading whitespace using actual XML text
   mm=rowre.match(full.strip())
   if mm:
    # Prefix length measured in display string before first footnote.
    ts=trim_prefix(t,len(full)-len(full.lstrip())+mm.start(2));
    # Normalize only extraction layout whitespace, not source symbols.
    if key(display(ts))!=key(raw):ts=None
  xmlok=ts is not None
  if ts is None:
   ts=[{'text':raw}];report['plainFallback']+=1
  else:info['xmlMatched']+=1
  if u not in stylecache:stylecache[u]=oldstyles(u)
  ts,ok=style_overlay(ts,stylecache[u],sig);info['colourMatched']+=ok
  # retain raw tabs separately for source inspection. Gap is explicit dash-only, not missing folio.
  content=re.sub(r'\[[^\]]*\]','',bare(ts));gap=not bool(re.search(r'[\u0590-\u05ff\uFB1D-\uFB4F\uFC00-\uFCFF]',content)) and bool(re.search(r'[-–—]{2,}',content));
  r={'witness':sig,'sourceSiglum':m[1],'sourceLine':ln,'sourceRaw':raw,'sourceStyle':'xml+verified-import-colour' if ok else 'xml-no-colour' if xmlok else 'plain','tokens':ts,'language':'unknown'}
  if gap:r.update(isPlaceholder=True,gapReason='placeholder-dash')
  group.append(r);seen.add(sig);info['rows']+=1
  if sig not in witnesses:witnesses[sig]={'siglum':sig,'kind':'manuscript','fullName':m[1],'family':'unclassified','sourceIdentity':'literal source siglum; requires catalogue reconciliation'}
 flush('end-file');sourceinfo.append(info);print(info,flush=True)
# Never silently replace missing units; fail if extraction incomplete.
assert set(new)==set(U),(set(U)-set(new),set(new)-set(U))
# Simple digit-letter inversion in RTL is documented in the earlier catalogue. Only fold
# when both source forms share a key with a real catalogue description, and never co-occur.
actual={r['witness'] for bs in new.values() for b in bs for r in b['rows']}
def aliaskey(s):
 m=re.fullmatch(r'(\d+)([A-Z]+)',s);return m[2]+m[1] if m else s
buckets=collections.defaultdict(list)
for s in actual:buckets[aliaskey(s)].append(s)
conflicts=set()
for bs in new.values():
 for b in bs:
  cnt=collections.Counter(aliaskey(r['witness']) for r in b['rows']);conflicts.update(k for k,n in cnt.items() if n>1)
aliases={}
for k,forms in buckets.items():
 if k in conflicts or len(forms)<2:continue
 candidates=[witnesses.get(x,{}) for x in forms+[k]]
 good=[x for x in candidates if x.get('fullName') and x.get('fullName').upper()!=x.get('siglum','').upper()]
 if not good:continue
 for x in forms:
  if x!=k:aliases[x]=k
 chosen=max(good,key=lambda x:len(x['fullName']));witnesses[k]={**chosen,'siglum':k,'sourceAliases':sorted(forms)}
for bs in new.values():
 for b in bs:
  for r in b['rows']:r['witness']=aliases.get(r['witness'],r['witness'])
report['rtlAliases']=len(aliases)
for u in idx['units']:
 bs=new[u['id']]; assert all(len(b['rows'])==len({r['witness'] for r in b['rows']}) for b in bs)
 u['blockCount']=len(bs);u['sourceHeadings']=heads[u['id']];u['witnessesUsed']=list(dict.fromkeys(r['witness'] for b in bs for r in b['rows']));(D/u['file']).write_text(json.dumps({'alignmentBlocks':bs},ensure_ascii=False,separators=(',',':')))
idx['witnesses']=[witnesses[s] for s in sorted({r['witness'] for bs in new.values() for b in bs for r in b['rows']})];idx['edition']['sourceRevision']='v5: source row cycles; literal sigla; no heuristic merging of successive blocks';(D/'index.json').write_text(json.dumps(idx,ensure_ascii=False,separators=(',',':')))
report.update(rows=sum(x['rows'] for x in sourceinfo),blocks=sum(x['blocks'] for x in sourceinfo),sections=sum(x['sections'] for x in sourceinfo),xmlMatched=sum(x['xmlMatched'] for x in sourceinfo),colourMatched=sum(x['colourMatched'] for x in sourceinfo),notes=sum(x['footnotesText'] for x in sourceinfo));
(D/'v5-source-audit.json').write_text(json.dumps({'counts':dict(report),'files':sourceinfo,'aliases':aliases,'anomalies':anomalies,'method':'Original binary Word, antiword plain and DocBook, literal labels, repeat/blank/section boundaries, exact whole-row colour transfer only.'},ensure_ascii=False,indent=2));print(report, 'anomalies',len(anomalies))
