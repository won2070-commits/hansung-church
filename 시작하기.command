#!/bin/bash
# 맥: 더블클릭하면 필요한 부품을 설치하고 미리보기를 엽니다.
cd "$(dirname "$0")"
command -v npm >/dev/null || { echo "Node.js가 없습니다. https://nodejs.org 에서 설치한 뒤 다시 여세요."; read -n1; exit 1; }
[ -d node_modules ] || npm ci
(sleep 6; open http://localhost:5225) &
npm run dev
