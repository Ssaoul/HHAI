# AIHomeTraining API Interfaces & Contracts

**Version**: 1.0  
**Last Updated**: 2025-08-21  
**Pattern**: Interface Segregation with Domain-Driven Design

## 🎯 Interface Design Overview

The AIHomeTraining application uses **Interface Segregation Principles** to ensure clean contracts between layers, promoting testability, maintainability, and loose coupling.

## 🏗️ Core Service Interfaces

### 1. Authentication Service Interface

```typescript
interface IAuthenticationService {
  // Authentication Operations
  signIn(credentials: SignInCredentials): Promise<AuthResult>;
  signUp(userData: SignUpData): Promise<AuthResult>;
  signOut(): Promise<void>;
  
  // Session Management
  getCurrentUser(): Promise<User | null>;
  getSession(): Promise<Session | null>;
  refreshToken(): Promise<string>;
  
  // User State
  onAuthStateChange(callback: AuthStateChangeCallback): AuthStateSubscription;
  isAuthenticated(): boolean;
}

interface SignInCredentials {
  readonly email: string;
  readonly password: string;
}

interface SignUpData {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
  readonly agreeToTerms: boolean;
}

interface AuthResult {
  readonly success: boolean;
  readonly user?: User;
  readonly session?: Session;
  readonly error?: AuthError;
}

type AuthStateChangeCallback = (event: AuthEvent, session: Session | null) => void;
```

### 2. Workout Service Interface

```typescript
interface IWorkoutService {
  // Workout Management
  getWorkouts(filters?: WorkoutFilters): Promise<Workout[]>;
  getWorkoutById(id: string): Promise<Workout>;
  getWorkoutsByCategory(categoryId: string): Promise<Workout[]>;
  
  // Exercise Management
  getExercises(workoutId?: string): Promise<Exercise[]>;
  getExerciseById(id: string): Promise<Exercise>;
  
  // Session Management
  startWorkoutSession(workoutId: string): Promise<WorkoutSession>;
  updateWorkoutSession(sessionId: string, data: SessionUpdate): Promise<void>;
  completeWorkoutSession(sessionId: string, completion: SessionCompletion): Promise<void>;
  
  // Progress Tracking
  getWorkoutHistory(userId: string, limit?: number): Promise<WorkoutSession[]>;
  getWorkoutStats(userId: string): Promise<WorkoutStats>;
}

interface WorkoutFilters {
  readonly category?: string;
  readonly difficulty?: DifficultyLevel;
  readonly equipment?: EquipmentType[];
  readonly duration?: DurationRange;
}

interface WorkoutSession {
  readonly id: string;
  readonly workoutId: string;
  readonly userId: string;
  readonly startedAt: Date;
  readonly completedAt?: Date;
  readonly status: SessionStatus;
  readonly progress: SessionProgress;
}

interface SessionUpdate {
  readonly exerciseId: string;
  readonly setsCompleted: number;
  readonly repsCompleted: number;
  readonly notes?: string;
}

type SessionStatus = 'active' | 'paused' | 'completed' | 'cancelled';
```

### 3. User Profile Service Interface

```typescript
interface IUserProfileService {
  // Profile Management
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, data: ProfileUpdate): Promise<UserProfile>;
  deleteProfile(userId: string): Promise<void>;
  
  // Progress Tracking
  logProgress(userId: string, entry: ProgressEntry): Promise<void>;
  getProgressHistory(userId: string, dateRange?: DateRange): Promise<ProgressEntry[]>;
  getProgressStats(userId: string): Promise<ProgressStats>;
  
  // Preferences
  updatePreferences(userId: string, prefs: UserPreferences): Promise<void>;
  getPreferences(userId: string): Promise<UserPreferences>;
  
  // Achievements
  getAchievements(userId: string): Promise<Achievement[]>;
  unlockAchievement(userId: string, achievementId: string): Promise<void>;
}

interface UserProfile {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly preferences: UserPreferences;
  readonly stats: UserStats;
}

interface ProgressEntry {
  readonly date: Date;
  readonly weight?: number;
  readonly bodyFat?: number;
  readonly measurements?: BodyMeasurements;
  readonly notes?: string;
}

interface UserPreferences {
  readonly units: 'metric' | 'imperial';
  readonly notifications: NotificationSettings;
  readonly privacy: PrivacySettings;
  readonly workout: WorkoutPreferences;
}
```

### 4. AI Coach Service Interface

```typescript
interface IAICoachService {
  // Conversation Management
  sendMessage(userId: string, message: string): Promise<AIResponse>;
  getConversationHistory(userId: string, limit?: number): Promise<Conversation[]>;
  clearConversation(userId: string): Promise<void>;
  
  // Workout Recommendations
  getWorkoutRecommendations(userId: string, context: WorkoutContext): Promise<WorkoutRecommendation[]>;
  getExerciseAdvice(userId: string, exerciseId: string, context: ExerciseContext): Promise<ExerciseAdvice>;
  
  // Progress Analysis
  analyzeProgress(userId: string, timeframe: TimeFrame): Promise<ProgressAnalysis>;
  generateMotivationalMessage(userId: string, context: MotivationContext): Promise<string>;
  
  // Nutrition Support
  getNutritionAdvice(userId: string, context: NutritionContext): Promise<NutritionAdvice>;
}

interface AIResponse {
  readonly id: string;
  readonly message: string;
  readonly type: ResponseType;
  readonly timestamp: Date;
  readonly context?: ResponseContext;
  readonly suggestions?: string[];
}

interface WorkoutRecommendation {
  readonly workout: Workout;
  readonly score: number;
  readonly reasoning: string;
  readonly adaptations?: string[];
}

type ResponseType = 'text' | 'workout' | 'nutrition' | 'motivation' | 'analysis';
```

### 5. MediaPipe Service Interface

```typescript
interface IMediaPipeService {
  // Initialization & Configuration
  initialize(config: MediaPipeConfig): Promise<InitializationResult>;
  updateConfiguration(config: Partial<MediaPipeConfig>): Promise<void>;
  getConfiguration(): MediaPipeConfig;
  
  // Pose Detection
  detectPose(frameData: FrameData): Promise<PoseDetectionResult>;
  detectPoseBatch(frames: FrameData[]): Promise<PoseDetectionResult[]>;
  
  // Model Management
  loadModel(modelType: ModelType): Promise<void>;
  unloadModel(): Promise<void>;
  getModelInfo(): ModelInfo;
  
  // Performance Optimization
  optimizeForDevice(deviceCapabilities: DeviceCapabilities): MediaPipeConfig;
  getPerformanceMetrics(): PerformanceMetrics;
  
  // Lifecycle
  start(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  cleanup(): Promise<void>;
}

interface PoseDetectionResult {
  readonly landmarks: PoseLandmark[];
  readonly confidence: number;
  readonly processingTime: number;
  readonly frameInfo: FrameInfo;
  readonly timestamp: number;
}

interface PoseLandmark {
  readonly type: LandmarkType;
  readonly position: Point3D;
  readonly visibility: number;
  readonly presence: number;
}

interface InitializationResult {
  readonly success: boolean;
  readonly modelLoaded: boolean;
  readonly deviceCompatible: boolean;
  readonly optimizedConfig: MediaPipeConfig;
  readonly warnings: string[];
}
```

### 6. Device Monitoring Service Interface

```typescript
interface IDeviceMonitoringService {
  // State Monitoring
  getCurrentState(): DeviceState;
  getPerformanceMetrics(): DevicePerformanceMetrics;
  getDeviceCapabilities(): Promise<DeviceCapabilities>;
  
  // Event Subscription
  addStateListener(listener: DeviceStateListener): void;
  removeStateListener(listener: DeviceStateListener): void;
  onPerformanceThresholdExceeded(callback: PerformanceAlertCallback): void;
  
  // Optimization
  getOptimizationRecommendation(): OptimizationRecommendation;
  applyOptimizations(recommendations: OptimizationAction[]): Promise<void>;
  
  // Lifecycle
  startMonitoring(): void;
  stopMonitoring(): void;
  resetMetrics(): void;
}

interface DeviceState {
  readonly batteryLevel: number;
  readonly thermalState: ThermalState;
  readonly memoryPressure: MemoryPressureLevel;
  readonly networkState: NetworkState;
  readonly isCharging: boolean;
  readonly isLowPowerMode: boolean;
  readonly timestamp: number;
}

interface OptimizationRecommendation {
  readonly urgency: 'low' | 'medium' | 'high' | 'critical';
  readonly category: OptimizationCategory;
  readonly description: string;
  readonly actions: OptimizationAction[];
  readonly expectedImpact: PerformanceImpact;
}

type DeviceStateListener = (state: DeviceState, previousState: DeviceState) => void;
type PerformanceAlertCallback = (metric: PerformanceMetric, threshold: number, currentValue: number) => void;
```

## 🎨 UI Component Interfaces

### 1. Screen Component Interface

```typescript
interface IScreenComponent<TProps = {}, TState = {}> {
  // Component Lifecycle
  readonly props: TProps;
  readonly state: TState;
  
  // Data Management
  loadData(): Promise<void>;
  refreshData(): Promise<void>;
  handleError(error: Error): void;
  
  // Navigation
  navigate(destination: NavigationDestination, params?: NavigationParams): void;
  goBack(): void;
  
  // UI State
  setLoading(isLoading: boolean): void;
  showError(message: string): void;
  showSuccess(message: string): void;
}

interface ScreenProps {
  readonly navigation: NavigationProp;
  readonly route: RouteProp;
}

interface ScreenState {
  readonly loading: boolean;
  readonly error: Error | null;
  readonly refreshing: boolean;
}
```

### 2. Form Component Interface

```typescript
interface IFormComponent<TData = Record<string, any>> {
  // Form State
  readonly data: TData;
  readonly errors: FormErrors<TData>;
  readonly isValid: boolean;
  readonly isDirty: boolean;
  
  // Form Operations
  setValue<K extends keyof TData>(field: K, value: TData[K]): void;
  setValues(data: Partial<TData>): void;
  validate(): Promise<ValidationResult>;
  submit(): Promise<SubmissionResult>;
  reset(): void;
  
  // Validation
  validateField<K extends keyof TData>(field: K): Promise<FieldValidationResult>;
  clearErrors(): void;
  setError<K extends keyof TData>(field: K, error: string): void;
}

interface ValidationRule<T = any> {
  readonly name: string;
  readonly validator: (value: T) => boolean | string | Promise<boolean | string>;
  readonly message?: string;
}

interface FieldValidationResult {
  readonly valid: boolean;
  readonly error?: string;
}
```

## 🗃️ Data Repository Interfaces

### 1. Base Repository Interface

```typescript
interface IRepository<T, TKey = string> {
  // CRUD Operations
  findById(id: TKey): Promise<T | null>;
  findMany(criteria?: SearchCriteria<T>): Promise<T[]>;
  create(entity: Omit<T, 'id'>): Promise<T>;
  update(id: TKey, updates: Partial<T>): Promise<T>;
  delete(id: TKey): Promise<void>;
  
  // Query Operations
  count(criteria?: SearchCriteria<T>): Promise<number>;
  exists(id: TKey): Promise<boolean>;
  
  // Batch Operations
  createMany(entities: Omit<T, 'id'>[]): Promise<T[]>;
  updateMany(updates: BatchUpdate<T>[]): Promise<void>;
  deleteMany(ids: TKey[]): Promise<void>;
}

interface SearchCriteria<T> {
  readonly where?: WhereClause<T>;
  readonly orderBy?: OrderByClause<T>;
  readonly limit?: number;
  readonly offset?: number;
}

interface BatchUpdate<T> {
  readonly id: string;
  readonly data: Partial<T>;
}
```

### 2. Workout Repository Interface

```typescript
interface IWorkoutRepository extends IRepository<Workout> {
  // Specialized Queries
  findByCategory(categoryId: string): Promise<Workout[]>;
  findByDifficulty(level: DifficultyLevel): Promise<Workout[]>;
  findByEquipment(equipment: EquipmentType[]): Promise<Workout[]>;
  findFeatured(): Promise<Workout[]>;
  
  // User-specific
  findFavorites(userId: string): Promise<Workout[]>;
  findRecentlyUsed(userId: string, limit?: number): Promise<Workout[]>;
  findRecommended(userId: string): Promise<Workout[]>;
  
  // Statistics
  getPopularWorkouts(timeframe?: TimeFrame): Promise<WorkoutPopularity[]>;
  getWorkoutStatistics(workoutId: string): Promise<WorkoutStatistics>;
}
```

### 3. User Repository Interface

```typescript
interface IUserRepository extends IRepository<UserProfile> {
  // Authentication Support
  findByEmail(email: string): Promise<UserProfile | null>;
  createFromAuth(authUser: AuthUser): Promise<UserProfile>;
  
  // Profile Management
  updateLastActive(userId: string): Promise<void>;
  incrementWorkoutCount(userId: string): Promise<void>;
  
  // Privacy & Security
  anonymizeUser(userId: string): Promise<void>;
  exportUserData(userId: string): Promise<UserDataExport>;
}
```

## 🔄 Event System Interfaces

### 1. Event Publisher Interface

```typescript
interface IEventPublisher {
  publish<T>(event: DomainEvent<T>): Promise<void>;
  publishMany<T>(events: DomainEvent<T>[]): Promise<void>;
}

interface DomainEvent<TData = any> {
  readonly id: string;
  readonly type: string;
  readonly aggregateId: string;
  readonly data: TData;
  readonly timestamp: Date;
  readonly version: number;
}
```

### 2. Event Subscriber Interface

```typescript
interface IEventSubscriber<TEvent = DomainEvent> {
  readonly eventTypes: string[];
  handle(event: TEvent): Promise<void>;
  canHandle(event: TEvent): boolean;
}
```

## 🧪 Testing Interfaces

### 1. Service Test Interface

```typescript
interface IServiceTest<TService> {
  // Setup & Teardown
  setup(): Promise<void>;
  teardown(): Promise<void>;
  
  // Test Utilities
  createMockService(): TService;
  createTestData(): TestDataSet;
  assertServiceBehavior(expected: ExpectedBehavior, actual: ActualBehavior): void;
  
  // Integration Helpers
  mockExternalDependencies(): void;
  restoreExternalDependencies(): void;
}

interface TestDataSet {
  readonly users: UserProfile[];
  readonly workouts: Workout[];
  readonly sessions: WorkoutSession[];
  readonly exercises: Exercise[];
}
```

### 2. Component Test Interface

```typescript
interface IComponentTest<TComponent> {
  // Rendering
  render(props?: ComponentProps): RenderResult;
  renderWithProviders(props?: ComponentProps, providers?: TestProviders): RenderResult;
  
  // Interaction
  fireEvent(element: Element, event: Event): void;
  waitForElement(selector: string, timeout?: number): Promise<Element>;
  
  // Assertions
  assertComponentRenders(): void;
  assertPropsHandled(props: ComponentProps): void;
  assertEventsEmitted(expectedEvents: ComponentEvent[]): void;
}
```

## 🔧 Configuration Interfaces

### 1. Application Configuration Interface

```typescript
interface IApplicationConfig {
  // Environment
  readonly environment: Environment;
  readonly version: string;
  readonly buildNumber: string;
  
  // External Services
  readonly supabase: SupabaseConfig;
  readonly analytics: AnalyticsConfig;
  readonly crashReporting: CrashReportingConfig;
  
  // Features
  readonly features: FeatureFlags;
  
  // Performance
  readonly performance: PerformanceConfig;
  
  // Security
  readonly security: SecurityConfig;
}

interface FeatureFlags {
  readonly enableAdvancedAnalytics: boolean;
  readonly enablePushNotifications: boolean;
  readonly enableOfflineMode: boolean;
  readonly enableBetaFeatures: boolean;
}
```

### 2. Service Configuration Interface

```typescript
interface IServiceConfig {
  // Connection Settings
  readonly timeout: number;
  readonly retryPolicy: RetryPolicy;
  readonly rateLimiting: RateLimitConfig;
  
  // Caching
  readonly cacheStrategy: CacheStrategy;
  readonly cacheTtl: number;
  
  // Error Handling
  readonly errorHandling: ErrorHandlingConfig;
  
  // Monitoring
  readonly monitoring: MonitoringConfig;
}
```

## 📊 Analytics Interfaces

### 1. Analytics Service Interface

```typescript
interface IAnalyticsService {
  // Event Tracking
  trackEvent(event: AnalyticsEvent): void;
  trackUserAction(action: UserAction): void;
  trackScreenView(screenName: string, properties?: ScreenProperties): void;
  
  // User Properties
  setUserProperties(properties: UserProperties): void;
  setUserId(userId: string): void;
  
  // Performance
  startPerformanceTrace(name: string): PerformanceTrace;
  recordPerformanceMetric(name: string, value: number, unit?: string): void;
  
  // Error Tracking
  recordError(error: Error, context?: ErrorContext): void;
  recordCrash(crash: CrashReport): void;
}

interface AnalyticsEvent {
  readonly name: string;
  readonly properties?: Record<string, any>;
  readonly timestamp?: Date;
}
```

These interfaces provide a comprehensive contract system for the AIHomeTraining application, ensuring type safety, testability, and clear separation of concerns across all architectural layers.