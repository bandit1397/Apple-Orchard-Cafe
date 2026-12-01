#!/usr/bin/env bash
# 블로그게시글/*.md 초안을 template.html 안에 넣어 index.html 을 만든다.
# 사용법: bash 시안/build.sh   (초안을 고친 뒤 다시 실행)
set -euo pipefail
cd "$(dirname "$0")"
# 최종 디자인 이미지를 시안/assets 로 복사
mkdir -p assets
cp ../블로그디자인/상단배너/title_pc_final.png ../블로그디자인/상단배너/cover_mobile_final.png \
   ../블로그디자인/로고/logo_profile_B.png \
   ../블로그디자인/메뉴버튼/widget_order.png ../블로그디자인/메뉴버튼/widget_ask.png assets/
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
