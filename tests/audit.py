"""Independently enumerate threshold crossings and all minimum edit sets."""
from fractions import Fraction
from itertools import combinations,product
from oracle import seeded_cases, boundary_cases, node, replay, check
import json


def main():
    cases = [*boundary_cases().values(), *seeded_cases(200)]
    answers = node("""
        import {audit} from './site/audit.mjs';
        import {readFileSync} from 'node:fs';
        console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(
          (x,i)=>audit(x,{num:i%5-2,den:3}))));
    """, cases)
    checked = required = 0
    for index,(data,answer) in enumerate(zip(cases,answers,strict=True)):
        threshold = Fraction(index%5-2,3)

        def side(x):
            return 'undefined' if x is None else 'below' if x<threshold else 'atLeast'

        cells = [(i,j) for i,row in enumerate(data["options"]) for j,s in enumerate(row) if s]
        targets = {}
        for k in range(data["budget"]+1):
            for group in combinations(cells,k):
                for labels in product(*(data["options"][i][j] for i,j in group)):
                    changes = [[i,j,c] for (i,j),c in zip(group,labels)]
                    key = side(replay(data,changes,k))
                    if key not in targets:
                        targets[key] = k,set(group)
                    if targets[key][0] == k:
                        targets[key][1].intersection_update(group)

        for key in ('below','atLeast','undefined'):
            result = answer[key]
            if key not in targets:
                check(result is None,'unexpected crossing')
                continue
            k,mandatory = targets[key]
            check(result["budget"]==k and side(replay(data,result["changes"],k))==key,'crossing')
            checks = result["checks"]
            check(len(checks)==k and {tuple(a["cell"]) for a in checks}==
                  {(i,j) for i,j,_ in result["changes"]},'check list')
            for entry in checks:
                checked += 1
                cell = tuple(entry["cell"])
                required += cell in mandatory
                check(entry["required"] == (cell in mandatory),'necessity')
                alt = entry["alternative"]
                if cell in mandatory:
                    check(alt is None,'false alternative')
                else:
                    check(side(replay(data,alt,k))==key and
                          cell not in {(i,j) for i,j,_ in alt},'bad alternative')
    check(0<required<checked,'missing cases')
    print(json.dumps(dict(audits=len(cases),locks=checked,required=required)))


if __name__ == '__main__':
    main()
