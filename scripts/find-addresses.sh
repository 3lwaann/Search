#!/usr/bin/env bash
# Finds web addresses that may be shops selling to Bahrain, in Common Crawl's free list of every site it has seen.
#   bash scripts/find-addresses.sh /tmp/addresses
# Writes bahrain.txt (names that point to Bahrain) and gulf.txt (names that point to the Gulf), one address on each line.
set -euo pipefail
out=$1
mkdir -p "$out"
site=https://data.commoncrawl.org/projects/hyperlinkgraph
curl -fsS --retry 5 https://index.commoncrawl.org/graphinfo.json | python3 -c 'import json,sys; [print(g["id"]) for g in json.load(sys.stdin)[:3]]' > "$out/graphs"
cat "$out/graphs"

# Each line is "number <tab> com.example <tab> hosts". The name is backwards, so the country comes first.
one() {
  curl -fsS --retry 8 --retry-all-errors "$2/$1/domain/$1-domain-vertices.txt.gz" | zcat | cut -f2 | tee \
    >(grep -E '^bh\.|bahrain|bahrein|manama|muharraq|[^m]bh$|\.bh-|wll$' > "$3/$1.bahrain") \
    >(grep -E '^(ae|sa|kw|qa|om)\.|uae|dubai|abudhabi|sharjah|ksa$|saudi|riyadh|jeddah|kuwait|q8|kwt$|qatar|doha|muscat|gulf|gcc|arabia|khalee?j|abaya|oud|bakhoor|bukhoor|hijab|modest|thobe|jalabiya|kaftan|majlis' > "$3/$1.gulf") \
    | wc -l
}
export -f one
xargs -P3 -I{} bash -c 'one "$@"' _ {} "$site" "$out" < "$out/graphs"
sleep 3
forward() { sort -u | awk -F. '{ s = $NF; for (i = NF - 1; i > 0; i--) s = s "." $i; print s }'; }
cat "$out"/*.bahrain | forward > "$out/bahrain.txt"
cat "$out"/*.gulf | forward | grep -vxFf "$out/bahrain.txt" > "$out/gulf.txt"
wc -l "$out"/bahrain.txt "$out"/gulf.txt
