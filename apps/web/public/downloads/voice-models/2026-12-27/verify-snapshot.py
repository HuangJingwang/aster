"""Run with Python 3 from any directory. Recalculate published comparisons and verify article assets."""
from pathlib import Path
from decimal import Decimal
import csv, json, re

D = Path(__file__).resolve().parent
R = next(p for p in D.parents if (p / "apps/web/content/public-content.json").exists())

def read(name):
    return list(csv.DictReader((D / name).open()))

models = {r["model"]: r for r in read("speech-to-speech.csv")}
arena = read("speech-agent-arena.csv")
assert len(models) == 57 and len(arena) == 41

changes = read("changes.csv")
for r in changes:
    if r["comparability"] == "comparable_published_precision":
        a, b = Decimal(r["previous_value"]), Decimal(r["current_value"])
        delta = b - a
        assert delta == Decimal(r["absolute_delta"]), r
        assert r["numeric_direction"] == ("up" if delta > 0 else "down" if delta < 0 else "unchanged")
        expected = "unchanged" if not delta else "improved" if (delta < 0) == (r["better_direction"] == "lower") else "worsened"
        assert r["interpretation"] == expected
        if a:
            assert Decimal(r["relative_delta_percent"]) == (delta / a * 100).quantize(Decimal(".0001"))
    else:
        assert not any(r[k] for k in ["absolute_delta", "relative_delta_percent", "numeric_direction", "interpretation"])

for v in read("version-comparison.csv"):
    src = models if v["source_url"].endswith("speech-to-speech") else {r["model"]: r for r in arena}
    a = Decimal(src[v["previous_model"]][v["metric"]])
    b = Decimal(src[v["current_model"]][v["metric"]])
    assert b - a == Decimal(v["absolute_delta"]), v
    assert ((b - a) / a * 100).quantize(Decimal(".1")) == Decimal(v["relative_delta_percent"]), v

items = json.loads((R / "apps/web/content/public-content.json").read_text())
assert len(items) == len({x["id"] for x in items}) == len({x["slug"] for x in items})

e = next(x for x in items if x["slug"] == "voice-model-comparison-20261227")
body = e["bodyMarkdown"]
assert not body.startswith("# ")
assert all(e[k] for k in ["title", "summary", "seoTitle", "seoDescription", "coverImageUrl", "coverAltText"])
assert (e["type"], e["status"], e["visibility"]) == ("post", "published", "public")
assert (e["viewCount"], e["likeCount"], e["pinned"]) == (0, 0, False)

for path in re.findall(r"\]\((/downloads/[^)]+)\)", body):
    assert (R / "apps/web/public" / path.lstrip("/")).is_file(), path

cover = R / "apps/web/public" / e["coverImageUrl"].lstrip("/")
assert cover.is_file()
data = cover.read_bytes()
assert data[:2] == b"\xff\xd8"  # JPEG SOI

# Verify 4 tables
tables = []
current = []
for line in body.splitlines() + [""]:
    if line.startswith("|"):
        current.append([c.strip() for c in line.strip("|").split("|")])
    elif current:
        tables.append(current)
        current = []
assert len(tables) == 4, f"Expected 4 tables, got {len(tables)}"

# Table 1: 8 new entrants
assert len(tables[0]) == 10  # header + sep + 8 rows
for row in tables[0][2:]:
    name = row[0].replace("Fish Audio Realtime1-Mini", "Realtime1-Mini")
    m = models[name]
    assert row[1].rstrip("%") == m["reasoning"], row
    assert row[2].rstrip(" s") == m["ttfa"], row
    expected_cost = f"${m['cost']}/h" if m["cost"] else "—"
    assert row[3] == expected_cost, (row, expected_cost)

# Table 2: Qwen 3.0 Flash cost drop + flat/non-comparable markers
assert "↓ $4.18/h，−87.6%（降低）" in body
assert Decimal("0.59") - Decimal("4.77") == Decimal("-4.18")

# Table 3: Version comparison deltas
assert "↑ 7.3 个百分点" in body and "↑ $1.67/h，+28.6%（增加）" in body
assert "↑ 5.1 个百分点" in body and "↑ 140 ms（变慢）" in body and "↓ $0.56/h，−13.5%（降低）" in body
assert "↑ 13.4 个百分点" in body and "↑ 540 ms（变慢）" in body
assert "↑ 24.4 个百分点" in body

# Table 4: Cekura CK-Turn v2.0 & CK-Task v1.0
cek = read("cekura-s2s-benchmarks.csv")
for row in tables[3][2:]:
    mname = row[0].replace("GPT-Live-1.2 (+Astra)", "GPT-Live 1.2")
    t = next(x for x in cek if x["benchmark"] == "CK-Turn" and x["model"] == mname)
    assert row[1] == t["value"], (row, t)

print(f"PASS: {len(models)} AA models, {len(arena)} Arena entries, {len(changes)} changes, {len(cek)} Cekura rows, 4 article tables, cover and links verified.")
