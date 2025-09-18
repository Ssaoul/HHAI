# AI Home Training - API Design & Data Flow Architecture

## 🚀 Overview

The AI Home Training app implements a **service-oriented architecture** with clear API boundaries, standardized data flows, and robust error handling patterns.

## 📊 API Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT API LAYER                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   Auth Service  │  │ Workout Service │  │Progress Service │ │
│  │                 │  │                 │  │                 │ │
│  │ • signUp()      │  │ • getWorkouts() │  │ • getProgress() │ │
│  │ • signIn()      │  │ • getWorkout()  │  │ • saveProgress()│ │
│  │ • signOut()     │  │ • startSession()│  │ • getStats()    │ │
│  │ • getProfile()  │  │ • searchWork()  │  │ • getHistory()  │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │ AI Coach Service│  │ Exercise Service│  │  Profile Service│ │
│  │                 │  │                 │  │                 │ │
│  │ • sendMessage() │  │ • getExercise() │  │ • updateProfile│ │
│  │ • getHistory()  │  │ • getInstruct() │  │ • uploadAvatar()│ │
│  │ • getResponse() │  │ • getMuscles()  │  │ • getSettings() │ │
│  │ • saveConvo()   │  │ • getEquipment()│  │ • setFitLevel() │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                      SUPABASE CLIENT                            │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    Core API Client                          │ │
│  │                                                             │ │
│  │ • auth.signUp()     • from().select()    • storage.upload()│ │
│  │ • auth.signIn()     • from().insert()    • storage.list()  │ │
│  │ • auth.signOut()    • from().update()    • storage.remove()│ │
│  │ • auth.getUser()    • from().delete()    • realtime.on()   │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                   │
                                   │ REST API / GraphQL / WebSocket
                                   │
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE BACKEND                           │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │  Auth Service   │  │  Database API   │  │ Storage Service │ │
│  │                 │  │                 │  │                 │ │
│  │ • JWT Auth      │  │ • PostgreSQL    │  │ • File Upload   │ │
│  │ • User Mgmt     │  │ • REST API      │  │ • Image Process │ │
│  │ • Policies      │  │ • GraphQL       │  │ • CDN Delivery  │ │
│  │ • Sessions      │  │ • Row Level Sec │  │ • Access Control│ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                  Real-time Engine                           │ │
│  │                                                             │ │
│  │ • WebSocket Server   • Pub/Sub System   • Event Broadcasting│ │
│  │ • Live Subscriptions • Change Detection • Multi-client Sync │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## 🛠️ Service Layer Design

### **Base Service Class**
```typescript
abstract class BaseService {
  protected client: SupabaseClient;
  
  constructor() {
    this.client = supabase;
  }
  
  protected async handleResponse<T>(
    promise: Promise<PostgrestResponse<T>>
  ): Promise<T> {
    const { data, error } = await promise;
    if (error) throw new APIError(error.message, error.code);
    return data as T;
  }
  
  protected handleRealtimeError(error: any): void {
    console.error('Realtime error:', error);
    // Implement retry logic or fallback
  }
}
```

### **Authentication Service**
```typescript
interface AuthService {
  // Core Authentication
  signUp(email: string, password: string, metadata?: UserMetadata): Promise<AuthUser>;
  signIn(email: string, password: string): Promise<AuthUser>;
  signOut(): Promise<void>;
  
  // Session Management
  getSession(): Promise<Session | null>;
  refreshSession(): Promise<Session>;
  onAuthStateChange(callback: AuthChangeCallback): Subscription;
  
  // Profile Management
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, updates: ProfileUpdates): Promise<UserProfile>;
  createProfile(userData: CreateProfileData): Promise<UserProfile>;
}

// Implementation
class SupabaseAuthService extends BaseService implements AuthService {
  async signUp(email: string, password: string, metadata = {}) {
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: { data: metadata }
    });
    
    if (error) throw new AuthError(error.message);
    return data.user;
  }
  
  async getProfile(userId: string) {
    return this.handleResponse(
      this.client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
    );
  }
}
```

### **Workout Service**
```typescript
interface WorkoutService {
  // Workout Discovery
  getWorkouts(filters?: WorkoutFilters): Promise<Workout[]>;
  getWorkoutsByCategory(categoryId: string): Promise<Workout[]>;
  searchWorkouts(query: string): Promise<Workout[]>;
  getWorkoutDetail(workoutId: string): Promise<WorkoutDetail>;
  
  // Categories
  getCategories(): Promise<WorkoutCategory[]>;
  
  // Sessions
  startWorkoutSession(workoutId: string, userId: string): Promise<WorkoutSession>;
  updateSession(sessionId: string, updates: SessionUpdates): Promise<WorkoutSession>;
  completeSession(sessionId: string, completionData: SessionCompletion): Promise<void>;
  
  // User History
  getUserSessions(userId: string, limit?: number): Promise<WorkoutSession[]>;
  getSessionStats(userId: string): Promise<SessionStats>;
}

// Implementation with caching
class SupabaseWorkoutService extends BaseService implements WorkoutService {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  
  async getWorkouts(filters: WorkoutFilters = {}) {
    const cacheKey = `workouts_${JSON.stringify(filters)}`;
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;
    
    let query = this.client
      .from('workouts')
      .select(`
        *,
        workout_categories(name, icon, color),
        workout_exercises(count)
      `);
    
    if (filters.difficulty) {
      query = query.eq('difficulty', filters.difficulty);
    }
    
    if (filters.categoryId) {
      query = query.eq('category_id', filters.categoryId);
    }
    
    const data = await this.handleResponse(query);
    this.setCachedData(cacheKey, data);
    return data;
  }
  
  private getCachedData(key: string) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }
  
  private setCachedData(key: string, data: any) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}
```

### **AI Coach Service**
```typescript
interface AICoachService {
  sendMessage(userId: string, message: string): Promise<AIResponse>;
  getConversationHistory(userId: string, limit?: number): Promise<Conversation[]>;
  generateResponse(context: ConversationContext): Promise<string>;
  saveConversation(userId: string, message: string, response: string): Promise<void>;
}

class AICoachServiceImpl extends BaseService implements AICoachService {
  async sendMessage(userId: string, message: string) {
    // Save user message
    await this.saveMessage(userId, message, 'user');
    
    // Generate AI response
    const response = await this.generateResponse({ userId, message });
    
    // Save AI response
    await this.saveMessage(userId, response, 'assistant');
    
    return { message, response, timestamp: new Date() };
  }
  
  async generateResponse(context: ConversationContext): Promise<string> {
    // Context-aware response generation
    const { userId, message } = context;
    
    // Get user profile for personalization
    const profile = await this.getUserContext(userId);
    
    // Generate contextual response
    return this.processMessage(message, profile);
  }
  
  private processMessage(message: string, userContext: UserContext): string {
    // Intelligent response logic based on message content and user context
    // This would integrate with AI service or local processing
    const input = message.toLowerCase();
    
    if (input.includes('workout') || input.includes('exercise')) {
      return this.generateWorkoutAdvice(userContext);
    } else if (input.includes('nutrition') || input.includes('diet')) {
      return this.generateNutritionAdvice(userContext);
    } else if (input.includes('motivation')) {
      return this.generateMotivationMessage(userContext);
    }
    
    return this.generateGeneralResponse();
  }
}
```

## 📊 Data Flow Patterns

### **Request/Response Pattern**
```typescript
// Standard API Request Flow
User Interaction
    ↓
Component Event Handler
    ↓
Service Method Call
    ↓ (with loading state)
Supabase Client Request
    ↓ (HTTP/WebSocket)
Backend Processing
    ↓ (Database/Storage)
Response Processing
    ↓ (error handling)
State Update
    ↓
UI Re-render
```

### **Real-time Data Flow**
```typescript
// Real-time Subscription Pattern
Component Mount
    ↓
Subscribe to Table Changes
    ↓
Supabase Realtime Connection
    ↓ (WebSocket)
Database Change Event
    ↓
Callback Function Execution
    ↓
Local State Update
    ↓
Optimistic UI Update
```

### **Optimistic Update Pattern**
```typescript
// Optimistic Update Flow
const updateWorkoutSession = async (sessionId: string, updates: SessionUpdates) => {
  // 1. Optimistically update UI
  const optimisticUpdate = { ...currentSession, ...updates };
  setSession(optimisticUpdate);
  
  try {
    // 2. Send request to backend
    const updatedSession = await workoutService.updateSession(sessionId, updates);
    
    // 3. Confirm with real data
    setSession(updatedSession);
  } catch (error) {
    // 4. Rollback on error
    setSession(currentSession);
    showError('Failed to update session');
  }
};
```

## 🔄 API Integration Patterns

### **Custom Hooks for Data Management**
```typescript
// Workout Data Hook
const useWorkouts = (filters?: WorkoutFilters) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const loadWorkouts = async () => {
      try {
        setLoading(true);
        const data = await workoutService.getWorkouts(filters);
        setWorkouts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    loadWorkouts();
  }, [filters]);
  
  const refetch = useCallback(() => {
    loadWorkouts();
  }, [filters]);
  
  return { workouts, loading, error, refetch };
};

// Real-time Hook
const useRealtimeWorkouts = (userId: string) => {
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  
  useEffect(() => {
    const subscription = supabase
      .from('workout_sessions')
      .on('INSERT', (payload) => {
        if (payload.new.user_id === userId) {
          setSessions(prev => [...prev, payload.new]);
        }
      })
      .on('UPDATE', (payload) => {
        if (payload.new.user_id === userId) {
          setSessions(prev => 
            prev.map(session => 
              session.id === payload.new.id ? payload.new : session
            )
          );
        }
      })
      .subscribe();
    
    return () => subscription.unsubscribe();
  }, [userId]);
  
  return sessions;
};
```

### **Error Handling Architecture**
```typescript
// Centralized Error Types
class APIError extends Error {
  constructor(message: string, public code?: string, public statusCode?: number) {
    super(message);
    this.name = 'APIError';
  }
}

class AuthError extends APIError {
  constructor(message: string) {
    super(message, 'AUTH_ERROR');
    this.name = 'AuthError';
  }
}

class NetworkError extends APIError {
  constructor(message: string) {
    super(message, 'NETWORK_ERROR');
    this.name = 'NetworkError';
  }
}

// Global Error Handler
const handleAPIError = (error: unknown): string => {
  if (error instanceof AuthError) {
    // Handle auth errors (redirect to login, etc.)
    return 'Authentication failed. Please log in again.';
  } else if (error instanceof NetworkError) {
    // Handle network errors
    return 'Network error. Please check your connection.';
  } else if (error instanceof APIError) {
    return error.message;
  } else {
    // Log unexpected errors
    console.error('Unexpected error:', error);
    return 'An unexpected error occurred. Please try again.';
  }
};
```

### **Caching Strategy**
```typescript
// Multi-level Caching
interface CacheManager {
  memory: MemoryCache;    // Short-term, fast access
  storage: StorageCache;  // Persistent, device storage
  network: NetworkCache;  // Supabase-managed cache
}

class CacheManager implements CacheManager {
  async get<T>(key: string): Promise<T | null> {
    // 1. Check memory cache first
    let data = await this.memory.get<T>(key);
    if (data) return data;
    
    // 2. Check storage cache
    data = await this.storage.get<T>(key);
    if (data) {
      // Promote to memory cache
      await this.memory.set(key, data, 5 * 60 * 1000); // 5 minutes
      return data;
    }
    
    return null;
  }
  
  async set<T>(key: string, data: T, ttl?: number): Promise<void> {
    // Set in both memory and storage
    await Promise.all([
      this.memory.set(key, data, ttl),
      this.storage.set(key, data, ttl)
    ]);
  }
  
  async invalidate(pattern: string): Promise<void> {
    await Promise.all([
      this.memory.invalidate(pattern),
      this.storage.invalidate(pattern)
    ]);
  }
}
```

## 📈 Performance Optimizations

### **Request Batching**
```typescript
// Batch multiple requests
const batchRequests = async (requests: APIRequest[]) => {
  const batchSize = 5;
  const results = [];
  
  for (let i = 0; i < requests.length; i += batchSize) {
    const batch = requests.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(
      batch.map(request => executeRequest(request))
    );
    results.push(...batchResults);
  }
  
  return results;
};
```

### **Pagination Strategy**
```typescript
// Infinite Scroll Pagination
const useInfiniteWorkouts = () => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const loadMore = async () => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    try {
      const offset = workouts.length;
      const newWorkouts = await workoutService.getWorkouts({
        offset,
        limit: 20
      });
      
      setWorkouts(prev => [...prev, ...newWorkouts]);
      setHasMore(newWorkouts.length === 20);
    } catch (error) {
      console.error('Failed to load more workouts:', error);
    } finally {
      setLoading(false);
    }
  };
  
  return { workouts, loadMore, hasMore, loading };
};
```

This API design ensures scalable, maintainable, and performant data operations while providing a clean interface between the UI and backend services.