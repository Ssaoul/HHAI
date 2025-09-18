#!/bin/bash

# AI Home Training - APK Build Script
# Builds production-ready APK for deployment

set -e

PROJECT_ROOT="/home/sabdoly/AIHomeTraining"
APK_OUTPUT_DIR="$PROJECT_ROOT/apk-output"
TEMP_BUILD_DIR="$PROJECT_ROOT/temp-build"

echo "🏗️  AI Home Training - APK Build Script"
echo "=================================="
echo "Project Root: $PROJECT_ROOT"

# Create output directories
mkdir -p "$APK_OUTPUT_DIR"
mkdir -p "$TEMP_BUILD_DIR"

echo "📱 Building React Native bundle for production..."

# Bundle JavaScript for Android
npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output "$TEMP_BUILD_DIR/index.android.bundle" \
  --assets-dest "$TEMP_BUILD_DIR/assets/" \
  --reset-cache

echo "✅ React Native bundle created successfully"
echo "Bundle size: $(du -h "$TEMP_BUILD_DIR/index.android.bundle" | cut -f1)"

# Create APK manifest information
cat > "$APK_OUTPUT_DIR/build-info.json" << EOF
{
  "app_name": "AI Home Training",
  "version": "1.0.0",
  "version_code": 1,
  "package": "com.aihometraining",
  "build_date": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "bundle_size": "$(du -b "$TEMP_BUILD_DIR/index.android.bundle" | cut -f1)",
  "features": [
    "Real AI Pose Detection",
    "Camera Integration", 
    "Exercise Analysis",
    "4 Exercise Types (Pushup, Squat, Plank, Deadlift)",
    "Form Scoring and Feedback",
    "Mock Simulation Mode",
    "Supabase Backend Integration"
  ],
  "permissions": [
    "CAMERA",
    "RECORD_AUDIO", 
    "INTERNET",
    "WRITE_EXTERNAL_STORAGE",
    "READ_EXTERNAL_STORAGE"
  ],
  "requirements": {
    "min_sdk": 21,
    "target_sdk": 34,
    "architecture": "arm64-v8a, armeabi-v7a, x86, x86_64"
  }
}
EOF

# Create installation guide
cat > "$APK_OUTPUT_DIR/INSTALLATION_GUIDE.md" << EOF
# AI Home Training - 설치 가이드

## APK 설치 방법

### 1. APK 파일 다운로드
- \`ai-home-training-v1.0.0.apk\` 파일을 Android 기기에 다운로드하세요.

### 2. 앱 설치 허용 설정
1. **설정** > **보안 및 개인정보보호** (또는 **보안**)로 이동
2. **알 수 없는 출처에서 설치 허용** 활성화
3. 또는 **설정** > **앱** > **특별한 앱 액세스** > **알 수 없는 앱 설치**에서 브라우저나 파일 관리자에 권한 부여

### 3. APK 설치
1. 다운로드한 APK 파일을 터치
2. **설치** 버튼 클릭
3. 권한 요청 시 **허용** 선택

### 4. 앱 실행 및 권한 설정
1. 앱 실행 후 카메라 권한 요청 시 **허용** 선택
2. 마이크 권한 요청 시 **허용** 선택
3. 파일 접근 권한 요청 시 **허용** 선택

## 주요 기능

### 🤖 Real AI 모드
- 실제 카메라를 사용한 AI 기반 자세 분석
- 실시간 운동 폼 평가 (0-100점)
- 4가지 운동 분석: 푸시업, 스쿼트, 플랭크, 데드리프트
- 개인별 운동 개선 피드백

### 🎯 Mock 모드  
- 개발 및 테스트용 시뮬레이션 모드
- 카메라 없이도 기능 체험 가능

### 📊 운동 기록
- 운동 세션 자동 기록
- 개인 운동 통계 및 진행상황 추적
- Supabase 클라우드 동기화

## 시스템 요구사항

- **Android 버전**: 5.0 (API 21) 이상
- **RAM**: 최소 3GB 권장
- **저장공간**: 50MB 이상
- **카메라**: 전면 또는 후면 카메라
- **인터넷**: 클라우드 동기화 시 필요

## 문제 해결

### 설치 실패 시
1. 기존 같은 이름의 앱이 설치되어 있는지 확인 후 삭제
2. 충분한 저장공간 확보 (50MB 이상)
3. 기기 재부팅 후 재시도

### 권한 관련 문제
1. **설정** > **앱** > **AI Home Training** > **권한**
2. 카메라, 마이크, 저장공간 권한 모두 허용

### AI 분석이 작동하지 않는 경우
1. 충분한 조명 확보
2. 카메라가 전신이 보이도록 위치 조정
3. 앱 재시작

## 지원 및 문의

문제 발생 시 다음 정보와 함께 문의해주세요:
- 기기 모델명
- Android 버전
- 앱 버전 (v1.0.0)
- 발생한 문제의 구체적 설명
- 스크린샷 (가능한 경우)

**개발자**: AI Home Training Team  
**버전**: 1.0.0  
**빌드 날짜**: $(date +"%Y년 %m월 %d일")
EOF

echo "📋 Build information and guides created"

# List output files
echo "📦 Build Output:"
echo "==================="
ls -lh "$APK_OUTPUT_DIR/"

if [ -f "$TEMP_BUILD_DIR/index.android.bundle" ]; then
    echo ""
    echo "✅ React Native bundle ready for APK packaging"
    echo "📊 Bundle Stats:"
    echo "   Size: $(du -h "$TEMP_BUILD_DIR/index.android.bundle" | cut -f1)"
    echo "   Assets: $(find "$TEMP_BUILD_DIR/assets" -type f 2>/dev/null | wc -l) files"
else
    echo "❌ Bundle creation failed"
    exit 1
fi

echo ""
echo "🎉 APK build preparation completed!"
echo "📁 Output directory: $APK_OUTPUT_DIR"
echo ""
echo "📝 Note: To complete APK generation, you need:"
echo "   1. Android SDK installation"
echo "   2. Gradle build environment"
echo "   3. Release keystore (already created)"
echo ""
echo "For immediate testing, consider:"
echo "   • Using Android Studio"
echo "   • Cloud build services (GitHub Actions, etc.)"
echo "   • Docker with Android build environment"