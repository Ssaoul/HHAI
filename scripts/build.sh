#!/bin/bash

# AI Home Training - Comprehensive Build Script
# Builds all platform bundles with optimization and error handling

set -e  # Exit on any error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$PROJECT_ROOT/build"

echo "🏗️  AI Home Training - Build Script"
echo "=================================="
echo "Project Root: $PROJECT_ROOT"
echo "Build Directory: $BUILD_DIR"
echo ""

# Parse command line arguments
BUILD_TYPE="prod"
CLEAN_BUILD=false
OPTIMIZE=true
VERBOSE=false
PLATFORMS="android,ios"

while [[ $# -gt 0 ]]; do
  case $1 in
    --type)
      BUILD_TYPE="$2"
      shift 2
      ;;
    --clean)
      CLEAN_BUILD=true
      shift
      ;;
    --no-optimize)
      OPTIMIZE=false
      shift
      ;;
    --verbose)
      VERBOSE=true
      shift
      ;;
    --platforms)
      PLATFORMS="$2"
      shift 2
      ;;
    *)
      echo "Unknown option $1"
      exit 1
      ;;
  esac
done

echo "Build Configuration:"
echo "  Type: $BUILD_TYPE"
echo "  Clean: $CLEAN_BUILD"
echo "  Optimize: $OPTIMIZE"
echo "  Platforms: $PLATFORMS"
echo ""

# Clean build directory if requested
if [ "$CLEAN_BUILD" = true ]; then
  echo "🧹 Cleaning build directory..."
  rm -rf "$BUILD_DIR"
fi

# Create build directories
mkdir -p "$BUILD_DIR"/{android,ios,debug}

# Set build parameters based on type
if [ "$BUILD_TYPE" = "dev" ] || [ "$BUILD_TYPE" = "debug" ]; then
  DEV_MODE=true
  MINIFY=false
else
  DEV_MODE=false
  MINIFY=true
fi

echo "🔧 Build Parameters:"
echo "  Dev Mode: $DEV_MODE"
echo "  Minify: $MINIFY"
echo ""

# Function to build for platform
build_platform() {
  local platform=$1
  local output_dir="$BUILD_DIR/$platform"
  local bundle_name
  
  if [ "$platform" = "ios" ]; then
    bundle_name="main.jsbundle"
  else
    bundle_name="index.bundle"
  fi
  
  echo "📱 Building $platform bundle..."
  
  if [ "$VERBOSE" = true ]; then
    VERBOSE_FLAG="--verbose"
  else
    VERBOSE_FLAG=""
  fi
  
  npx react-native bundle \
    --platform "$platform" \
    --dev "$DEV_MODE" \
    --minify "$MINIFY" \
    --entry-file index.js \
    --bundle-output "$output_dir/$bundle_name" \
    --assets-dest "$output_dir/" \
    $VERBOSE_FLAG
  
  # Calculate bundle size
  local size=$(stat -c%s "$output_dir/$bundle_name" 2>/dev/null || echo "0")
  local size_mb=$(echo "scale=2; $size/1024/1024" | bc 2>/dev/null || echo "0")
  
  echo "✅ $platform bundle complete: ${size_mb}MB"
}

# Build for each platform
IFS=',' read -ra PLATFORM_ARRAY <<< "$PLATFORMS"
for platform in "${PLATFORM_ARRAY[@]}"; do
  platform=$(echo "$platform" | xargs)  # Trim whitespace
  case $platform in
    android|ios)
      build_platform "$platform"
      ;;
    debug)
      echo "📱 Building debug bundle..."
      npx react-native bundle \
        --platform android \
        --dev true \
        --minify false \
        --entry-file index.js \
        --bundle-output "$BUILD_DIR/debug/index.bundle" \
        --assets-dest "$BUILD_DIR/debug/"
      ;;
    *)
      echo "⚠️  Unsupported platform: $platform"
      ;;
  esac
done

echo ""
echo "📊 Build Summary:"
echo "=================="

# Generate build report
for dir in "$BUILD_DIR"/*; do
  if [ -d "$dir" ]; then
    platform=$(basename "$dir")
    bundle_file=$(find "$dir" -name "*.bundle" -o -name "*.jsbundle" | head -1)
    
    if [ -n "$bundle_file" ] && [ -f "$bundle_file" ]; then
      size=$(stat -c%s "$bundle_file")
      size_mb=$(echo "scale=2; $size/1024/1024" | bc)
      asset_count=$(find "$dir" -name "*.png" -o -name "*.jpg" -o -name "*.svg" | wc -l)
      
      echo "📦 $platform:"
      echo "   Bundle: ${size_mb}MB"
      echo "   Assets: $asset_count files"
    fi
  fi
done

echo ""
echo "🎉 Build completed successfully!"
echo "Build artifacts available in: $BUILD_DIR"