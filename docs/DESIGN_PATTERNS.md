# AI Home Training - Design Patterns & Best Practices

## 🎯 Design Patterns Overview

The AI Home Training app implements proven design patterns that promote **maintainability**, **scalability**, and **code reusability** while following React Native and mobile development best practices.

## 🏗️ Architectural Patterns

### **1. Layered Architecture Pattern**

**Structure**: Presentation → Business → Data Access → Data Storage

```typescript
// Example Implementation
┌─────────────────────────┐
│   Presentation Layer    │ ← Screens, Components
├─────────────────────────┤
│    Business Layer       │ ← Hooks, Services, Utils
├─────────────────────────┤
│  Data Access Layer      │ ← API Clients, Adapters
├─────────────────────────┤
│    Data Layer          │ ← Supabase, Local Storage
└─────────────────────────┘

// Screen Component (Presentation)
const WorkoutsScreen = () => {
  const { workouts, loading, error } = useWorkouts(); // Business Layer
  return <WorkoutList workouts={workouts} />; // UI
};

// Custom Hook (Business Layer)
const useWorkouts = () => {
  const workoutService = useWorkoutService(); // Data Access
  // Business logic here
};

// Service (Data Access Layer)
class WorkoutService {
  constructor(private client: SupabaseClient) {} // Data Layer
  async getWorkouts() { /* API calls */ }
}
```

**Benefits**:
- Clear separation of concerns
- Easy to test individual layers
- Flexible to change implementation details
- Scalable architecture

### **2. Model-View-Controller (MVC) Pattern**

```typescript
// Model: Data structures and business logic
interface Workout {
  id: string;
  name: string;
  difficulty: 'easy' | 'medium' | 'hard';
  duration_minutes: number;
}

class WorkoutModel {
  static validate(workout: Partial<Workout>): boolean {
    return !!(workout.name && workout.difficulty && workout.duration_minutes > 0);
  }
  
  static calculateCalories(workout: Workout, userWeight: number): number {
    const multiplier = { easy: 0.5, medium: 0.7, hard: 1.0 };
    return workout.duration_minutes * userWeight * 0.1 * multiplier[workout.difficulty];
  }
}

// View: UI Components
const WorkoutCard: React.FC<{ workout: Workout; onPress: () => void }> = ({
  workout,
  onPress
}) => (
  <TouchableOpacity onPress={onPress}>
    <Text>{workout.name}</Text>
    <Text>{workout.difficulty}</Text>
  </TouchableOpacity>
);

// Controller: Screen logic
const WorkoutsScreen = () => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  
  const handleWorkoutPress = (workout: Workout) => {
    // Navigation and business logic
    navigation.navigate('WorkoutDetail', { workoutId: workout.id });
  };
  
  return (
    <FlatList
      data={workouts}
      renderItem={({ item }) => (
        <WorkoutCard workout={item} onPress={() => handleWorkoutPress(item)} />
      )}
    />
  );
};
```

## 🔧 Creational Patterns

### **Factory Pattern**
```typescript
// Service Factory
interface APIService {
  get<T>(endpoint: string): Promise<T>;
  post<T>(endpoint: string, data: any): Promise<T>;
}

class ServiceFactory {
  static createAPIService(type: 'supabase' | 'rest'): APIService {
    switch (type) {
      case 'supabase':
        return new SupabaseService();
      case 'rest':
        return new RESTService();
      default:
        throw new Error(`Unsupported service type: ${type}`);
    }
  }
}

// Usage
const apiService = ServiceFactory.createAPIService('supabase');
```

### **Builder Pattern**
```typescript
// Query Builder for complex database queries
class WorkoutQueryBuilder {
  private query: any;
  
  constructor(private client: SupabaseClient) {
    this.query = client.from('workouts');
  }
  
  filterByCategory(categoryId: string): this {
    this.query = this.query.eq('category_id', categoryId);
    return this;
  }
  
  filterByDifficulty(difficulty: string): this {
    this.query = this.query.eq('difficulty', difficulty);
    return this;
  }
  
  includeExercises(): this {
    this.query = this.query.select(`
      *,
      workout_exercises(
        *,
        exercises(*)
      )
    `);
    return this;
  }
  
  orderBy(field: string, ascending = true): this {
    this.query = this.query.order(field, { ascending });
    return this;
  }
  
  limit(count: number): this {
    this.query = this.query.limit(count);
    return this;
  }
  
  async execute<T>(): Promise<T> {
    const { data, error } = await this.query;
    if (error) throw error;
    return data as T;
  }
}

// Usage
const workouts = await new WorkoutQueryBuilder(supabase)
  .filterByCategory('strength')
  .filterByDifficulty('medium')
  .includeExercises()
  .orderBy('name')
  .limit(10)
  .execute<Workout[]>();
```

### **Singleton Pattern**
```typescript
// Configuration Manager
class ConfigManager {
  private static instance: ConfigManager;
  private config: AppConfig;
  
  private constructor() {
    this.config = this.loadConfig();
  }
  
  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }
  
  get(key: string): any {
    return this.config[key];
  }
  
  set(key: string, value: any): void {
    this.config[key] = value;
    this.saveConfig();
  }
  
  private loadConfig(): AppConfig {
    // Load from AsyncStorage or default values
    return DEFAULT_CONFIG;
  }
  
  private saveConfig(): void {
    // Save to AsyncStorage
  }
}

// Usage
const config = ConfigManager.getInstance();
const apiUrl = config.get('API_URL');
```

## 🔄 Behavioral Patterns

### **Observer Pattern (Event System)**
```typescript
// Event Manager for app-wide communication
type EventCallback<T = any> = (data: T) => void;

class EventManager {
  private listeners: Map<string, EventCallback[]> = new Map();
  
  on<T>(event: string, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
    
    // Return unsubscribe function
    return () => this.off(event, callback);
  }
  
  off<T>(event: string, callback: EventCallback<T>): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }
  
  emit<T>(event: string, data?: T): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }
}

// Global instance
export const eventManager = new EventManager();

// Usage in components
const WorkoutScreen = () => {
  useEffect(() => {
    const unsubscribe = eventManager.on('workout:completed', (workout) => {
      showSuccessMessage(`Completed: ${workout.name}`);
    });
    
    return unsubscribe;
  }, []);
};

// Emit from service
class WorkoutService {
  async completeWorkout(workoutId: string) {
    // Complete workout logic
    eventManager.emit('workout:completed', workout);
  }
}
```

### **Strategy Pattern**
```typescript
// AI Response Strategy
interface AIResponseStrategy {
  generateResponse(context: ConversationContext): Promise<string>;
}

class WorkoutAdviceStrategy implements AIResponseStrategy {
  async generateResponse(context: ConversationContext): Promise<string> {
    const { userMessage, userProfile } = context;
    // Generate workout-specific advice
    return `Based on your ${userProfile.fitnessLevel} level, I recommend...`;
  }
}

class NutritionAdviceStrategy implements AIResponseStrategy {
  async generateResponse(context: ConversationContext): Promise<string> {
    // Generate nutrition advice
    return "For optimal results, focus on...";
  }
}

class MotivationStrategy implements AIResponseStrategy {
  async generateResponse(context: ConversationContext): Promise<string> {
    // Generate motivational message
    return "You're doing great! Remember...";
  }
}

// AI Coach Service using Strategy Pattern
class AICoachService {
  private strategies = new Map<string, AIResponseStrategy>([
    ['workout', new WorkoutAdviceStrategy()],
    ['nutrition', new NutritionAdviceStrategy()],
    ['motivation', new MotivationStrategy()],
  ]);
  
  async generateResponse(context: ConversationContext): Promise<string> {
    const intent = this.detectIntent(context.userMessage);
    const strategy = this.strategies.get(intent) || this.strategies.get('motivation');
    return strategy!.generateResponse(context);
  }
  
  private detectIntent(message: string): string {
    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('workout') || lowerMessage.includes('exercise')) {
      return 'workout';
    } else if (lowerMessage.includes('nutrition') || lowerMessage.includes('diet')) {
      return 'nutrition';
    }
    return 'motivation';
  }
}
```

### **Command Pattern**
```typescript
// Undo/Redo functionality
interface Command {
  execute(): Promise<void>;
  undo(): Promise<void>;
  description: string;
}

class AddProgressEntryCommand implements Command {
  description: string;
  
  constructor(
    private service: ProgressService,
    private userId: string,
    private entry: ProgressEntry,
    private previousEntry?: ProgressEntry
  ) {
    this.description = `Add progress entry for ${entry.date}`;
  }
  
  async execute(): Promise<void> {
    await this.service.addEntry(this.userId, this.entry);
  }
  
  async undo(): Promise<void> {
    await this.service.removeEntry(this.userId, this.entry.date);
    if (this.previousEntry) {
      await this.service.addEntry(this.userId, this.previousEntry);
    }
  }
}

class CommandManager {
  private history: Command[] = [];
  private currentIndex = -1;
  
  async executeCommand(command: Command): Promise<void> {
    try {
      await command.execute();
      
      // Remove any commands after current index (for redo scenarios)
      this.history = this.history.slice(0, this.currentIndex + 1);
      this.history.push(command);
      this.currentIndex++;
    } catch (error) {
      throw error;
    }
  }
  
  async undo(): Promise<boolean> {
    if (this.currentIndex >= 0) {
      const command = this.history[this.currentIndex];
      await command.undo();
      this.currentIndex--;
      return true;
    }
    return false;
  }
  
  async redo(): Promise<boolean> {
    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      const command = this.history[this.currentIndex];
      await command.execute();
      return true;
    }
    return false;
  }
  
  canUndo(): boolean {
    return this.currentIndex >= 0;
  }
  
  canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }
}
```

## 🔌 Structural Patterns

### **Adapter Pattern**
```typescript
// Legacy API Adapter
interface ModernWorkoutAPI {
  getWorkouts(filters: WorkoutFilters): Promise<Workout[]>;
  getWorkout(id: string): Promise<WorkoutDetail>;
}

class LegacyWorkoutAPI {
  async fetchWorkouts(category: string, difficulty: string): Promise<any[]> {
    // Legacy API format
  }
  
  async fetchWorkoutDetails(id: string): Promise<any> {
    // Legacy API format
  }
}

class WorkoutAPIAdapter implements ModernWorkoutAPI {
  constructor(private legacyAPI: LegacyWorkoutAPI) {}
  
  async getWorkouts(filters: WorkoutFilters): Promise<Workout[]> {
    const legacyData = await this.legacyAPI.fetchWorkouts(
      filters.category || '',
      filters.difficulty || ''
    );
    
    // Transform legacy format to modern format
    return legacyData.map(item => ({
      id: item.workout_id,
      name: item.workout_name,
      difficulty: item.level,
      duration_minutes: item.duration,
      // ... other transformations
    }));
  }
  
  async getWorkout(id: string): Promise<WorkoutDetail> {
    const legacyData = await this.legacyAPI.fetchWorkoutDetails(id);
    
    return {
      id: legacyData.workout_id,
      name: legacyData.workout_name,
      exercises: legacyData.exercises.map(ex => ({
        id: ex.exercise_id,
        name: ex.exercise_name,
        // ... transformations
      })),
    };
  }
}
```

### **Decorator Pattern**
```typescript
// API Request Decorators
interface APIClient {
  request<T>(config: RequestConfig): Promise<T>;
}

class BaseAPIClient implements APIClient {
  async request<T>(config: RequestConfig): Promise<T> {
    // Base implementation
    const response = await fetch(config.url, config);
    return response.json();
  }
}

// Logging Decorator
class LoggingAPIClient implements APIClient {
  constructor(private client: APIClient) {}
  
  async request<T>(config: RequestConfig): Promise<T> {
    console.log(`API Request: ${config.method} ${config.url}`);
    const start = Date.now();
    
    try {
      const result = await this.client.request<T>(config);
      console.log(`API Success: ${Date.now() - start}ms`);
      return result;
    } catch (error) {
      console.error(`API Error: ${error.message}`);
      throw error;
    }
  }
}

// Retry Decorator
class RetryAPIClient implements APIClient {
  constructor(
    private client: APIClient,
    private maxRetries: number = 3,
    private retryDelay: number = 1000
  ) {}
  
  async request<T>(config: RequestConfig): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return await this.client.request<T>(config);
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === this.maxRetries) {
          break;
        }
        
        // Exponential backoff
        await this.delay(this.retryDelay * Math.pow(2, attempt - 1));
      }
    }
    
    throw lastError!;
  }
  
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Caching Decorator
class CachingAPIClient implements APIClient {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly TTL = 5 * 60 * 1000; // 5 minutes
  
  constructor(private client: APIClient) {}
  
  async request<T>(config: RequestConfig): Promise<T> {
    const cacheKey = this.generateCacheKey(config);
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.TTL) {
      return cached.data;
    }
    
    const result = await this.client.request<T>(config);
    
    if (config.method === 'GET') {
      this.cache.set(cacheKey, { data: result, timestamp: Date.now() });
    }
    
    return result;
  }
  
  private generateCacheKey(config: RequestConfig): string {
    return `${config.method}:${config.url}:${JSON.stringify(config.params)}`;
  }
}

// Usage: Compose decorators
const apiClient = new CachingAPIClient(
  new RetryAPIClient(
    new LoggingAPIClient(
      new BaseAPIClient()
    )
  )
);
```

## 🎣 React-Specific Patterns

### **Custom Hooks Pattern**
```typescript
// Reusable data fetching hook
function useAPI<T>(
  fetchFn: () => Promise<T>,
  deps: any[] = []
): {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchFn();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, deps);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  return { data, loading, error, refetch: fetchData };
}

// Usage
const WorkoutsScreen = () => {
  const { data: workouts, loading, error, refetch } = useAPI(
    () => workoutService.getWorkouts(),
    []
  );
  
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;
  
  return <WorkoutList workouts={workouts} />;
};
```

### **Render Props Pattern**
```typescript
// Data provider component
interface DataProviderProps<T> {
  fetchData: () => Promise<T>;
  children: (state: {
    data: T | null;
    loading: boolean;
    error: string | null;
    refetch: () => void;
  }) => React.ReactNode;
}

function DataProvider<T>({ fetchData, children }: DataProviderProps<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchData();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [fetchData]);
  
  useEffect(() => {
    refetch();
  }, [refetch]);
  
  return <>{children({ data, loading, error, refetch })}</>;
}

// Usage
const WorkoutsScreen = () => (
  <DataProvider fetchData={() => workoutService.getWorkouts()}>
    {({ data, loading, error, refetch }) => {
      if (loading) return <LoadingSpinner />;
      if (error) return <ErrorMessage message={error} onRetry={refetch} />;
      return <WorkoutList workouts={data} />;
    }}
  </DataProvider>
);
```

### **Higher-Order Component Pattern**
```typescript
// Authentication HOC
function withAuth<P extends object>(
  WrappedComponent: React.ComponentType<P>
): React.ComponentType<P> {
  const AuthenticatedComponent = (props: P) => {
    const { user, loading } = useAuth();
    
    if (loading) {
      return <LoadingSpinner />;
    }
    
    if (!user) {
      return <LoginPrompt />;
    }
    
    return <WrappedComponent {...props} />;
  };
  
  AuthenticatedComponent.displayName = `withAuth(${WrappedComponent.displayName || WrappedComponent.name})`;
  
  return AuthenticatedComponent;
}

// Usage
const ProtectedScreen = withAuth(ProfileScreen);
```

## 📐 Best Practices Summary

### **Code Organization**
```typescript
// Feature-based folder structure
src/
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── workouts/
│   └── progress/
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── types/
│   └── utils/
└── core/
    ├── api/
    ├── config/
    └── navigation/
```

### **Error Handling Patterns**
```typescript
// Centralized error handling
class ErrorHandler {
  static handle(error: unknown, context?: string): string {
    console.error(`Error in ${context}:`, error);
    
    if (error instanceof ValidationError) {
      return error.message;
    } else if (error instanceof NetworkError) {
      return 'Please check your internet connection';
    } else if (error instanceof AuthError) {
      return 'Please log in again';
    }
    
    return 'An unexpected error occurred';
  }
}

// Error boundary
class ErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  { hasError: boolean; error?: Error }
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorScreen error={this.state.error} />;
    }
    
    return this.props.children;
  }
}
```

### **Performance Optimization Patterns**
```typescript
// Memoization patterns
const ExpensiveComponent = React.memo(({ data, onAction }) => {
  const processedData = useMemo(
    () => data.map(item => ({ ...item, processed: true })),
    [data]
  );
  
  const handleAction = useCallback(
    (id: string) => onAction(id),
    [onAction]
  );
  
  return (
    <FlatList
      data={processedData}
      renderItem={({ item }) => (
        <Item data={item} onPress={handleAction} />
      )}
      keyExtractor={item => item.id}
      getItemLayout={getItemLayout} // For performance
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      windowSize={10}
    />
  );
});
```

These design patterns provide a solid foundation for building maintainable, scalable, and performant React Native applications.