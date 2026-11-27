"""Rebuild Flow's bundled Latin typography from Liberation 2 (SIL OFL)."""
from pathlib import Path
import json
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools import subset
ROOT=Path(__file__).resolve().parents[1]
class OutlinePen(BasePen):
 def __init__(self,gs): super().__init__(gs); self.commands=[]
 def _moveTo(self,p): self.commands.extend(['M',*p])
 def _lineTo(self,p): self.commands.extend(['L',*p])
 def _curveToOne(self,a,b,c): self.commands.extend(['C',*a,*b,*c])
 def _qCurveToOne(self,a,b): self.commands.extend(['Q',*a,*b])
 def _closePath(self): self.commands.append('Z')
 def _endPath(self): self.commands.append('Z')
chars=list(range(32,384))+list(range(0x2000,0x2070))+[0x20ac,0x2122,0x2212]
data={}
for family in ['Sans','Serif','Mono']:
 for style in ['Regular','Bold','Italic','BoldItalic']:
  name='Liberation'+family+'-'+style; source=Path('/usr/share/fonts/truetype/liberation2')/(name+'.ttf')
  if not source.exists(): source=Path('/usr/share/fonts/truetype/liberation')/(name+'.ttf')
  f=TTFont(source); gs=f.getGlyphSet(); cmap=f.getBestCmap(); glyphs={}; reverse={g:str(c) for c,g in cmap.items() if c in chars}
  for c in chars:
   if c not in cmap: continue
   glyph=cmap[c]; pen=OutlinePen(gs);gs[glyph].draw(pen);glyphs[str(c)]=[f['hmtx'][glyph][0],pen.commands]
  kern={}
  if 'kern' in f:
   for table in f['kern'].kernTables:
    for (a,b),v in table.kernTable.items():
     if a in reverse and b in reverse:kern[reverse[a]+','+reverse[b]]=v
  data[family.lower()+'-'+style.lower()]={'units':f['head'].unitsPerEm,'ascender':f['hhea'].ascent,'descender':f['hhea'].descent,'glyphs':glyphs,'kern':kern}
  options=subset.Options();options.flavor='woff'; sub=subset.Subsetter(options=options);sub.populate(unicodes=chars);sub.subset(f);
  for record in f['name'].names:
   if record.nameID in [1,2,3,4,6,16,17]:
    label=('Flow '+family) if record.nameID in [1,16] else style if record.nameID in [2,17] else 'Flow'+family+'-'+style
    record.string=label.encode(record.getEncoding(),errors='replace')
  f.flavor='woff';f.save(ROOT/'public/assets/fonts'/('Flow'+family+'-'+style+'.woff'))
(ROOT/'src/fonts/liberation.json').write_text(json.dumps(data,separators=(',',':')))
