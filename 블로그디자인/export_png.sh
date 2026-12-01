#!/usr/bin/env bash
# 시안_로고_타이틀.html 의 각 이미지를 실제 크기 PNG로 저장 (Chrome 헤드리스)
set -euo pipefail
cd "$(dirname "$0")"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
PAGE="file:///$(pwd -W)/시안_로고_타이틀.html"
shot(){ # 이름 가로 세로 저장경로 [logo] [transparent]
  local bg=(); [ "${6:-}" = "t" ] && bg=(--default-background-color=00000000)
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=8000 "${bg[@]}" --window-size="$2,$3" \
    --screenshot="$(pwd -W)/$4" "$PAGE?only=$1&logo=${5:-B}" >/dev/null 2>&1
  echo "저장: $4"
}
shot title_pc_final 966 360 상단배너/title_pc_final.png
shot cover_mobile_final 1080 1080 상단배너/cover_mobile_final.png
shot title_pc_A 966 360 상단배너/title_pc_A.png
shot title_pc_B 966 360 상단배너/title_pc_B.png
shot cover_mobile 1080 1080 상단배너/cover_mobile.png
shot widget_order 170 120 메뉴버튼/widget_order.png
shot widget_ask 170 120 메뉴버튼/widget_ask.png
shot post_thumb_sample 1080 1080 상단배너/post_thumb_sample.png
for k in A B C; do
  shot logo_horizontal 540 140 로고/logo_horizontal_$k.png $k t
  shot logo_profile 400 400 로고/logo_profile_$k.png $k
  shot logo_mono 400 400 로고/logo_mono_$k.png $k t
done
