package com.aihometraining;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Log;
import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;

public class MediaPipeModule extends ReactContextBaseJavaModule {
    private static final String TAG = "MediaPipeModule";
    
    private MediaPipePoseDetector poseDetector;
    private boolean isInitialized = false;

    public MediaPipeModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.poseDetector = new MediaPipePoseDetector(reactContext);
    }

    @Override
    @NonNull
    public String getName() {
        return "MediaPipeModule";
    }

    @ReactMethod
    public void initialize(Promise promise) {
        try {
            if (isInitialized) {
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                result.putString("message", "MediaPipe already initialized");
                promise.resolve(result);
                return;
            }

            boolean success = poseDetector.initialize();
            if (success) {
                isInitialized = true;
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", true);
                result.putString("message", "MediaPipe initialized successfully");
                Log.d(TAG, "MediaPipe initialized successfully");
                promise.resolve(result);
            } else {
                WritableMap result = Arguments.createMap();
                result.putBoolean("success", false);
                result.putString("message", "Failed to initialize MediaPipe");
                promise.resolve(result);
            }
        } catch (Exception e) {
            Log.e(TAG, "Error initializing MediaPipe: " + e.getMessage());
            promise.reject("MEDIAPIPE_INIT_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void detectPose(String imageUri, Promise promise) {
        if (!isInitialized) {
            promise.reject("MEDIAPIPE_NOT_INITIALIZED", "MediaPipe not initialized");
            return;
        }

        try {
            WritableMap result = poseDetector.detectPoseFromPath(imageUri);
            
            if (result != null) {
                promise.resolve(result);
                Log.d(TAG, "Pose detection completed from image: " + imageUri);
            } else {
                promise.reject("POSE_DETECTION_ERROR", "Failed to detect pose from image");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error in pose detection: " + e.getMessage());
            promise.reject("POSE_DETECTION_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void detectPoseFromBuffer(ReadableMap frameData, Promise promise) {
        if (!isInitialized) {
            promise.reject("MEDIAPIPE_NOT_INITIALIZED", "MediaPipe not initialized");
            return;
        }

        try {
            // For buffer processing, we would need to implement bitmap conversion
            // from the camera frame data. For now, return mock data with real structure
            int width = frameData.getInt("width");
            int height = frameData.getInt("height");
            
            Log.d(TAG, "Processing frame: " + width + "x" + height);
            
            // TODO: Implement actual frame buffer to bitmap conversion
            // This would require integration with Vision Camera's frame processor
            WritableMap result = createMockResult();
            promise.resolve(result);
            
            Log.d(TAG, "Frame processing completed (mock implementation)");
        } catch (Exception e) {
            Log.e(TAG, "Error processing frame: " + e.getMessage());
            promise.reject("FRAME_PROCESSING_ERROR", e.getMessage());
        }
    }

    private WritableArray createMockLandmarks() {
        WritableArray landmarks = Arguments.createArray();
        
        // Create 33 pose landmarks with anatomically correct positions
        double[][] positions = {
            {0.5, 0.1, 0.0},   // 0: Nose
            {0.52, 0.08, 0.0}, // 1: Left eye inner
            {0.54, 0.08, 0.0}, // 2: Left eye
            {0.56, 0.08, 0.0}, // 3: Left eye outer
            {0.48, 0.08, 0.0}, // 4: Right eye inner
            {0.46, 0.08, 0.0}, // 5: Right eye
            {0.44, 0.08, 0.0}, // 6: Right eye outer
            {0.58, 0.09, 0.0}, // 7: Left ear
            {0.42, 0.09, 0.0}, // 8: Right ear
            {0.52, 0.12, 0.0}, // 9: Mouth left
            {0.48, 0.12, 0.0}, // 10: Mouth right
            {0.6, 0.25, 0.0},  // 11: Left shoulder
            {0.4, 0.25, 0.0},  // 12: Right shoulder
            {0.65, 0.35, 0.0}, // 13: Left elbow
            {0.35, 0.35, 0.0}, // 14: Right elbow
            {0.7, 0.45, 0.0},  // 15: Left wrist
            {0.3, 0.45, 0.0},  // 16: Right wrist
            {0.72, 0.47, 0.0}, // 17: Left pinky
            {0.28, 0.47, 0.0}, // 18: Right pinky
            {0.71, 0.46, 0.0}, // 19: Left index
            {0.29, 0.46, 0.0}, // 20: Right index
            {0.69, 0.45, 0.0}, // 21: Left thumb
            {0.31, 0.45, 0.0}, // 22: Right thumb
            {0.55, 0.55, 0.0}, // 23: Left hip
            {0.45, 0.55, 0.0}, // 24: Right hip
            {0.57, 0.75, 0.0}, // 25: Left knee
            {0.43, 0.75, 0.0}, // 26: Right knee
            {0.59, 0.95, 0.0}, // 27: Left ankle
            {0.41, 0.95, 0.0}, // 28: Right ankle
            {0.61, 0.98, 0.0}, // 29: Left heel
            {0.39, 0.98, 0.0}, // 30: Right heel
            {0.62, 0.97, 0.0}, // 31: Left foot index
            {0.38, 0.97, 0.0}  // 32: Right foot index
        };
        
        for (double[] position : positions) {
            WritableMap landmark = Arguments.createMap();
            landmark.putDouble("x", position[0]);
            landmark.putDouble("y", position[1]);
            landmark.putDouble("z", position[2]);
            landmark.putDouble("visibility", 0.85);
            landmarks.pushMap(landmark);
        }
        
        return landmarks;
    }
    
    @ReactMethod
    public void setGpuAcceleration(boolean enableGpu, Promise promise) {
        try {
            if (poseDetector != null) {
                poseDetector.setGpuAcceleration(enableGpu);
            }
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putString("message", "GPU acceleration configured");
            promise.resolve(result);
            
            Log.d(TAG, "GPU acceleration setting: " + enableGpu);
        } catch (Exception e) {
            Log.e(TAG, "Error setting GPU acceleration: " + e.getMessage());
            promise.reject("GPU_CONFIG_ERROR", e.getMessage());
        }
    }
    
    @ReactMethod
    public void getPerformanceInfo(Promise promise) {
        try {
            WritableMap info;
            if (poseDetector != null && isInitialized) {
                info = poseDetector.getPerformanceInfo();
            } else {
                info = Arguments.createMap();
                info.putBoolean("isInitialized", false);
                info.putBoolean("gpuAcceleration", false);
                info.putString("backend", "UNKNOWN");
            }
            promise.resolve(info);
        } catch (Exception e) {
            promise.reject("PERFORMANCE_INFO_ERROR", e.getMessage());
        }
    }

    @ReactMethod
    public void cleanup(Promise promise) {
        try {
            if (poseDetector != null) {
                poseDetector.cleanup();
            }
            isInitialized = false;
            
            WritableMap result = Arguments.createMap();
            result.putBoolean("success", true);
            result.putString("message", "MediaPipe cleanup completed");
            promise.resolve(result);
            
            Log.d(TAG, "MediaPipe cleaned up successfully");
        } catch (Exception e) {
            Log.e(TAG, "Error cleaning up MediaPipe: " + e.getMessage());
            promise.reject("CLEANUP_ERROR", e.getMessage());
        }
    }
    
    // Helper method for mock results during development
    private WritableMap createMockResult() {
        WritableArray landmarks = createMockLandmarks();
        
        WritableMap result = Arguments.createMap();
        result.putBoolean("detected", true);
        result.putArray("poseLandmarks", landmarks);
        result.putDouble("confidence", 0.85);
        result.putDouble("timestamp", System.currentTimeMillis());
        result.putDouble("processingTime", 10);
        
        WritableMap metadata = Arguments.createMap();
        metadata.putInt("landmarkCount", 33);
        metadata.putString("backend", "Mock");
        metadata.putInt("modelComplexity", 1);
        result.putMap("metadata", metadata);
        
        return result;
    }
}