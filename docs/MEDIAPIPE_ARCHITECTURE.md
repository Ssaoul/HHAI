# MediaPipe Exercise Analysis Architecture

AI Home Training 앱의 MediaPipe 기반 운동 분석 시스템 설계 문서

## 🎯 Core Concept

**4가지 주요 운동에 대한 실시간 자세 분석**:
- **Push-up** (푸시업): 팔꿈치 각도 & 몸체 정렬 분석
- **Squat** (스쿼트): 무릎 각도 & 엉덩이 깊이 분석  
- **Plank** (플랭크): 몸체 직선성 & 유지 시간 분석
- **Deadlift** (데드리프트): 엉덩이 힌지 & 등 자세 분석

## 🏗️ System Architecture

```
📱 Camera Input
    ↓
🔍 MediaPipe Pose Detection
    ↓  
📊 Exercise-Specific Analysis
    ↓
💯 Real-time Feedback
    ↓
📈 Performance Tracking
```

## 🧮 Analysis Logic by Exercise

### 1. Push-up Analysis

**핵심 측정 포인트**:
```typescript
// 주요 랜드마크
- 어깨 (Shoulder): landmarks[11], [12]
- 팔꿈치 (Elbow): landmarks[13], [14]  
- 손목 (Wrist): landmarks[15], [16]
- 엉덩이 (Hip): landmarks[23], [24]

// 분석 로직
1. 팔꿈치 각도 < 90도 → '내려가는' 단계
2. 팔꿈치 각도 > 160도 → '올라가는' 단계 (1회 완료)
3. 어깨-엉덩이 정렬 체크 → 몸체 직선성
4. 손 위치 = 어깨 너비 → 올바른 자세
```

**폼 체크 기준**:
- ✅ 팔꿈치 90도 이상 굽히기 (-20점 if not)
- ✅ 몸체 직선 유지 (-15점 if not)  
- ✅ 손 어깨 너비로 배치 (-10점 if not)

### 2. Squat Analysis

**핵심 측정 포인트**:
```typescript
// 주요 랜드마크
- 엉덩이 (Hip): landmarks[23], [24]
- 무릎 (Knee): landmarks[25], [26]
- 발목 (Ankle): landmarks[27], [28]

// 분석 로직  
1. 무릎 각도 < 100도 → '앉는' 단계
2. 무릎 각도 > 160도 → '일어서는' 단계 (1회 완료)
3. 엉덩이 높이 < 무릎 높이 → 충분한 깊이
4. 무릎-발목 정렬 → 무릎 안쪽으로 모이지 않음
```

**폼 체크 기준**:
- ✅ 엉덩이가 무릎보다 낮게 (-25점 if not)
- ✅ 무릎이 발가락 방향 정렬 (-20점 if not)
- ✅ 등 곧게 펴기 (-15점 if not)

### 3. Plank Analysis

**핵심 측정 포인트**:
```typescript
// 주요 랜드마크
- 어깨 (Shoulder): landmarks[11], [12]
- 팔꿈치 (Elbow): landmarks[13], [14]
- 엉덩이 (Hip): landmarks[23], [24]  
- 발목 (Ankle): landmarks[27], [28]

// 분석 로직
1. 팔꿈치가 어깨 아래 위치 → 플랭크 자세 감지
2. 시작 시간부터 지속 시간 측정
3. 어깨-엉덩이-발목 직선 정렬 체크
4. 자세 무너지면 종료 시간 기록
```

**폼 체크 기준**:
- ✅ 엉덩이-어깨 수평 정렬 (-20점 if not)
- ✅ 팔꿈치 어깨 바로 아래 (-15점 if not)
- ✅ 몸체 직선 유지 (처짐/솟음 없음)

### 4. Deadlift Analysis

**핵심 측정 포인트**:
```typescript
// 주요 랜드마크
- 어깨 (Shoulder): landmarks[11], [12]
- 엉덩이 (Hip): landmarks[23], [24]
- 무릎 (Knee): landmarks[25], [26]

// 분석 로직
1. 엉덩이 각도 < 120도 → '숙이는' 단계  
2. 엉덩이 각도 > 160도 → '일어서는' 단계 (1회 완료)
3. 등의 중립 자세 유지 체크
4. 무릎이 발가락 뒤에 위치 체크
```

**폼 체크 기준**:
- ✅ 등 곧고 중립적 유지 (-25점 if not)
- ✅ 무릎이 발가락 뒤에 위치 (-20점 if not)  
- ✅ 엉덩이 힌지 동작 (-15점 if not)

## 🔧 Technical Implementation

### MediaPipe Integration

```typescript
// 1. 포즈 감지 초기화
const pose = new Pose({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
});

// 2. 설정
pose.setOptions({
  modelComplexity: 1,
  smoothLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

// 3. 결과 처리
pose.onResults((results) => {
  if (results.poseLandmarks) {
    const analysis = mediaPipeService.analyzePose({
      landmarks: results.poseLandmarks,
      timestamp: Date.now()
    });
  }
});
```

### Real-time Feedback System

```typescript
interface RealtimeFeedback {
  repCount: number;           // 현재 반복 횟수
  formScore: number;          // 폼 점수 (0-100)
  phase: string;              // 운동 단계
  feedback: string[];         // 실시간 피드백 메시지
  angles: Record<string, number>; // 관절 각도 정보
}
```

### Performance Metrics

```typescript
interface PerformanceData {
  totalReps: number;          // 총 반복 횟수
  averageFormScore: number;   // 평균 폼 점수
  exerciseDuration: number;   // 운동 지속 시간
  formIssues: {              // 폼 문제점 통계
    issue: string;
    frequency: number;
  }[];
  angleData: {               // 관절 각도 히스토리
    timestamp: number;
    angles: Record<string, number>;
  }[];
}
```

## 📊 Data Flow

```mermaid
graph TD
    A[Camera Feed] --> B[MediaPipe Pose Detection]
    B --> C[Landmark Extraction]
    C --> D[Exercise-Specific Analyzer]
    D --> E[Angle Calculations]
    D --> F[Rep Counting]  
    D --> G[Form Analysis]
    E --> H[Real-time Feedback]
    F --> H
    G --> H
    H --> I[UI Updates]
    H --> J[Performance Recording]
```

## 🎯 Accuracy Optimization

### 1. 각도 계산 정확도
- **벡터 기반 각도 계산**: atan2 함수 사용
- **노이즈 필터링**: 이동 평균 적용
- **임계값 튜닝**: 각 운동별 최적 임계값

### 2. 폼 분석 신뢰성  
- **다중 포인트 검증**: 여러 관절 동시 체크
- **시간적 연속성**: 단순 순간 값이 아닌 추세 분석
- **개인차 고려**: 사용자별 기준값 학습

### 3. 실시간 성능
- **최적화된 계산**: 필수 랜드마크만 사용
- **프레임 스킵**: 고주파수 처리 방지
- **메모리 관리**: 순환 버퍼로 데이터 관리

## 🔮 Future Enhancements

### 1. AI 기반 개선
- **머신러닝 폼 분석**: 더 정교한 패턴 인식
- **개인화 피드백**: 사용자별 맞춤 조언
- **예측 모델**: 부상 방지 예측

### 2. 확장 운동
- **풀업/친업**: 상체 운동 추가
- **런지**: 하체 운동 다양화  
- **버피**: 전신 복합 운동

### 3. 고급 기능
- **3D 분석**: 깊이 정보 활용
- **실시간 음성 피드백**: TTS 통합
- **소셜 기능**: 폼 점수 경쟁