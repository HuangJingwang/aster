"""Recheck this immutable issue from the repository; stdlib only."""
import csv, json, re, struct
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
D = Decimal
HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p/'apps/web/content/public-content.json').is_file())
def rows(p):
    with p.open() as f: return list(csv.DictReader(f))
def canon(s): return s.replace(' (Default Cascaded System)', '')
raw = json.loads((HERE/'source-tables.json').read_text())
aa = rows(HERE/'speech-to-speech.csv'); arena = rows(HERE/'speech-agent-arena.csv'); tau = rows(HERE/'tau-voice-2.csv')
assert (len(aa),len(arena),len(tau)) == (46,32,17)
cols = ['provider','model','index','reasoning','dynamics','agentic','elo','success','ttfa','cost','input_price','output_price']
for row, record in zip(raw[0]['tables'][-1][1:], aa):
    expected = [v if i<2 else '' if v in ('-','—','') else v.replace('$','').replace('%','').replace(',','') for i,v in enumerate(row)]
    assert [record[k] for k in cols] == expected
for row, record in zip(raw[1]['tables'][0][1:], arena):
    assert row[2] == record['model'] and row[4] == record['samples']
    nums = re.findall(r'\d+',row[3]); assert nums[0] == record['elo']
    if 'Anchor' not in row[3]: assert nums[-2:] == [record['ci_low'],record['ci_high']]
changes = rows(HERE/'changes.csv'); assert len(changes)==590
for r in changes:
    if r['current_snapshot'] in ('speech-to-speech.csv','speech-agent-arena.csv'):
        for side in ('previous','current'):
            found = next((x for x in rows(HERE/r[side+'_snapshot']) if canon(x['model'])==canon(r['model'])),None)
            assert r[side+'_value'] == (found.get(r['metric'],'') if found else '')
    if r['absolute_delta']:
        assert r['comparability']=='comparable_public_values'
        a,b = D(r['previous_value']),D(r['current_value']); diff=b-a
        assert D(r['absolute_delta'])==diff
        assert r['numeric_direction']==('up' if diff>0 else 'down' if diff<0 else 'flat')
        assert r['relative_delta_percent']==(str((diff/a*100).quantize(D('.01'),rounding=ROUND_HALF_UP)) if a else '')
        assert r['better_direction']==('lower' if r['metric'] in ('ttfa','cost','input_price','output_price') else 'higher')
        if diff: assert r['outcome']=='published_rating_shift_not_model_upgrade'
    else: assert not r['relative_delta_percent'] and not r['numeric_direction']
versions = json.loads((HERE/'version-comparisons.json').read_text())
for r in versions:
    diff=D(r['new_value'])-D(r['old_value']); assert diff==D(r['absolute_delta'])
    metric = 'reasoning' if r['metric']=='Big Bench Audio' else r['metric']
    for role in ('old','new'):
        source = tau if r['snapshot']=='tau-voice-2.csv' else aa
        value = next(x for x in source if x['model']==r[role+'_model'])['value' if source is tau else metric]
        assert D(value)==D(r[role+'_value'])
assert D(versions[2]['absolute_delta'])*1000==190
body=(ROOT/'docs/articles/voice-model-comparison-20261129.md').read_text()
shorts={'Qwen Audio 3.0 Realtime Flash':'Qwen 3.0 Flash','Qwen Audio 3.0 Realtime Plus':'Qwen 3.0 Plus','Eleven Realtime v1 Max':'Eleven v1 Max','Qwen3.5 Omni Plus Realtime':'Qwen3.5 Plus','GPT-Live-1 (Sol, low)':'GPT-Live-1 Sol low','GPT-Live-1 (Astra, medium)':'GPT-Live-1 Astra medium'}
for model,label in shorts.items():
    r=next(x for x in changes if x['model']==model and x['metric']=='elo' and x['current_snapshot']=='speech-agent-arena.csv')
    delta=D(r['absolute_delta']); arrow='↑' if delta>0 else '↓'
    assert f'| {label} | {r["previous_value"]} | {r["current_value"]} | {arrow} {abs(delta)} Elo |' in body
    assert max(D(r['previous_ci_low']),D(r['current_ci_low']))<=min(D(r['previous_ci_high']),D(r['current_ci_high']))
supp=json.loads((HERE/'supplemental.json').read_text())
for region,label in [('Singapore','新加坡'),('Beijing','北京')]:
    v=D(next(x['value'] for x in supp if x['model']==f'Qwen-Audio-3.1-Live {region}'))*60
    assert f'| Qwen 3.1 Live／{label} | 连接期间 | {v:.5f} |' in body
assert '| 首音（s） | 0.61 | 0.80 | ↑ 190 ms，变慢 |' in body
assert '| BBA（%） | 98.9 | 99.5 | ↑ 0.6 个百分点 |' in body
assert '| τ-Voice 2.0（%） | 85.6 | 87.1 | ↑ 1.5 个百分点 |' in body
assert '| 成本（美元／输入小时） | 4.20 | 4.20 | — 持平 |' in body
for path in re.findall(r'\]\((/[^)]+)\)',body): assert (ROOT/'apps/web/public'/path.lstrip('/')).is_file(),path
content=json.loads((ROOT/'apps/web/content/public-content.json').read_text())
assert len({x['id'] for x in content})==len(content)
assert len({x['slug'] for x in content})==len(content)
article=next(x for x in content if x['slug']=='voice-model-comparison-20261129')
assert article['bodyMarkdown']==body and not body.startswith('# ')
assert article['publishedAt']==article['updatedAt']=='2026-11-29'
cover=ROOT/'apps/web/public'/article['coverImageUrl'].lstrip('/')
assert struct.unpack('>II',cover.read_bytes()[16:24])==(1536,1024)
print(f'PASS: {len(aa)} AA, {len(arena)} Arena, {len(tau)} tau 2.0, {len(changes)} changes; article, conversions, CIs and cover verified.')
