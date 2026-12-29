# 둥둥랜드

오리가 되어 접속한 사람들이 다 같이 목욕하는 온라인 목욕탕.

- 화면은 GitHub Pages, 친구 연결과 별명 확인은 Supabase가 맡아요.
- `net.js`의 키는 공개용이라 보여도 괜찮아요. 비밀 키는 넣지 마세요.

## 새해 광장 (`newyear/`)

- 카운트다운, 제야의 종 33번, 떡 점프맵, 색깔 발판, 눈싸움, 소원 풍등(`game.js`), 사우나, 윷놀이, 줄다리기, 술래잡기, 기록판(`play.js`).
- 눈썰매, 달집과 강강술래, 먹거리 골목, 복주머니 찾기, 한옥 마을(`fest.js`).
- 친구 연결은 Supabase 실시간 방송, 기록은 방마다 따로 `private.ny_scores`에 쌓이고 `ny_submit`, `ny_top` 함수로만 읽고 써요.
- 모델은 `newyear/blender/build.py`를 고치고 `pip install bpy` 뒤 실행하면 다시 만들어져요.
