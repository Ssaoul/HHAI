# 🚀 AI Home Training - 개발 로드맵 및 단계별 진행 절차

## 📋 현재 상태 요약
- **React Native**: 0.81.0 (TypeScript)
- **Supabase**: 연결 설정됨 (환경변수 이슈 존재)
- **MediaPipe**: 구조만 구현 (실제 통합 필요)
- **APK**: 빌드됨 but 설치 불가 (권한/서명 문제)

---

## 🎯 Phase 1: 긴급 수정 (1-2일)
### 목표: APK 설치 가능하게 만들기

#### 1.1 환경 변수 설정 수정 ⚡
```bash
# 설치
npm install react-native-dotenv
npm install --save-dev @types/react-native-dotenv

# babel.config.js 수정
# .env 파일 연동 설정
```
- [ ] react-native-dotenv 설치
- [ ] babel.config.js 설정
- [ ] environment.ts 파일 수정
- [ ] 빌드 테스트

#### 1.2 권한 설정 🔐
```xml
<!-- AndroidManifest.xml 추가 -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-feature android:name="android.hardware.camera" android:required="true" />
<uses-feature android:name="android.hardware.camera.front" android:required="false" />
```
- [ ] AndroidManifest.xml 권한 추가
- [ ] react-native-permissions 설치
- [ ] 런타임 권한 요청 구현
- [ ] 권한 거부 시 처리 로직

#### 1.3 APK 서명 📝
```bash
# Keystore 생성
keytool -genkeypair -v -storetype PKCS12 -keystore ai-home-training.keystore -alias ai-home-training -keyalg RSA -keysize 2048 -validity 10000

# gradle.properties 설정
# build.gradle 서명 설정 추가
```
- [ ] Keystore 파일 생성
- [ ] gradle 서명 설정
- [ ] 서명된 APK 빌드
- [ ] 설치 테스트

---

## 🎯 Phase 2: 핵심 기능 구현 (3-5일)
### 목표: MediaPipe 실제 작동 및 AI 가이드 활성화

#### 2.1 카메라 통합 📸
```bash
# Vision Camera 설치 (MediaPipe 호환성 좋음)
npm install react-native-vision-camera
cd ios && pod install  # iOS만
```
- [ ] Vision Camera 설치 및 설정
- [ ] 카메라 권한 처리 UI
- [ ] 카메라 프리뷰 컴포넌트
- [ ] 전/후면 카메라 전환

#### 2.2 MediaPipe 실제 통합 🦴
- [ ] MediaPipe Pose 모델 로드
- [ ] 실시간 프레임 처리 파이프라인
- [ ] 33개 관절 포인트 추출
- [ ] 성능 최적화 (FPS 관리)

#### 2.3 실시간 피드백 시스템 🎯
- [ ] 포즈 정확도 계산 알고리즘
- [ ] 실시간 UI 피드백 오버레이
- [ ] 음성 피드백 (TTS) 구현
- [ ] 햅틱 피드백 통합

---

## 🎯 Phase 3: 사용자 경험 개선 (1주)
### 목표: 매끄러운 UX 및 데이터 연동

#### 3.1 Supabase 완전 통합 🔄
- [ ] 실시간 데이터 동기화
- [ ] 오프라인 모드 지원
- [ ] 운동 기록 자동 저장
- [ ] 프로필 이미지 업로드

#### 3.2 운동 플로우 개선 💪
- [ ] 운동 시작 카운트다운
- [ ] 세트 간 휴식 타이머
- [ ] 운동 완료 축하 애니메이션
- [ ] 결과 공유 기능

#### 3.3 성과 시각화 📊
- [ ] 차트 라이브러리 통합
- [ ] 주간/월간 통계
- [ ] 개인 기록 추적
- [ ] 뱃지/도전과제 시스템

---

## 🎯 Phase 4: 고급 기능 (2주)
### 목표: AI 코칭 고도화 및 차별화 기능

#### 4.1 AI 코칭 고도화 🤖
- [ ] 개인화된 운동 추천
- [ ] 부상 방지 알림
- [ ] 진행도 기반 난이도 조정
- [ ] 음성 명령 지원

#### 4.2 소셜 기능 👥
- [ ] 친구 추가/팔로우
- [ ] 운동 챌린지
- [ ] 리더보드
- [ ] 운동 파트너 매칭

#### 4.3 프리미엄 기능 💎
- [ ] 맞춤형 운동 프로그램
- [ ] 영양 추적
- [ ] 전문가 폼 체크 서비스
- [ ] 광고 제거

---

## 🎯 Phase 5: 출시 준비 (1주)
### 목표: 앱 스토어 배포 준비

#### 5.1 성능 최적화 ⚡
- [ ] 번들 크기 최적화
- [ ] 이미지/비디오 압축
- [ ] 메모리 누수 점검
- [ ] 배터리 사용 최적화

#### 5.2 품질 보증 ✅
- [ ] 단위 테스트 작성
- [ ] E2E 테스트
- [ ] 크래시 리포팅 통합
- [ ] 베타 테스팅

#### 5.3 스토어 준비 📱
- [ ] 앱 아이콘/스플래시 스크린
- [ ] 스크린샷/프로모션 비디오
- [ ] 앱 설명/키워드
- [ ] 개인정보 처리방침

---

## 📊 우선순위 매트릭스

| 기능 | 중요도 | 난이도 | 우선순위 |
|------|-------|--------|---------|
| 환경변수 수정 | 🔴 높음 | 🟢 낮음 | 1 |
| 권한 설정 | 🔴 높음 | 🟢 낮음 | 2 |
| APK 서명 | 🔴 높음 | 🟡 중간 | 3 |
| 카메라 통합 | 🔴 높음 | 🟡 중간 | 4 |
| MediaPipe 통합 | 🔴 높음 | 🔴 높음 | 5 |
| 실시간 피드백 | 🟡 중간 | 🟡 중간 | 6 |
| Supabase 동기화 | 🟡 중간 | 🟢 낮음 | 7 |
| 차트/통계 | 🟢 낮음 | 🟢 낮음 | 8 |
| 소셜 기능 | 🟢 낮음 | 🟡 중간 | 9 |

---

## 🚀 즉시 시작 가능한 작업

### Day 1 (오늘)
1. **환경변수 수정** (2시간)
   - react-native-dotenv 설치 및 설정
   - 테스트

2. **권한 추가** (1시간)
   - AndroidManifest.xml 수정
   - 빌드 테스트

3. **Keystore 생성** (1시간)
   - 서명 설정
   - 서명된 APK 빌드

### Day 2
1. **Vision Camera 통합** (3시간)
2. **기본 카메라 UI** (2시간)
3. **권한 요청 플로우** (2시간)

### Day 3-5
1. **MediaPipe 실제 구현**
2. **포즈 감지 테스트**
3. **실시간 피드백 UI**

---

## 📈 성공 지표
- [ ] APK 정상 설치 및 실행
- [ ] 카메라로 운동 동작 인식
- [ ] 실시간 폼 피드백 제공
- [ ] 운동 데이터 저장/불러오기
- [ ] 5명 이상 베타 테스터 피드백