"""Enumerate counts of altered movie pairs, keeping distances nominal."""
import json
import sys
from fractions import Fraction


def allocations(weights, left=5):
    if not weights:
        yield ()
        return
    first,*rest = weights
    for count in range(left//first+1):
        for tail in allocations(rest, left-first*count):
            yield (count,*tail)


with open(sys.argv[1], encoding="utf8") as src:
    report = json.load(src)
# 12 and 23 each have one mixed rating. A 22 pair can change one
# rating to 1 or 3 or both to 11, 33, 13. Directly count each type.
scores = [set() for _ in range(6)]
for a,b,c,d,e,f,g,h,i in allocations([1]*6+[2]*3):
    k = a+b+c+d+e+f+2*(g+h+i)
    if k > 5:
        continue
    # 12 -> 11,13. 23 -> 13,33. 22 -> 12,23,11,33,13.
    one = 87+a+c+e+2*g+i
    three = 171+b+d+f+2*h+i
    two = 62-k
    assert one+two+three == 320
    mismatches = 59-a-d+e+f+i
    expected = one*two + two*three + three*one
    scores[k].add(1-Fraction(319*mismatches, expected))
all_scores = set()
for k,s in enumerate(scores):
    all_scores.update(s)
    r = report['bounds'][k]
    for side,op in [('low',min),('high',max)]:
        p = r[side]
        assert op(all_scores) == Fraction(p['num'],p['den'])
    assert r['undefined'] is None
    print(k,len(all_scores),str(min(all_scores)),str(max(all_scores)))
