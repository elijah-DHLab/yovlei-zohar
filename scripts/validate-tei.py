"""Validate generated files against a local official TEI Relax NG schema."""
import pathlib,sys
from lxml import etree as E
if len(sys.argv)!=2:sys.exit('Usage: python scripts/validate-tei.py /path/to/tei_all.rng')
schema=E.RelaxNG(E.parse(sys.argv[1]));files=sorted((pathlib.Path(__file__).resolve().parents[1]/'tei').glob('u*.xml'));bad=0
for f in files:
    if not schema.validate(E.parse(str(f))):
        bad+=1; print(f.name, str(schema.error_log))
print(f'{len(files)-bad}/{len(files)} valid');sys.exit(bool(bad))
