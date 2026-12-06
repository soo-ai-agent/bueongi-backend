#!/usr/bin/env bash
# admin 과 guardian 이 같은 경로에 가진 src 파일은 복사본이다. 한쪽만 고치면 여기서 걸린다.
# 일부러 다르게 가려면 한쪽 파일의 경로나 이름을 바꾼다.
set -euo pipefail
cd "$(dirname "$0")"
status=0
while IFS= read -r -d '' file; do
  rel="${file#admin/}"
  if [ -f "guardian/$rel" ] && ! cmp -s "$file" "guardian/$rel"; then
    echo "admin 과 guardian 의 내용이 다릅니다: $rel"
    status=1
  fi
done < <(find admin/src -type f -print0)
exit $status
