from pathlib import Path
import json,re,collections
R=Path(__file__).resolve().parents[1];D=R/'data'; idx=json.loads((D/'index.json').read_text()); divs=[('A',1,45),('I',46,66),('B',67,95),('C',96,174),('D',175,256),('II',257,308),('III',309,348),('IV',349,392),('V',393,470)]
def section(s):
 m=re.match(r'^\[\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*;',s or '') or re.match(r'^\[\s*(\d+)\s*\]$',s or '')
 if not m:return None
 return (int(m[1]),int(m[2] or m[1]) if m.lastindex>1 else int(m[1]))
res={k:{'total':0,'units':{},'witnesses':{}} for k,_,_ in divs};unknown=0
for i,u in enumerate(idx['units']):
 d=json.loads((D/u['file']).read_text())
 for bi,b in enumerate(d['alignmentBlocks']):
  n=section(b.get('sourceSection')); div=next((k for k,a,z in divs if n and a<=n[0]<=n[1]<=z),None)
  if not div:unknown+=1;continue
  x=res[div];x['total']+=1;x['units'].setdefault(str(i),bi)
  for r in b['rows']:
   if r.get('isPlaceholder'):continue
   w=x['witnesses'].setdefault(r['witness'],{'present':0,'units':{},'anchor':[i,bi],'sections':[]});w['present']+=1;w['units'].setdefault(str(i),bi);w['sections'].append(b.get('sourceSection'))
for d in res.values():
 for x in d['witnesses'].values():x['sections']=list(dict.fromkeys(x['sections']))
model={'source':'רונית מרוז, יובלי זוהר, מבוא סעיפים א–ד','method':'sourceSection ranges only, no manuscript-order inference','unknownBlocks':unknown,'divisions':res,'familyClaims':[{'id':'early','label':'המשפחה הביבליוגרפית הקדומה','generation':1,'witnesses':['V5','P2'],'source':'ד, טבלה 1'},{'id':'foundation','label':'משפחת חטיבות היסוד','generation':2,'witnesses':['R3','N6','O3'],'source':'ד, טבלה 2'}],'diagram':{'source':'ג, שרטוט מקורי','nodes':[{'id':'early','label':'המשפחה הביבליוגרפית הקדומה','generation':1},{'id':'foundation1','label':'חטיבת היסוד הראשונה','generation':2},{'id':'foundation2','label':'חטיבת היסוד השנייה','generation':2},{'id':'italian','label':'משפחת האיטלקיים (סדר א)','generation':3},{'id':'safed','label':'משפחת צפת ומקורותיו (סדר ב)','generation':3},{'id':'neofiti','label':'משפחת ניאופיטי (סדר ג)','generation':3},{'id':'aramaic','label':'משפחת הארמיים','generation':4},{'id':'cambridge','label':'כ״י קיימברידג׳','generation':4},{'id':'mantua','label':'דפוס מנטובה','generation':4},{'id':'cremona','label':'דפוס קרמונה','generation':4}],'edges':[]}}
# Diagram: join the two foundations; the shared branch is a schematic dependency, not direct copying.
model['diagram']['edges']=[{'from':'early','to':'foundation1','kind':'development'}]+[{'from':f,'to':t,'kind':'combined-foundations'} for f in ['foundation1','foundation2'] for t in ['italian','safed','neofiti']]+[{'from':a,'to':b,'kind':'diagram-arrow'} for a,b in [('neofiti','aramaic'),('neofiti','mantua'),('italian','mantua'),('italian','cremona'),('safed','cambridge'),('safed','mantua'),('safed','cremona')]]
(D/'v6-model.json').write_text(json.dumps(model,ensure_ascii=False,separators=(',',':')));print('blocks assigned',sum(x['total'] for x in res.values()),'unassigned',unknown,'divisions',[(k,x['total']) for k,x in res.items()])
