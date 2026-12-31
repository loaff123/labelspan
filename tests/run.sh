#!/bin/sh
set -eu
mkdir -p dist
node cli.mjs >dist/films.json
cmp evidence/films.json dist/films.json
node cli.mjs --verify dist/films.json
node cli.mjs --example classic >dist/classic.json
cmp evidence/classic.json dist/classic.json
node cli.mjs --audit dist/classic.json 4/5 >dist/crossing.json
cmp evidence/crossing.json dist/crossing.json
node cli.mjs --verify dist/crossing.json
printf '1\t2\t\r\n3\t1\t2\r\n' >dist/units.tsv
node cli.mjs --table dist/units.tsv >dist/units.json
node -e 'if(require("./dist/units.json").rows.join()!=="12-,312")process.exit(1)'
node cli.mjs dist/units.json >dist/table-report.json
node cli.mjs --verify dist/table-report.json
node -e 'const r=require("./dist/crossing.json");r.atLeast.checks[0].required=true;console.log(JSON.stringify(r))' >dist/damaged.json
if node cli.mjs --verify dist/damaged.json >dist/rejected.txt 2>&1;then exit 1;fi
grep -Fx 'Report differs from replay' dist/rejected.txt
if node cli.mjs --audit dist/classic.json 0.8 2>/dev/null;then exit 1;fi
if node cli.mjs --example film 2>/dev/null;then exit 1;fi
echo 'Deliberate corruption, invalid threshold format and unknown example rejected'
node tests/core.mjs
python3 -B tests/oracle.py
python3 -B tests/audit.py
python3 -B tests/films.py dist/films.json
if [ "${BENCH:-0}" = 1 ];then node tests/bench.mjs;node tests/limit.mjs;fi
if [ "${BROWSER:-0}" = 1 ];then node tests/browser.mjs;fi
