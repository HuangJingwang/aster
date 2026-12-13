"""Run with Python 3 from any directory. Recalculate published comparisons."""
from pathlib import Path
from decimal import Decimal
import csv,json,re,struct
D=Path(__file__).resolve().parent
R=next(p for p in D.parents if (p/'apps/web/content/public-content.json').exists())
def read(name):return list(csv.DictReader((D/name).open()))
models={r['model']:r for r in read('speech-to-speech.csv')};arena=read('speech-agent-arena.csv')
assert len(models)==49 and len(arena)==31
changes=read('changes.csv')
for r in changes:
 if r['comparability']=='comparable_published_precision':
  a,b=Decimal(r['previous_value']),Decimal(r['current_value']);delta=b-a
  assert delta==Decimal(r['absolute_delta'])
  assert r['numeric_direction']==('up' if delta>0 else 'down' if delta<0 else 'unchanged')
  expected='unchanged' if not delta else 'improved' if (delta<0)==(r['better_direction']=='lower') else 'worsened'
  assert r['interpretation']==expected
  if a:assert Decimal(r['relative_delta_percent'])==(delta/a*100).quantize(Decimal('.0001'))
 else:assert not any(r[k] for k in ['absolute_delta','relative_delta_percent','numeric_direction','interpretation'])
 for side in ['previous','current']:
  ref=D/r[side+'_snapshot'];rr={x['model'].removesuffix(' (Default Cascaded System)'):x for x in csv.DictReader(ref.open())};expected=rr.get(r['model'],{}).get(r['metric'],'');assert expected==r[side+'_value']
for v in read('version-comparison.csv'):
 a=Decimal(models[v['previous_model']][v['metric']]);b=Decimal(models[v['current_model']][v['metric']]);assert b-a==Decimal(v['absolute_delta']);assert ((b-a)/a*100).quantize(Decimal('.1'))==Decimal(v['relative_delta_percent'])
items=json.loads((R/'apps/web/content/public-content.json').read_text());assert len(items)==len({x['id'] for x in items})==len({x['slug'] for x in items})
e=next(x for x in items if x['slug']=='voice-model-comparison-20261213');body=e['bodyMarkdown'];assert not body.startswith('# ')
assert all(e[k] for k in ['title','summary','seoTitle','seoDescription','coverImageUrl','coverAltText'])
assert (e['type'],e['status'],e['visibility'])==('post','published','public')
assert (e['viewCount'],e['likeCount'],e['pinned'])==(0,0,False)
for path in re.findall(r'\]\((/downloads/[^)]+)\)',body):assert (R/'apps/web/public'/path.lstrip('/')).is_file(),path
cover=R/'apps/web/public'/e['coverImageUrl'].lstrip('/');data=cover.read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n';assert struct.unpack('>II',data[16:24])==(1536,1024)
# Numerical text and table crosschecks.
assert (Decimal('0.41')-Decimal('1.35'))*1000==Decimal('-940')
assert '↓ 940 ms（改善）' in body and '↑ $0.65/h，+18.6%（增加）' in body
name_map={'Phonic 1.1 High':'Phonic 1.1 (High)','Gemini 4 Live High':'Gemini 4 Live (High)','GPT-Live-1 Astra, medium':'GPT-Live-1 (Astra, medium)'}
tables=[];current=[]
for line in body.splitlines()+['']:
 if line.startswith('|'):current.append([c.strip() for c in line.strip('|').split('|')])
 elif current:tables.append(current);current=[]
assert len(tables)==4
for row in tables[0][2:]:
 m=models[name_map.get(row[0],row[0])];assert row[1]==m['reasoning'] and row[2]==m['ttfa'];assert row[3]==(m['cost'] or '—')
for row in tables[2][2:]:
 n={'GPT-Realtime-2 High':'GPT-Realtime-2 (High)','GPT-Live-1 Sol, low':'GPT-Live-1 (Sol, low)',**name_map}.get(row[0],row[0]);r=next(x for x in changes if x['model']==n and x['metric']=='elo' and x['current_snapshot']=='speech-agent-arena.csv');assert row[1:3]==[r['previous_value'],r['current_value']];assert r['comparability']=='method_changed'
moss=read('moss-self-evaluation.csv')
for row in tables[3][2:]:
 n=row[0].replace('GPT-Live-1','GPT‑Live-1')
 for col,metric in [(1,'Response latency · Candor turn taking ↓'),(2,'Response latency · user interruption ↓'),(3,'Respond rate · Talking to Other ↓')]:
  v=next(x['published_value'] for x in moss if x['model']==n and x['metric']==metric);assert row[col]==v.removesuffix(' s').removesuffix('%')
print(f'PASS: {len(models)} models, {len(arena)} Arena entries, {len(changes)} comparison records, all 4 article tables, assets and links.')
