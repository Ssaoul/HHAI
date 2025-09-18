#!/bin/bash

# AI Home Training - Build Optimization Script
# Analyzes and optimizes build artifacts for production deployment

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$PROJECT_ROOT/build"

echo "⚡ AI Home Training - Build Optimizer"
echo "===================================="
echo ""

# Function to analyze bundle
analyze_bundle() {
  local bundle_path=$1
  local platform=$2
  
  if [ ! -f "$bundle_path" ]; then
    echo "❌ Bundle not found: $bundle_path"
    return 1
  fi
  
  echo "📊 Analyzing $platform bundle..."
  
  local size=$(stat -c%s "$bundle_path")
  local size_mb=$(echo "scale=2; $size/1024/1024" | bc)
  local size_kb=$(echo "scale=0; $size/1024" | bc)
  
  echo "   Size: ${size_mb}MB (${size_kb}KB)"
  
  # Performance recommendations
  if (( $(echo "$size_mb > 5.0" | bc -l) )); then
    echo "   ⚠️  Bundle size is large (>5MB)"
    echo "      Consider code splitting or removing unused dependencies"
  elif (( $(echo "$size_mb > 3.0" | bc -l) )); then
    echo "   💡 Bundle size is moderate (>3MB)"
    echo "      Monitor performance on slower devices"
  else
    echo "   ✅ Bundle size is optimal (<3MB)"
  fi
  
  # Check for source maps
  if [ -f "${bundle_path}.map" ]; then
    local map_size=$(stat -c%s "${bundle_path}.map")
    local map_size_mb=$(echo "scale=2; $map_size/1024/1024" | bc)
    echo "   Source Map: ${map_size_mb}MB"
  else
    echo "   ⚠️  No source map found - debugging will be limited"
  fi
  
  echo ""
}

# Function to optimize images
optimize_images() {
  local platform_dir=$1
  local platform=$2
  
  echo "🖼️  Optimizing $platform images..."
  
  local image_count=0
  local total_size=0
  local optimized_count=0
  
  while IFS= read -r -d '' image; do
    if [ -f "$image" ]; then
      local size=$(stat -c%s "$image")
      total_size=$((total_size + size))
      image_count=$((image_count + 1))
      
      # Check if image is already optimized (simple heuristic)
      local filename=$(basename "$image")
      if [[ ! "$filename" =~ @[0-9]x\. ]]; then
        echo "   📸 Could optimize: $filename"
        optimized_count=$((optimized_count + 1))
      fi
    fi
  done < <(find "$platform_dir" -type f \( -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" \) -print0)
  
  local total_size_mb=$(echo "scale=2; $total_size/1024/1024" | bc)
  
  echo "   Images: $image_count files, ${total_size_mb}MB"
  if [ $optimized_count -gt 0 ]; then
    echo "   💡 $optimized_count images could be optimized"
  else
    echo "   ✅ All images appear optimized"
  fi
  
  echo ""
}

# Function to generate build manifest
generate_manifest() {
  local manifest_file="$BUILD_DIR/build-manifest.json"
  
  echo "📄 Generating build manifest..."
  
  cat > "$manifest_file" << EOF
{
  "buildTime": "$(date -Iseconds)",
  "version": "$(node -p "require('$PROJECT_ROOT/package.json').version")",
  "platforms": {
EOF

  local first_platform=true
  
  for dir in "$BUILD_DIR"/*; do
    if [ -d "$dir" ]; then
      local platform=$(basename "$dir")
      local bundle_file=$(find "$dir" -name "*.bundle" -o -name "*.jsbundle" | head -1)
      
      if [ -n "$bundle_file" ] && [ -f "$bundle_file" ]; then
        if [ "$first_platform" = false ]; then
          echo "," >> "$manifest_file"
        fi
        first_platform=false
        
        local size=$(stat -c%s "$bundle_file")
        local asset_count=$(find "$dir" -name "*.png" -o -name "*.jpg" -o -name "*.svg" | wc -l)
        local checksum=$(shasum -a 256 "$bundle_file" | cut -d' ' -f1)
        
        cat >> "$manifest_file" << EOF
    "$platform": {
      "bundleSize": $size,
      "assetCount": $asset_count,
      "checksum": "$checksum",
      "bundlePath": "$(basename "$bundle_file")"
    }
EOF
      fi
    fi
  done
  
  cat >> "$manifest_file" << EOF

  },
  "buildConfig": {
    "nodeVersion": "$(node --version)",
    "npmVersion": "$(npm --version)",
    "reactNativeVersion": "$(node -p "require('$PROJECT_ROOT/package.json').dependencies['react-native']")"
  }
}
EOF

  echo "   ✅ Manifest saved to: build-manifest.json"
  echo ""
}

# Function to create distribution package
create_distribution() {
  echo "📦 Creating distribution packages..."
  
  local dist_dir="$BUILD_DIR/dist"
  mkdir -p "$dist_dir"
  
  # Create platform-specific archives
  for dir in "$BUILD_DIR"/*; do
    if [ -d "$dir" ] && [ "$(basename "$dir")" != "dist" ]; then
      local platform=$(basename "$dir")
      local archive_name="aihometraining-${platform}-$(date +%Y%m%d-%H%M%S).tar.gz"
      
      echo "   📁 Creating $platform archive..."
      
      cd "$BUILD_DIR"
      tar -czf "dist/$archive_name" "$platform/"
      cd "$PROJECT_ROOT"
      
      local archive_size=$(stat -c%s "$dist_dir/$archive_name")
      local archive_size_mb=$(echo "scale=2; $archive_size/1024/1024" | bc)
      
      echo "      ✅ $archive_name (${archive_size_mb}MB)"
    fi
  done
  
  echo ""
}

# Main optimization workflow
echo "🔍 Starting build optimization..."
echo ""

# Check if build directory exists
if [ ! -d "$BUILD_DIR" ]; then
  echo "❌ Build directory not found. Run 'npm run build' first."
  exit 1
fi

# Analyze each platform bundle
for dir in "$BUILD_DIR"/*; do
  if [ -d "$dir" ] && [ "$(basename "$dir")" != "dist" ]; then
    platform=$(basename "$dir")
    bundle_file=$(find "$dir" -name "*.bundle" -o -name "*.jsbundle" | head -1)
    
    if [ -n "$bundle_file" ] && [ -f "$bundle_file" ]; then
      analyze_bundle "$bundle_file" "$platform"
      optimize_images "$dir" "$platform"
    fi
  fi
done

# Generate build manifest
generate_manifest

# Create distribution packages
create_distribution

# Final summary
echo "🎉 Build optimization complete!"
echo ""
echo "📊 Optimization Summary:"
echo "======================="
echo "   📄 Build manifest: build/build-manifest.json"
echo "   📦 Distribution packages: build/dist/"
echo "   ⚡ Ready for production deployment"
echo ""

# Performance recommendations
echo "💡 Performance Recommendations:"
echo "================================"
echo "   1. Monitor bundle sizes on app updates"
echo "   2. Use source maps for production debugging"
echo "   3. Consider implementing code splitting for larger apps"
echo "   4. Optimize images using tools like ImageOptim or TinyPNG"
echo "   5. Enable Hermes engine for better JavaScript performance"
echo ""