"""Recover explicit Word runs, tabs, styles and introduction tables without changing v5 block identity.
Usage: python scripts/enrich-v6.py /path/to/converted-docx [more dirs]
"""
from pathlib import Path
from collections import defaultdict,Counter,deque
import json,sys,zipfile,re,unicodedata
from lxml import etree as E
R=Path(__file__).resolve().parents[1];D=R/'data'; W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'; J=lambda p:json.loads(p.read_text()); write=lambda p,o:p.write_text(json.dumps(o,ensure_ascii=False,separators=(',',':')))
files={p.stem:p for a in sys.argv[1:] for p in Path(a).glob('*.docx')}; idx=J(D/'index.json'); stats=Counter(); audit={}; lookup={}; settings={}
def key(s):return ''.join(c for c in unicodedata.normalize('NFKC',s) if not c.isspace() and c not in '\u200e\u200f\u202a\u202b\u202c\u202d\u202e')
def val(x,name):
 e=x.find(W+name) if x is not None else None
 return e.get(W+'val','true') if e is not None else None
def runs(p):
 out=[]
 for r in p.iter(W+'r'):
  rp=r.find(W+'rPr'); f={}
  for tags,k in [(('b','bCs'),'bold'),(('u',),'underline'),(('strike','dstrike'),'deletion')]:
   if any(val(rp,t) not in (None,'0','false','none','off') for t in tags):f[k]=True
  c=val(rp,'color'); h=val(rp,'highlight'); sh=rp.find(W+'shd') if rp is not None else None
  if c and re.fullmatch('[0-9A-Fa-f]{6}',c):f['textColor']=c.upper()
  if h and h!='none':f['sourceHighlight']=h
  if sh is not None and re.fullmatch('[0-9A-Fa-f]{6}',sh.get(W+'fill','')) and sh.get(W+'fill').upper()!='FFFFFF':f['backgroundColor']=sh.get(W+'fill').upper()
  for t in r:
   if t.tag==W+'t' and t.text:out.append({'text':t.text,**f})
   elif t.tag==W+'tab':out.append({'text':'\t',**f})
   elif t.tag in (W+'br',W+'cr'):out.append({'text':'\n',**f})
   elif t.tag==W+'footnoteReference':out.append({'text':'','wordFootnote':t.get(W+'id')})
 return out
def drop(ts,n):
 out=[]
 for t in ts:
  if 'wordFootnote'in t:out.append(t);continue
  v=t['text'];a=min(len(v),n);n-=a
  if v[a:]:out.append({**t,'text':v[a:]})
 return out
def signature(ts):return tuple((t['text'],tuple(sorted((k,v) for k,v in t.items() if k!='text' and k!='wordFootnote'))) for t in ts)
for stem,p in files.items():
 with zipfile.ZipFile(p) as z:
  root=E.fromstring(z.read('word/document.xml'))
  if not stem.startswith('SYNOPTIC'):
   def tx(c):return '\n'.join(''.join(x.text or '' for x in p.iter(W+'t')) for p in c.findall(W+'p')).strip()
   tables=[]
   for t in root.iter(W+'tbl'):
    tables.append([[tx(c) for c in r.findall(W+'tc')] for r in t.findall(W+'tr')])
   # Preserve the actual author diagram and table cells, including blanks.
   media=[x for x in z.namelist() if x.startswith('word/media/') and x.endswith('.png')]
   if media:(R/'app/assets/stemma-source.png').write_bytes(z.read(media[0]))
   paras=[''.join(x.text or '' for x in p.iter(W+'t')) for p in root.find(W+'body').findall(W+'p')]
   write(D/'v6-intro.json',{'source':stem+'.doc','paragraphs':paras,'tables':tables})
   continue
  default=720
  if 'word/settings.xml' in z.namelist():
   x=E.fromstring(z.read('word/settings.xml')).find(W+'defaultTabStop')
   if x is not None:default=int(x.get(W+'val','720'))
  settings[stem]=default; d=defaultdict(list)
  for i,p in enumerate(root.iter(W+'p')):
   ts=runs(p); s=''.join(t['text'] for t in ts); m=re.match(r'^\s*([0-9]{0,3}[A-Za-z]{1,3}[0-9]{0,3}(?:[a-z])?|[0-9]{1,3} +[A-Za-z]{1,3}|[0-9]{1,3}(?=\t))\s+',s)
   if not m:continue
   sig=re.sub(r'\s+','',m[1]).upper(); content=drop(ts,m.end()); k=key(''.join(t['text'] for t in content));
   if not k:continue
   pr=p.find(W+'pPr'); tabs=[]
   if pr is not None:
    for t in pr.findall(W+'tabs/'+W+'tab'):
     tabs.append({'pos':int(t.get(W+'pos','0')),'align':t.get(W+'val','left'),'leader':t.get(W+'leader','none')})
   d[(sig,k)].append({'runs':content,'paragraph':i+1,'tabs':tabs,'defaultTab':default,'prefix':s[:m.end()]})
  lookup[stem]=d
# Strictly map same witness and normalized text; no transfer where duplicate candidates disagree.
for u in idx['units']:
 p=D/u['file']; doc=J(p); us=Counter()
 for b in doc['alignmentBlocks']:
  stem=Path(b.get('sourceFile','')).stem; d=lookup.get(stem,{})
  for r in b['rows']:
   us['rows']+=1
   ts=r.get('tokens',[]); k=key(''.join(t['text'] for t in ts if not t.get('footnoteRef'))); sig=re.sub(r'\s+','',r.get('sourceSiglum',r['witness'])).upper(); cand=d.get((sig,k),[])
   if not k or not cand:us['unmatched']+=1;continue
   if len(cand)>1 and any(signature(c['runs'])!=signature(cand[0]['runs']) or c['tabs']!=cand[0]['tabs'] for c in cand[1:]):us['ambiguous']+=1;continue
   c=cand[0]; note=[t for t in ts if t.get('footnoteRef')]; refs=[t for t in c['runs'] if 'wordFootnote'in t]
   if len(note)!=len(refs):us['noteMismatch']+=1;continue
   # Preserve v5 literal text and verified notes; transfer direct style only if character identity agrees without normalization.
   chars=[(ch,{k:v for k,v in t.items() if k in ('textColor','backgroundColor','sourceHighlight','bold','underline','deletion')}) for t in c['runs'] for ch in t['text'] if not ch.isspace()]
   oldchars=[ch for t in ts if not t.get('footnoteRef') for ch in t['text'] if not ch.isspace()]
   if ''.join(ch for ch,_ in chars)==''.join(oldchars):
    new=[]; ii=0
    for t in ts:
     if t.get('footnoteRef'):new.append(t);continue
     for ch in t['text']:
      f={} if ch.isspace() else chars[ii][1]; ii+=not ch.isspace(); obj={k:v for k,v in t.items() if k not in ('text','textColor','backgroundColor','sourceHighlight','bold','underline','deletion')}; obj.update(f,text=ch)
      if new and not new[-1].get('footnoteRef') and {k:v for k,v in new[-1].items() if k!='text'}=={k:v for k,v in obj.items() if k!='text'}:new[-1]['text']+=ch
      else:new.append(obj)
    r['tokens']=new;r['sourceStyle']='word-direct';us['directStyle']+=1
   ni=iter(note); score=[]
   for t in c['runs']:
    score.append(next(ni) if 'wordFootnote'in t else t)
   r['sourceScore']={'runs':score,'paragraph':c['paragraph'],'candidateCount':len(cand),'tabs':c['tabs'],'defaultTab':c['defaultTab'],'prefix':c['prefix']};us['scoreMatched']+=1
  
 write(p,doc);audit[str(u['id'])]=dict(us);stats.update(us)
write(D/'v6-source-audit.json',{'totals':dict(stats),'units':audit,'convertedFiles':list(files),'defaultTabs':settings});print(dict(stats),flush=True)
