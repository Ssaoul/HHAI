#!/bin/bash

# Local APK Build Script for AI Home Training

echo "🏗️  AI Home Training - Local APK Build"
echo "====================================="

# Check for Android SDK
if [ -z "$ANDROID_HOME" ]; then
    echo "❌ ANDROID_HOME is not set!"
    echo ""
    echo "📝 To install Android SDK on WSL/Linux:"
    echo ""
    echo "1. Install Android Command Line Tools:"
    echo "   wget https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip"
    echo "   unzip commandlinetools-linux-*.zip"
    echo "   mkdir -p ~/Android/Sdk/cmdline-tools/latest"
    echo "   mv cmdline-tools/* ~/Android/Sdk/cmdline-tools/latest/"
    echo ""
    echo "2. Set environment variables in ~/.bashrc:"
    echo "   export ANDROID_HOME=~/Android/Sdk"
    echo "   export PATH=\$PATH:\$ANDROID_HOME/cmdline-tools/latest/bin"
    echo "   export PATH=\$PATH:\$ANDROID_HOME/platform-tools"
    echo ""
    echo "3. Install required SDK components:"
    echo "   sdkmanager 'platform-tools' 'platforms;android-34' 'build-tools;34.0.0'"
    echo ""
    echo "4. Accept licenses:"
    echo "   yes | sdkmanager --licenses"
    echo ""
    exit 1
fi

echo "✅ Android SDK found at: $ANDROID_HOME"

# Navigate to project
cd /home/sabdoly/AIHomeTraining

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create local.properties
echo "📋 Setting up Android configuration..."
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

# Make gradlew executable
chmod +x android/gradlew

# Clean previous builds
echo "🧹 Cleaning previous builds..."
cd android
./gradlew clean

# Build Debug APK
echo "🔨 Building Debug APK..."
./gradlew assembleDebug

# Build Release APK (unsigned)
echo "🔨 Building Release APK..."
./gradlew assembleRelease

# Check outputs
echo ""
echo "✅ Build Complete!"
echo "==================="

if [ -f "app/build/outputs/apk/debug/app-debug.apk" ]; then
    echo "📱 Debug APK: android/app/build/outputs/apk/debug/app-debug.apk"
    echo "   Size: $(du -h app/build/outputs/apk/debug/app-debug.apk | cut -f1)"
fi

if [ -f "app/build/outputs/apk/release/app-release.apk" ]; then
    echo "📱 Release APK: android/app/build/outputs/apk/release/app-release.apk"
    echo "   Size: $(du -h app/build/outputs/apk/release/app-release.apk | cut -f1)"
fi

echo ""
echo "📲 To install on device:"
echo "   adb install app/build/outputs/apk/debug/app-debug.apk"
echo ""
echo "Or transfer the APK file to your phone and install manually."