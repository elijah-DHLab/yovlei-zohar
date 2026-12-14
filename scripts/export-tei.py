"""TEI P5 block-level parallel segmentation; conservative conversion of imported flags."""
import json,re,collections,pathlib
from lxml import etree as E
ROOT=pathlib.Path(__file__).resolve().parents[1]; OUT=ROOT/'tei'; OUT.mkdir(exist_ok=True)
NS='http://www.tei-c.org/ns/1.0'; XML='http://www.w3.org/XML/1998/namespace'
idx=json.loads((ROOT/'data/index.json').read_text()); wmeta={w['siglum']:w for w in idx['witnesses']}
def el(parent,tag,text=None,**attrs):
    x=E.SubElement(parent,'{%s}%s'%(NS,tag),{('{%s}id'%XML if k=='xml_id' else k):str(v) for k,v in attrs.items() if v is not None});x.text=text;return x
def append(p,t):
    if len(p):p[-1].tail=(p[-1].tail or '')+t
    else:p.text=(p.text or '')+t
def text(s):return re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]','',str(s or ''))
def wid(s):return 'w-'+re.sub(r'[^A-Za-z0-9_.-]','-',s)
def token(p,t):
    v=text(t.get('text')); flags=[]
    if t.get('footnoteRef') or t.get('isFootnoteMarker'):
        note=el(p,'note',text(t.get('footnoteText')),type='editorial-order' if re.search(r'מופיע.*(?:לפני|אחרי)',t.get('footnoteText','')) else 'editorial',n=t.get('footnoteRef'));return
    if '\t' in v and not t.get('footnoteRef'):
        for i,part in enumerate(v.split('\t')):
            if i:el(p,'seg','\t',type='editorial-alignment-tab')
            if part:token(p,{**t,'text':part})
        return
    if t.get('pageBreak'):
        el(p,'milestone',unit='page',n=text(t['pageBreak']));return
    for k in ['supplied','unclear','editorialNote','deletion','lineBreak','bold','underline','subscript']:
        if t.get(k):flags.append('import-'+k)
    if t.get('textColor'):flags.append('color-'+t['textColor'])
    if t.get('backgroundColor'):flags.append('background-'+t['backgroundColor'])
    if t.get('sourceHighlight'):flags.append('highlight-'+t['sourceHighlight'])
    if t.get('textColor')=='FF0000':flags.append('possible-page-marker')
    if flags:
        # Do not silently promote heuristic supplied/unclear/page flags into editorial assertions.
        x=el(p,'del' if t.get('deletion') else 'seg',v,**({'rend':' '.join(flags)} if t.get('deletion') else {'type':'source-markup','rend':' '.join(flags)}))
    else:append(p,v)
manifest=[]; counts=collections.Counter()
for u in idx['units']:
    blocks=json.loads((ROOT/'data'/u['file']).read_text())['alignmentBlocks']; name=pathlib.Path(u['file']).stem; fn=name+'.xml'
    tei=E.Element('{%s}TEI'%NS,nsmap={None:NS},attrib={'{%s}id'%XML:name,'{%s}lang'%XML:'arc'}); head=el(tei,'teiHeader'); fd=el(head,'fileDesc'); ts=el(fd,'titleStmt');el(ts,'title',f"יובלי זוהר – שמות – {u['unitLabel']} {u['title']}");ps=el(fd,'publicationStmt');el(ps,'p','Digital working edition based on Ronit Meroz, Yovlei Zohar, Tel Aviv University Press, 2019; source files December 2023. Copyright Ronit Meroz and Tel Aviv University Press; distribution requires explicit permission according to the supplied introduction.'); sd=el(fd,'sourceDesc');bib=el(sd,'bibl');el(bib,'title',u.get('sourceFile','Imported synoptic data')); lw=el(sd,'listWit'); sigla=list(dict.fromkeys(r['witness'] for b in blocks for r in b['rows']))
    for s in sigla:
        m=wmeta.get(s,{}); w=el(lw,'witness',xml_id=wid(s),n=s);append(w,text(m.get('fullName') or s));
    ed=el(head,'encodingDesc'); ep=el(ed,'editorialDecl');el(ep,'p','Block-level parallel segmentation; readings are imported, not critically established. No lemma is privileged. Alignment gaps do not establish material lacunae. Source emphasis, colour and alignment tabs recovered directly from converted Word paragraphs where a matching witness and reading are unambiguous; remaining rows retain the v5 import. Tabs belong to the editorial score, not the manuscript. Footnote text preserved from the previous import. Source section labels retained; remaining uncertainties are recorded in the audit. Source order follows alignment, not reconstructed manuscript order.');el(ed,'variantEncoding',method='parallel-segmentation',location='internal');
    tx=el(tei,'text'); body=el(tx,'body'); div=el(body,'div',type='unit',n=u['unitLabel'],xml_id=name+'-unit');el(div,'head',u['title']);
    intro=[*(u.get('introduction') or []),*(u.get('versionNotes') or [])]
    if intro:
        idiv=el(div,'div',type='editorial-introduction');
        for line in intro:
            p=el(idiv,'p');
            if isinstance(line,str):
                append(p,text(line));continue
            if line.get('tokens'):
                for t in line['tokens']:token(p,t)
            else:append(p,text(line.get('text')))
            for f in line.get('footnotes',[]):
                if isinstance(f,dict):el(p,'note',text(f.get('text') or f.get('footnoteText')),n=f.get('ref'))
    bdiv=el(div,'div',type='aligned-text')
    for bi,b in enumerate(blocks,1):
        if b.get('sourceSection') and (bi==1 or (b.get('sourceSection'),b.get('sourcePart'))!=(blocks[bi-2].get('sourceSection'),blocks[bi-2].get('sourcePart'))):el(bdiv,'milestone',unit='section',n=b['sourceSection'])
        p=el(bdiv,'p',n=bi,xml_id=f'{name}-b{bi}'); app=el(p,'app',type='alignment-block');counts['blocks']+=1
        for r in b['rows']:
            rdg=el(app,'rdg',wit='#'+wid(r['witness']),xml_id=f'{name}-b{bi}-{wid(r["witness"])}',n=r.get('sourceLine'));counts['readings']+=1
            if r.get('isPlaceholder'):el(rdg,'gap',reason=r.get('gapReason') or 'alignment-placeholder');counts['gaps']+=1
            for t in r.get('sourceScore',{}).get('runs',r.get('tokens',[])):token(rdg,t)
    tree=E.ElementTree(tei);tree.write(str(OUT/fn),encoding='UTF-8',xml_declaration=True,pretty_print=True)
    check=E.parse(str(OUT/fn)); refs={v for v in check.xpath('//@xml:id',namespaces={'xml':XML})}; assert len(refs)==len(check.xpath('//@xml:id',namespaces={'xml':XML})); assert all(w[1:] in refs for w in check.xpath('//@wit')); assert len(check.findall('.//{%s}app'%NS))==len(blocks); assert len(check.findall('.//{%s}rdg'%NS))==sum(len(b['rows']) for b in blocks)
    manifest.append({'unit':u['unitLabel'],'title':u['title'],'file':fn,'blocks':len(blocks),'witnesses':len(sigla)})
(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2));(OUT/'validation.txt').write_text(f'{len(manifest)} XML files parsed; unique xml:id, witness pointers, block and reading counts verified. {dict(counts)}. No official Relax NG validation performed in this environment.\n'); print(counts)
