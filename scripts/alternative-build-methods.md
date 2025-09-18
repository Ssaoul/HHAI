# AI Home Training - 대안 APK 빌드 방법

현재 환경에서 Android SDK가 설치되지 않아 직접 APK를 빌드할 수 없습니다. 다음과 같은 대안 방법들을 사용할 수 있습니다:

## 🚀 방법 1: GitHub Actions (추천)

### 1. GitHub Actions 워크플로우 설정

`.github/workflows/android-build.yml` 파일을 생성하고 다음 내용을 추가:

```yaml
name: Android Build

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm install
    
    - name: Setup JDK 17
      uses: actions/setup-java@v4
      with:
        java-version: '17'
        distribution: 'temurin'
    
    - name: Setup Android SDK
      uses: android-actions/setup-android@v3
    
    - name: Cache Gradle
      uses: actions/cache@v4
      with:
        path: |
          ~/.gradle/caches
          ~/.gradle/wrapper
        key: gradle-${{ runner.os }}-${{ hashFiles('**/*.gradle*', '**/gradle-wrapper.properties') }}
    
    - name: Build APK
      run: |
        cd android
        ./gradlew assembleRelease
    
    - name: Upload APK
      uses: actions/upload-artifact@v4
      with:
        name: ai-home-training-apk
        path: android/app/build/outputs/apk/release/app-release.apk
```

### 2. GitHub에 푸시하고 빌드 실행

```bash
git add .
git commit -m "Add production APK build configuration"
git push origin main
```

GitHub Actions에서 자동으로 APK를 빌드하고 다운로드 가능한 아티팩트로 제공됩니다.

---

## 🐳 방법 2: Docker로 빌드

### 1. Docker 이미지로 빌드

```bash
# React Native Android 개발 환경이 설치된 Docker 이미지 사용
docker run --rm -v $(pwd):/workspace \
  reactnativecommunity/react-native-android \
  bash -c "cd /workspace && cd android && ./gradlew assembleRelease"
```

### 2. 결과 APK 확인

```bash
ls -la android/app/build/outputs/apk/release/
```

---

## 📱 방법 3: Android Studio 사용

### 1. Android Studio 설치
1. [Android Studio](https://developer.android.com/studio) 다운로드 및 설치
2. SDK Tools 설치 및 PATH 설정

### 2. 프로젝트 열기
1. Android Studio에서 `android` 폴더 열기
2. Gradle sync 실행
3. Build > Generate Signed Bundle/APK 선택
4. 생성된 keystore로 서명하여 APK 생성

---

## ☁️ 방법 4: 온라인 빌드 서비스

### EAS Build (Expo)
```bash
# Expo CLI 설치
npm install -g @expo/cli eas-cli

# 프로젝트 초기화
expo init --template bare-minimum

# EAS 빌드 설정
eas build:configure

# Android APK 빌드
eas build --platform android --profile production
```

### AppCenter (Microsoft)
1. [Visual Studio App Center](https://appcenter.ms) 가입
2. 프로젝트 연결
3. Build 설정에서 Android 빌드 구성
4. 자동 빌드 및 배포

---

## 🛠️ 현재 프로젝트 상태

### ✅ 완료된 작업
- [x] 프로덕션 환경 설정 완료
- [x] Release keystore 생성 (`aihometraining-release-key.keystore`)
- [x] ProGuard 최적화 설정
- [x] 권한 및 매니페스트 설정
- [x] React Native 번들 생성 (2.3MB)
- [x] AI 시스템 통합 완료
- [x] 카메라 권한 설정 완료

### 📋 APK 빌드를 위해 필요한 것
1. **Android SDK** (API 21-34)
2. **Java JDK 17**
3. **Gradle 빌드 환경**
4. **Build Tools**

### 🔑 생성된 파일들
- `android/app/aihometraining-release-key.keystore` - Release 서명 키
- `temp-build/index.android.bundle` - 프로덕션 JS 번들 (2.3MB)
- `apk-output/build-info.json` - 빌드 정보
- `apk-output/INSTALLATION_GUIDE.md` - 설치 가이드

---

## 🚀 추천 솔루션

**가장 빠르고 안정적인 방법:**

1. **GitHub Actions 사용** (무료, 자동화)
2. **Android Studio 설치** (로컬 개발 환경)
3. **Docker 사용** (환경 격리)

이 중에서 **GitHub Actions**를 사용하는 것이 가장 효율적입니다. 코드를 GitHub에 업로드하면 클라우드에서 자동으로 APK를 빌드해줍니다.

---

## 📞 추가 지원

APK 빌드에 대한 추가 도움이 필요하시면 다음 정보와 함께 문의해주세요:
- 사용하고자 하는 빌드 방법
- 개발 환경 (OS, Node.js 버전 등)
- 특별한 요구사항이나 제약사항

**프로젝트 상태**: 프로덕션 배포 준비 완료 ✅  
**APK 빌드**: 환경 설정 후 즉시 가능 🚀