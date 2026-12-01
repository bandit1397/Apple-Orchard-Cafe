---
name: 그해사과(가칭)
version: 2026-12-01
status: 시안 — 브랜드명·실제 사진 확정 전
colors:
  ivory: "#F9F8F4"      # 블로그 바탕
  page: "#ECEBE6"       # 시안 바깥 바탕
  paper: "#FFFFFF"      # 글 본문·입력칸
  ink: "#26221F"        # 본문 글자
  earth: "#6A5F55"      # 보조 글자·날짜·설명
  red: "#B11E2B"        # 주색: 브랜드명, 주문 버튼 (한 화면 1~2곳)
  red-soft: "#FBEAEA"
  green: "#2E5A35"      # 보조색: 메뉴, 소제목, 링크
  green-soft: "#E8F0E6"
  line: "#E3E0D8"       # 구분선
  todo: "#FFF1B8"       # [확인 필요] 표시 (시안 전용)
typography:
  serif: "Noto Serif KR"   # 제목·인용
  sans: "Noto Sans KR"     # 본문·버튼
  scale:
    display: { size: 38px, weight: 700, line: 1.2 }   # 브랜드명
    h1: { size: 26px, weight: 700, line: 1.45 }       # 글 제목
    h2: { size: 20px, weight: 700, line: 1.5 }        # 소제목
    quote: { size: 25px, weight: 400, line: 1.6 }     # 가족의 한마디
    body: { size: 17px, weight: 400, line: 1.75 }     # 모바일 16px
    small: { size: 14px, weight: 400, line: 1.6 }
    tiny: { size: 12px, weight: 700, line: 1.5 }      # 예시 표시만
spacing: { base: 4px, s1: 4px, s2: 8px, s3: 12px, s4: 16px, s6: 24px, s7: 28px, s10: 40px }
rounded: { sm: 2px, md: 4px }
layout: { blog: 966px, sidebar: 200px, gutter-mobile: 16px }
motion: { hover: 200ms, lift: 2px, zoom: 1.03 }
touch: { min: 44px }
components:
  button-primary: { bg: "{colors.red}", fg: "#FFFFFF", radius: "{rounded.md}", height: 44px }
  button-secondary: { bg: transparent, fg: "{colors.red}", border: "1px {colors.red}", radius: "{rounded.md}", height: 44px }
  button-text: { fg: "{colors.green}", underline: "1px {colors.green}" }
  example-badge: { bg: "rgba(38,34,31,.8)", fg: "#FFFFFF", size: 11.5px, radius: "{rounded.sm}" }
---

# 그해사과 DESIGN.md

`design-guidelines` 스킬 2장 형식. 값은 위 YAML이 기준이고, `시안/template.html`의 `:root` 변수와 이름이 같다. 값을 바꿀 때는 이 파일부터 고친다.

## Overview
고향 집 마루에 놓인 사과 상자 같은 화면. **담담함·따뜻함·정직함.** 손님은 서울·수도권 30~60대, 대부분 휴대폰으로 본다. 화면의 주인공은 꾸밈이 아니라 가족의 사진과 말이다. 페이지 종류는 "장소·가게형"(실제 사진 + 평평한 색 + 글자).

## Colors
| 토큰 | 값 | 쓰는 곳 | 쓰지 않는 곳 | 대비 |
|---|---|---|---|---|
| ink (먹색) | #26221F | 본문 | — | 바탕 위 14.9:1 |
| earth (나무껍질) | #6A5F55 | 날짜·설명·보조 글 | 버튼 | 바탕 위 5.8:1 |
| red (부사 빨강) | #B11E2B | 브랜드명, 주문 버튼, 고정 공지 테두리 | 본문 강조 남발, 배경 넓게 | 흰 글자 6.8:1 |
| green (사과 잎) | #2E5A35 | 메뉴, 소제목, 링크, 보조 버튼 | — | 바탕 위 7.5:1 |
| ivory (한지) / paper / line | #F9F8F4 / #FFFFFF / #E3E0D8 | 바탕·본문·구분선 | | |
- 색의 출처: 부사 껍질, 사과 잎, 나무껍질, 한지. 비율은 바탕·흰색 약 60% / 먹색 글자·선 약 30% / 빨강·녹색 10% 이하.
- 2026-12-01: 크림(#F7F3E9)+테라코타(#A43D32)+올리브(#48563C) 조합을 버렸다. AI가 '따뜻한 브랜드'로 가장 흔히 내는 색이어서.
- 빨강은 한 화면에 1~2곳. 카카오 노랑(#FEE500)은 카톡 버튼에만(카카오 안내 색).
- 그라데이션 없음. 사진 자리 임시 색(#7D8A66 등)은 실제 사진이 오면 사라진다.

## Typography
- 제목·인용은 명조(Noto Serif KR), 나머지는 고딕(Noto Sans KR). 2종만.
- 본문 17px(휴대폰 16px), 줄 간격 1.75. 굵게는 정보(가격·날짜)에만.
- 영어 대문자 장식 문구를 쓰지 않는다. 브랜드 보조 문구는 "경북 안동 녹전 · 가족 과수원".

## Layout
- 4px 단위. 블로그 본문 966px = 본문 + 사이드바 200px(간격 28px). 휴대폰 좌우 16px.
- 홈 순서: 가족의 한마디 → 이번 판매(상품 2개, 크기 다르게) → 계절마다 한 번씩(목록) → 최근 글.
- 같은 모양 카드를 반복하지 않는다. 목록은 선으로 나눈다.

## Elevation & Depth
그림자 없음. 깊이는 선(1px line)과 바탕색 차이(ivory ↔ paper)로만 만든다. 시안 휴대폰 틀의 그림자만 예외(실제 화면 아님).

## Shapes
모서리 4px(md), 작은 표시 2px(sm). 알약 모양(999px)은 쓰지 않는다. 프로필 사진만 원형(네이버가 원형으로 자름).

## Motion
마우스를 올렸을 때만: 링크 목록 2px 위로, 사진 1.03배, 200ms. 자동 슬라이드·스크롤 등장 효과 없음. `prefers-reduced-motion`이면 모두 끈다.

## Voice & Content
- "~해요"체, 공지는 "~습니다"체. 짧은 문장.
- 버튼은 동사 + 대상: "주문서 열기", "후기 남기기", "카톡으로 묻기", "이야기 읽기".
- 모르는 값은 `[확인 필요]`, 예시 값은 "예시" 표시.

## Components
| 컴포넌트 | 기본 | 마우스/누름 | 비활성 | 오류 |
|---|---|---|---|---|
| 주요 버튼 | 빨강 바탕·흰 글자, 높이 44px | 조금 진하게 | 투명도 .4 + 이유 툴팁 | — |
| 보조 버튼 | 빨강 테두리 | 옅은 빨강 바탕 | 〃 | — |
| 글자 버튼 | 녹색 + 밑줄 | 빨강 | — | — |
| 메뉴 | 녹색 굵게, 높이 48px | 빨강 + 밑줄 3px | — | — |
| 입력칸 | 흰 바탕·선 1px·모서리 4px | 초점: 녹색 테두리 3px | — | 칸 아래 빨강 문장 |
| 사진 자리 | 그림 + 왼쪽 위 "예시" 표시 | 1.03배 | — | — |
| 고정 공지 | 흰 바탕 + 빨강 테두리 2px | — | — | — |

## Do's and Don'ts
- 할 것: 실제 사진, 가족의 말, 단점도 솔직히, 남은 수량·날짜 최신으로.
- 하지 않을 것: 반복 카드, 큰 그림자, 보라·네온, 영어 장식, 지어낸 후기·숫자, 캐러셀, 스크롤 애니메이션.

## Responsive
| 폭 | 변화 |
|---|---|
| 1440 / 1024 | 블로그 966px 가운데 정렬, 사이드바 있음 |
| 768 이하 (760px 기준) | 사이드바가 본문 아래로, 상품 1단, 메뉴 3개씩 2줄 |
| 390 | 좌우 16px, 본문 16px, 계절 목록 사진 숨김 |
| 모든 폭 | 누르는 영역 44px 이상, 가로 스크롤 없음(표는 표 안에서만 스크롤) |

## Known Gaps
- [확인 필요] 정식 브랜드명·로고 확정
- [확인 필요] 실제 과수원·가족·사과 사진 (지금은 모두 예시 그림)
- 네이버 스킨에서 실제로 고를 수 있는 글꼴·색 범위는 적용할 때 다시 확인
