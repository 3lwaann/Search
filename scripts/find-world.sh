#!/usr/bin/env bash
# Lists the most linked-to sites of the world, the best known first, from Common Crawl's free ranking.
#   bash scripts/find-world.sh /tmp/names.txt 4000000
# Well known shops only: a shop nobody links to may be a scam, and a scam always looks like the cheapest price.
set -euo pipefail
out=$1
most=$2
graph=$(curl -fsS --retry 5 https://index.commoncrawl.org/graphinfo.json | python3 -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])')
echo "Ranking: $graph"
# Each line is "place, score, place, score, com.example, hosts". The name is backwards, so the country comes first.
# awk stops reading when it has enough, and then curl says it could not write the rest. That is fine.
set +o pipefail
curl -sS --retry 5 "https://data.commoncrawl.org/projects/hyperlinkgraph/$graph/domain/$graph-domain-ranks.txt.gz" 2>/dev/null | zcat 2>/dev/null | awk -F'\t' -v most="$most" '
  $5 ~ /^(com|co|shop|store|net|org|us|uk\.co|in|in\.co|ca|au\.com|eu|me|ie|nz\.co|sg|sg\.com|my|my\.com|hk|pk|pk\.com|tr\.com|lb|eg|jo|fashion|beauty|clothing|jewelry|shoes|coffee|toys|style|global|world|life|co\.[a-z0-9-]+)\.[a-z0-9-]+$/ {
    n = split($5, p, "."); s = p[n]; for (i = n - 1; i > 0; i--) s = s "." p[i]
    print s; if (++k >= most) exit
  }' > "$out"
wc -l "$out"
test "$(wc -l < "$out")" -gt 100000
