#!/usr/bin/env python3
"""
compact-tei.py - lossless size reduction of tei/uNNN.xml.

The exporter wrote one <seg> per token (a tab, a space, a letter...). Neighbouring
<seg> elements with identical attributes and no text between them are merged into one.
The text and the attributes of every character stay exactly the same.
Usage: python scripts/compact-tei.py [tei-dir]
"""
import glob, os, sys
from lxml import etree

NS = "{http://www.tei-c.org/ns/1.0}"


def merge(parent):
    kids = list(parent)
    i = 0
    merged = 0
    while i < len(kids) - 1:
        a, b = kids[i], kids[i + 1]
        if (a.tag == NS + "seg" and b.tag == NS + "seg" and len(a) == 0 and len(b) == 0
                and dict(a.attrib) == dict(b.attrib) and not a.tail):
            a.text = (a.text or "") + (b.text or "")
            a.tail = b.tail
            parent.remove(b)
            kids.pop(i + 1)
            merged += 1
        else:
            i += 1
    return merged


def main(folder="tei"):
    before = after = 0
    for path in sorted(glob.glob(os.path.join(folder, "u*.xml"))):
        before += os.path.getsize(path)
        tree = etree.parse(path)
        for el in tree.iter(NS + "rdg"):
            merge(el)
        tree.write(path, encoding="UTF-8", xml_declaration=True)
        after += os.path.getsize(path)
    print(f"tei: {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")


if __name__ == "__main__":
    main(*sys.argv[1:])
