package com.aihometraining;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Log;

import com.google.mediapipe.framework.image.BitmapImageBuilder;
import com.google.mediapipe.framework.image.MPImage;
import com.google.mediapipe.tasks.core.BaseOptions;
import com.google.mediapipe.tasks.core.Delegate;
import com.google.mediapipe.tasks.vision.core.RunningMode;
import com.google.mediapipe.tasks.vision.poselandmarker.PoseLandmarker;
import com.google.mediapipe.tasks.vision.poselandmarker.PoseLandmarkerResult;
import com.google.mediapipe.tasks.components.containers.NormalizedLandmark;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;

public class MediaPipePoseDetector {
    private static final String TAG = "MediaPipePoseDetector";
    private static final String MODEL_FILE = "pose_landmarker_lite.task";
    
    private PoseLandmarker poseLandmarker;
    private Context context;
    private boolean isInitialized = false;
    
    // Performance settings
    private int modelComplexity = 1; // 0 (lite), 1 (full), 2 (heavy)
    private boolean enableGpu = false;
    private float minDetectionConfidence = 0.5f;
    private float minTrackingConfidence = 0.5f;
    private float minPresenceConfidence = 0.5f;
    
    public MediaPipePoseDetector(Context context) {
        this.context = context;
    }
    
    public boolean initialize() {
        try {
            // Copy model file from assets to internal storage
            String modelPath = copyModelFromAssets();
            
            // Configure base options
            BaseOptions.Builder baseOptionsBuilder = BaseOptions.builder();
            
            // Set delegate (GPU or CPU)
            if (enableGpu) {
                baseOptionsBuilder.setDelegate(Delegate.GPU);
            } else {
                baseOptionsBuilder.setDelegate(Delegate.CPU);
            }
            
            baseOptionsBuilder.setModelAssetPath(MODEL_FILE);
            
            // Configure pose landmarker options
            PoseLandmarker.PoseLandmarkerOptions options = 
                PoseLandmarker.PoseLandmarkerOptions.builder()
                    .setBaseOptions(baseOptionsBuilder.build())
                    .setRunningMode(RunningMode.IMAGE)
                    .setNumPoses(1)
                    .setMinPoseDetectionConfidence(minDetectionConfidence)
                    .setMinTrackingConfidence(minTrackingConfidence)
                    .setMinPosePresenceConfidence(minPresenceConfidence)
                    .build();
            
            // Create pose landmarker
            poseLandmarker = PoseLandmarker.createFromOptions(context, options);
            
            isInitialized = true;
            Log.d(TAG, "MediaPipe Pose Detector initialized successfully");
            return true;
            
        } catch (Exception e) {
            Log.e(TAG, "Failed to initialize MediaPipe Pose Detector: " + e.getMessage());
            e.printStackTrace();
            return false;
        }
    }
    
    private String copyModelFromAssets() throws IOException {
        String modelFileName = MODEL_FILE;
        File modelFile = new File(context.getFilesDir(), modelFileName);
        
        if (!modelFile.exists()) {
            try (InputStream inputStream = context.getAssets().open(modelFileName);
                 FileOutputStream outputStream = new FileOutputStream(modelFile)) {
                
                byte[] buffer = new byte[4096];
                int bytesRead;
                while ((bytesRead = inputStream.read(buffer)) != -1) {
                    outputStream.write(buffer, 0, bytesRead);
                }
            }
        }
        
        return modelFile.getAbsolutePath();
    }
    
    public WritableMap detectPose(Bitmap bitmap) {
        if (!isInitialized || poseLandmarker == null) {
            Log.e(TAG, "Pose detector not initialized");
            return null;
        }
        
        try {
            long startTime = System.currentTimeMillis();
            
            // Convert bitmap to MPImage
            MPImage mpImage = new BitmapImageBuilder(bitmap).build();
            
            // Perform pose detection
            PoseLandmarkerResult result = poseLandmarker.detect(mpImage);
            
            long processingTime = System.currentTimeMillis() - startTime;
            
            // Convert result to WritableMap
            return convertResultToMap(result, processingTime);
            
        } catch (Exception e) {
            Log.e(TAG, "Error detecting pose: " + e.getMessage());
            e.printStackTrace();
            return null;
        }
    }
    
    public WritableMap detectPoseFromPath(String imagePath) {
        try {
            // Load bitmap from file path
            Bitmap bitmap = BitmapFactory.decodeFile(imagePath);
            if (bitmap == null) {
                Log.e(TAG, "Failed to load image from path: " + imagePath);
                return null;
            }
            
            return detectPose(bitmap);
            
        } catch (Exception e) {
            Log.e(TAG, "Error loading image: " + e.getMessage());
            return null;
        }
    }
    
    private WritableMap convertResultToMap(PoseLandmarkerResult result, long processingTime) {
        WritableMap resultMap = Arguments.createMap();
        
        try {
            // Check if landmarks were detected
            if (result.landmarks().isEmpty()) {
                Log.w(TAG, "No pose landmarks detected");
                resultMap.putBoolean("detected", false);
                resultMap.putDouble("processingTime", processingTime);
                return resultMap;
            }
            
            // Get the first pose (we're only detecting one pose)
            List<NormalizedLandmark> landmarks = result.landmarks().get(0);
            
            // Convert landmarks to array
            WritableArray landmarksArray = Arguments.createArray();
            for (NormalizedLandmark landmark : landmarks) {
                WritableMap landmarkMap = Arguments.createMap();
                landmarkMap.putDouble("x", landmark.x());
                landmarkMap.putDouble("y", landmark.y());
                landmarkMap.putDouble("z", landmark.z());
                
                // Add visibility if available (presence)
                if (landmark.presence().isPresent()) {
                    landmarkMap.putDouble("visibility", landmark.presence().get());
                } else {
                    landmarkMap.putDouble("visibility", 1.0);
                }
                
                landmarksArray.pushMap(landmarkMap);
            }
            
            resultMap.putBoolean("detected", true);
            resultMap.putArray("poseLandmarks", landmarksArray);
            resultMap.putDouble("confidence", 0.9); // MediaPipe doesn't provide overall confidence
            resultMap.putDouble("timestamp", System.currentTimeMillis());
            resultMap.putDouble("processingTime", processingTime);
            
            // Add metadata
            WritableMap metadata = Arguments.createMap();
            metadata.putInt("landmarkCount", landmarks.size());
            metadata.putString("backend", enableGpu ? "GPU" : "CPU");
            metadata.putInt("modelComplexity", modelComplexity);
            resultMap.putMap("metadata", metadata);
            
        } catch (Exception e) {
            Log.e(TAG, "Error converting result to map: " + e.getMessage());
            e.printStackTrace();
        }
        
        return resultMap;
    }
    
    public void setGpuAcceleration(boolean enable) {
        this.enableGpu = enable;
        // Reinitialize if already initialized
        if (isInitialized) {
            cleanup();
            initialize();
        }
    }
    
    public void setModelComplexity(int complexity) {
        this.modelComplexity = Math.max(0, Math.min(2, complexity));
    }
    
    public void setDetectionConfidence(float confidence) {
        this.minDetectionConfidence = Math.max(0.0f, Math.min(1.0f, confidence));
    }
    
    public void setTrackingConfidence(float confidence) {
        this.minTrackingConfidence = Math.max(0.0f, Math.min(1.0f, confidence));
    }
    
    public WritableMap getPerformanceInfo() {
        WritableMap info = Arguments.createMap();
        info.putBoolean("isInitialized", isInitialized);
        info.putBoolean("gpuAcceleration", enableGpu);
        info.putString("backend", enableGpu ? "GPU" : "CPU");
        info.putInt("modelComplexity", modelComplexity);
        info.putDouble("minDetectionConfidence", minDetectionConfidence);
        info.putDouble("minTrackingConfidence", minTrackingConfidence);
        return info;
    }
    
    public void cleanup() {
        if (poseLandmarker != null) {
            poseLandmarker.close();
            poseLandmarker = null;
        }
        isInitialized = false;
        Log.d(TAG, "MediaPipe Pose Detector cleaned up");
    }
}