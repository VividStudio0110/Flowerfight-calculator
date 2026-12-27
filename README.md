# 패읽기

페이지를 열면 후면 카메라 권한을 요청합니다. 패 1~3장을 화면 중앙에 크게 펼치고 **검증**을 누르세요. 매번 해당 순간의 영상 한 프레임에서 패 위치와 종류를 찾아 결과 전체를 갱신합니다. 별도 촬영이나 파일 업로드는 없습니다. 영상 처리는 브라우저 안에서 끝나며 잘라낸 패는 초기화 시 제거됩니다.

추천 또는 가능한 특수 족보를 누르면 사용한 두 패에 테두리가 나타납니다. 잘못 읽은 패는 눌러 수정하세요. 뒷면, 심한 반사와 가림, 그림체 차이, 심한 원근 왜곡은 오인식이나 누락을 일으킬 수 있습니다.

## 실행 및 검증

루트에서 `python3 -m http.server 8080 --bind 127.0.0.1` 실행 후 localhost:8080 접속. 휴대폰은 HTTPS가 필요합니다. 계산 검사는 `node test.mjs`, 가상 카메라 검사는 Python Playwright와 /usr/bin/chromium 설치 후 서버를 켜고 `python tests/live.py`로 실행합니다.

## 인식 모델

train.mjs는 20종의 SVG를 축소, 전단 변형, 부분 가림 처리해 AKAZE 최근접 이웃 분류기의 학습 표본을 생성합니다. model.bin의 각 64바이트는 카드 ID, 가로 좌표, 세로 좌표의 절반, 특징 벡터 61바이트입니다. vision.mjs가 해시 검색 후 RANSAC으로 아핀 변환을 추정합니다. 실물 사진은 학습에 사용하지 않았습니다.

모델 재생성은 로컬 페이지 개발자 콘솔에서 아래 코드를 실행하고 다운로드 파일을 루트에 놓으세요.

```js
const script = document.createElement('script')
script.src = './vendor/opencv.js'
document.head.append(script)
await new Promise(resolve => script.onload = resolve)
if (!cv.Mat) await new Promise(resolve => cv.onRuntimeInitialized = resolve)
const data = await (await import('./train.mjs')).train()
const link = document.createElement('a')
link.href = URL.createObjectURL(new Blob([data]))
link.download = 'model.bin'
link.click()
```

[화투 그림과 파생 학습 데이터의 출처 및 CC BY-SA 4.0](cards/credits.txt). vendor/opencv.js는 @techstark/opencv-js 4.10.0-release.1 배포본이며 [Apache 2.0](vendor/LICENSE)을 따릅니다.
