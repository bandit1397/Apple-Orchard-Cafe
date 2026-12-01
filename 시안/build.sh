#!/usr/bin/env bash
# 블로그게시글/*.md 초안을 template.html 안에 넣어 index.html 을 만든다.
# 사용법: bash 시안/build.sh   (초안을 고친 뒤 다시 실행)
set -euo pipefail
cd "$(dirname "$0")"
tpl=template.html
out=index.html
{
  sed '/<!--POSTS-->/,$d' "$tpl"
  for f in ../블로그게시글/*.md; do
    name=$(basename "$f")
    printf '<script type="text/markdown" data-file="%s">\n' "$name"
    cat "$f"
    printf '\n</script>\n'
  done
  sed '1,/<!--POSTS-->/d' "$tpl"
} > "$out"
echo "만들었습니다: 시안/$out"
