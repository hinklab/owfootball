# himoya-olchov.sh NOM HIMJSON [rejim] [boshi] [har oqimga]
N=$1; H=${2:-{\}}; R=$3; B=${4:-0}; K=${5:-7}; rm -f r_$N.*.txt; for q in 0 1 2 3; do HIM="$H" node himoya-olchov.js ../5x5 $((B+q*K)) $K ${HY:-yangi} $R > r_$N.$q.txt & done; wait; cat r_$N.?.txt > $N.txt; rm -f r_$N.?.txt; python himoya-yigindi.py $N.txt
