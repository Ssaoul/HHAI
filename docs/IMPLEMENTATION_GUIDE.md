# AI Home Training - Implementation Guide & Technical Specifications

## 🚀 Implementation Overview

This guide provides comprehensive technical specifications and step-by-step implementation instructions for the AI Home Training app, covering development setup, feature implementation, and deployment strategies.

## 📋 Prerequisites & Environment Setup

### **Development Environment**
```bash
# Required Software
Node.js >= 18.0.0
npm >= 9.0.0 or yarn >= 1.22.0
React Native CLI >= 10.0.0
Android Studio (for Android development)
Xcode (for iOS development, macOS only)

# Development Tools
VS Code with extensions:
  - React Native Tools
  - ES7+ React/Redux/React-Native snippets
  - TypeScript Importer
  - Prettier - Code formatter
  - ESLint
```

### **Project Setup Checklist**
```bash
# 1. Clone and install dependencies
git clone <repository-url>
cd AIHomeTraining
npm install

# 2. iOS setup (macOS only)
cd ios && pod install && cd ..

# 3. Environment configuration
cp .env.example .env
# Edit .env with your Supabase credentials

# 4. Supabase setup
# - Create project at supabase.com
# - Run database migrations from supabase/schema.sql
# - Configure Row Level Security policies

# 5. Run the application
npm run android  # For Android
npm run ios      # For iOS
```

## 🏗️ Core Implementation Patterns

### **1. Screen Implementation Pattern**

**Template Structure**:
```typescript
// src/screens/TemplateScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

// Types
import { MainStackParamList } from '../../navigation/MainNavigator';
import { DataType } from '../../types';

// Services
import { useDataService } from '../../services/DataService';

// Components
import { LoadingSpinner, ErrorMessage } from '../../components/common';

type ScreenNavigationProp = StackNavigationProp<MainStackParamList, 'ScreenName'>;

interface ScreenProps {
  // Screen-specific props
}

const TemplateScreen: React.FC<ScreenProps> = () => {
  // Navigation
  const navigation = useNavigation<ScreenNavigationProp>();
  
  // State management
  const [data, setData] = useState<DataType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // Services
  const dataService = useDataService();
  
  // Effects
  useEffect(() => {
    loadData();
  }, []);
  
  // Event handlers
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await dataService.getData();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [dataService]);
  
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);
  
  const handleItemPress = useCallback((item: DataType) => {
    navigation.navigate('DetailScreen', { itemId: item.id });
  }, [navigation]);
  
  // Render methods
  const renderContent = () => {
    if (loading && !refreshing) {
      return <LoadingSpinner />;
    }
    
    if (error) {
      return <ErrorMessage message={error} onRetry={loadData} />;
    }
    
    return (
      <ScrollView
        style={styles.content}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        showsVerticalScrollIndicator={false}>
        {/* Screen content */}
      </ScrollView>
    );
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Screen Title</Text>
      </View>
      {renderContent()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
  },
});

export default TemplateScreen;
```

### **2. Custom Hook Implementation**

```typescript
// src/hooks/useDataFetch.ts
import { useState, useEffect, useCallback, useRef } from 'react';

interface UseDataFetchOptions {
  immediate?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: Error) => void;
}

interface UseDataFetchReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  execute: () => Promise<void>;
  reset: () => void;
}

function useDataFetch<T>(
  fetchFunction: () => Promise<T>,
  deps: any[] = [],
  options: UseDataFetchOptions = {}
): UseDataFetchReturn<T> {
  const { immediate = true, onSuccess, onError } = options;
  
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  const execute = useCallback(async () => {
    try {
      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      setLoading(true);
      setError(null);
      
      const result = await fetchFunction();
      
      if (isMountedRef.current) {
        setData(result);
        onSuccess?.(result);
      }
    } catch (err) {
      if (isMountedRef.current && err.name !== 'AbortError') {
        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(errorMessage);
        onError?.(err as Error);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [fetchFunction, onSuccess, onError]);
  
  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);
  
  useEffect(() => {
    if (immediate) {
      execute();
    }
    
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, deps);
  
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  
  return { data, loading, error, execute, reset };
}

export default useDataFetch;
```

### **3. Service Implementation**

```typescript
// src/services/BaseService.ts
import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export class APIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public originalError?: any
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export abstract class BaseService {
  protected client: SupabaseClient;
  
  constructor() {
    this.client = supabase;
  }
  
  protected async handleResponse<T>(
    promise: Promise<{ data: T | null; error: any }>
  ): Promise<T> {
    const { data, error } = await promise;
    
    if (error) {
      throw new APIError(
        error.message || 'An API error occurred',
        error.status,
        error
      );
    }
    
    if (!data) {
      throw new APIError('No data received from API');
    }
    
    return data;
  }
  
  protected handleRealtimeSubscription(
    tableName: string,
    callback: (payload: any) => void,
    filters?: Record<string, any>
  ) {
    let subscription = this.client
      .from(tableName)
      .on('*', callback);
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        subscription = subscription.eq(key, value);
      });
    }
    
    const subscriptionObject = subscription.subscribe();
    
    return {
      unsubscribe: () => {
        this.client.removeSubscription(subscriptionObject);
      }
    };
  }
}

// Specific service implementation
// src/services/WorkoutService.ts
interface WorkoutFilters {
  category?: string;
  difficulty?: string;
  equipment?: string[];
}

class WorkoutService extends BaseService {
  async getWorkouts(filters: WorkoutFilters = {}): Promise<Workout[]> {
    let query = this.client
      .from('workouts')
      .select(`
        *,
        workout_categories!inner(name, icon, color),
        workout_exercises(count)
      `);
    
    if (filters.category) {
      query = query.eq('workout_categories.name', filters.category);
    }
    
    if (filters.difficulty) {
      query = query.eq('difficulty', filters.difficulty);
    }
    
    if (filters.equipment?.length) {
      query = query.overlaps('equipment_needed', filters.equipment);
    }
    
    return this.handleResponse(query.order('name'));
  }
  
  async getWorkoutDetail(workoutId: string): Promise<WorkoutDetail> {
    const workoutPromise = this.client
      .from('workouts')
      .select('*')
      .eq('id', workoutId)
      .single();
    
    const exercisesPromise = this.client
      .from('workout_exercises')
      .select(`
        *,
        exercises(
          id,
          name,
          description,
          muscle_groups,
          instructions,
          tips
        )
      `)
      .eq('workout_id', workoutId)
      .order('order_index');
    
    const [workout, exercises] = await Promise.all([
      this.handleResponse(workoutPromise),
      this.handleResponse(exercisesPromise)
    ]);
    
    return {
      ...workout,
      exercises: exercises.map(item => ({
        ...item.exercises,
        sets: item.sets,
        reps: item.reps,
        duration_seconds: item.duration_seconds,
        rest_seconds: item.rest_seconds,
        order_index: item.order_index,
      }))
    };
  }
  
  async startWorkoutSession(workoutId: string): Promise<WorkoutSession> {
    const { data: { user } } = await this.client.auth.getUser();
    
    if (!user) {
      throw new APIError('User not authenticated');
    }
    
    const sessionData = {
      user_id: user.id,
      workout_id: workoutId,
      started_at: new Date().toISOString(),
    };
    
    return this.handleResponse(
      this.client
        .from('workout_sessions')
        .insert(sessionData)
        .select()
        .single()
    );
  }
  
  async completeWorkoutSession(
    sessionId: string,
    completionData: SessionCompletion
  ): Promise<void> {
    const updates = {
      completed_at: new Date().toISOString(),
      duration_minutes: completionData.duration_minutes,
      calories_burned: completionData.calories_burned,
      notes: completionData.notes,
      rating: completionData.rating,
    };
    
    await this.handleResponse(
      this.client
        .from('workout_sessions')
        .update(updates)
        .eq('id', sessionId)
    );
  }
}

export const workoutService = new WorkoutService();
```

## 🎨 UI Component Implementation

### **Reusable Component Template**

```typescript
// src/components/common/Button.tsx
import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
}

const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
  textStyle,
  testID,
}) => {
  const buttonStyles = [
    styles.base,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    disabled && styles.disabled,
    style,
  ];
  
  const textStyles = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`],
    textStyle,
  ];
  
  const renderContent = () => {
    if (loading) {
      return (
        <ActivityIndicator
          size="small"
          color={getLoadingColor(variant)}
        />
      );
    }
    
    const iconElement = icon ? (
      <Icon
        name={icon}
        size={getIconSize(size)}
        color={getIconColor(variant)}
        style={[
          iconPosition === 'left' ? styles.iconLeft : styles.iconRight
        ]}
      />
    ) : null;
    
    const textElement = <Text style={textStyles}>{title}</Text>;
    
    return (
      <View style={styles.content}>
        {iconPosition === 'left' && iconElement}
        {textElement}
        {iconPosition === 'right' && iconElement}
      </View>
    );
  };
  
  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      testID={testID}>
      {renderContent()}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Variants
  primary: {
    backgroundColor: '#4ECDC4',
  },
  secondary: {
    backgroundColor: '#f8f9fa',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#4ECDC4',
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  // Sizes
  small: {
    paddingVertical: 8,
    minHeight: 32,
  },
  medium: {
    paddingVertical: 12,
    minHeight: 44,
  },
  large: {
    paddingVertical: 16,
    minHeight: 52,
  },
  // Text styles
  text: {
    fontWeight: '600',
  },
  primaryText: {
    color: '#ffffff',
    fontSize: 16,
  },
  secondaryText: {
    color: '#495057',
    fontSize: 16,
  },
  outlineText: {
    color: '#4ECDC4',
    fontSize: 16,
  },
  ghostText: {
    color: '#4ECDC4',
    fontSize: 16,
  },
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },
  // States
  disabled: {
    opacity: 0.5,
  },
  fullWidth: {
    width: '100%',
  },
  // Icons
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
});

// Helper functions
const getLoadingColor = (variant: string): string => {
  switch (variant) {
    case 'primary':
      return '#ffffff';
    case 'secondary':
      return '#495057';
    case 'outline':
    case 'ghost':
      return '#4ECDC4';
    default:
      return '#ffffff';
  }
};

const getIconColor = (variant: string): string => {
  return getLoadingColor(variant);
};

const getIconSize = (size: string): number => {
  switch (size) {
    case 'small':
      return 16;
    case 'medium':
      return 20;
    case 'large':
      return 24;
    default:
      return 20;
  }
};

export default Button;
```

## 🔐 Authentication Implementation

### **Auth Context Setup**

```typescript
// src/contexts/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, metadata?: any) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });
    
    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );
    
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);
  
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      throw new Error(error.message);
    }
  };
  
  const signUp = async (email: string, password: string, metadata = {}) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    });
    
    if (error) {
      throw new Error(error.message);
    }
  };
  
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      throw new Error(error.message);
    }
  };
  
  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signIn,
        signUp,
        signOut,
      }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
```

## 🧪 Testing Implementation

### **Unit Test Template**

```typescript
// src/services/__tests__/WorkoutService.test.ts
import { workoutService } from '../WorkoutService';
import { supabase } from '../../lib/supabase';

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    auth: {
      getUser: jest.fn(),
    },
  },
}));

describe('WorkoutService', () => {
  const mockSupabase = supabase as jest.Mocked<typeof supabase>;
  
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('getWorkouts', () => {
    it('should fetch workouts successfully', async () => {
      const mockWorkouts = [
        { id: '1', name: 'Test Workout', difficulty: 'easy' },
      ];
      
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: mockWorkouts,
          error: null,
        }),
      };
      
      mockSupabase.from.mockReturnValue(mockQuery);
      
      const result = await workoutService.getWorkouts();
      
      expect(mockSupabase.from).toHaveBeenCalledWith('workouts');
      expect(result).toEqual(mockWorkouts);
    });
    
    it('should throw error when API fails', async () => {
      const mockError = { message: 'API Error' };
      
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({
          data: null,
          error: mockError,
        }),
      };
      
      mockSupabase.from.mockReturnValue(mockQuery);
      
      await expect(workoutService.getWorkouts()).rejects.toThrow('API Error');
    });
  });
});
```

### **Component Test Template**

```typescript
// src/components/__tests__/Button.test.tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import Button from '../Button';

describe('Button', () => {
  it('renders correctly with title', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={() => {}} />
    );
    
    expect(getByText('Test Button')).toBeTruthy();
  });
  
  it('calls onPress when pressed', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(
      <Button title="Test Button" onPress={onPressMock} />
    );
    
    fireEvent.press(getByText('Test Button'));
    
    expect(onPressMock).toHaveBeenCalledTimes(1);
  });
  
  it('shows loading indicator when loading', () => {
    const { getByTestId } = render(
      <Button
        title="Test Button"
        onPress={() => {}}
        loading={true}
        testID="test-button"
      />
    );
    
    // ActivityIndicator should be present
    expect(getByTestId('test-button')).toBeTruthy();
  });
  
  it('disables press when disabled', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(
      <Button
        title="Test Button"
        onPress={onPressMock}
        disabled={true}
      />
    );
    
    fireEvent.press(getByText('Test Button'));
    
    expect(onPressMock).not.toHaveBeenCalled();
  });
});
```

## 📱 Platform-Specific Implementation

### **iOS Considerations**

```typescript
// Platform-specific styling
import { Platform } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    ...Platform.select({
      ios: {
        paddingTop: 20, // Account for status bar
      },
      android: {
        paddingTop: 0,
      },
    }),
  },
  shadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
});

// Platform-specific components
const SafeArea = Platform.OS === 'ios' ? SafeAreaView : View;
```

### **Android Considerations**

```xml
<!-- android/app/src/main/res/values/styles.xml -->
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:windowTranslucentStatus">true</item>
    </style>
</resources>
```

## 🚀 Performance Optimization

### **Image Optimization**

```typescript
// src/components/OptimizedImage.tsx
import React, { useState } from 'react';
import { Image, ImageProps, ActivityIndicator, View } from 'react-native';

interface OptimizedImageProps extends ImageProps {
  fallbackSource?: ImageProps['source'];
  showLoader?: boolean;
}

const OptimizedImage: React.FC<OptimizedImageProps> = ({
  source,
  fallbackSource,
  showLoader = true,
  ...props
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  const handleLoadEnd = () => setLoading(false);
  const handleError = () => {
    setError(true);
    setLoading(false);
  };
  
  const imageSource = error && fallbackSource ? fallbackSource : source;
  
  return (
    <View style={props.style}>
      <Image
        {...props}
        source={imageSource}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        style={[props.style, { opacity: loading ? 0 : 1 }]}
      />
      {loading && showLoader && (
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <ActivityIndicator size="small" color="#4ECDC4" />
        </View>
      )}
    </View>
  );
};

export default OptimizedImage;
```

### **List Optimization**

```typescript
// Optimized FlatList implementation
const OptimizedWorkoutList: React.FC<{ workouts: Workout[] }> = ({ workouts }) => {
  const renderWorkout = useCallback(({ item, index }: { item: Workout; index: number }) => (
    <WorkoutCard key={item.id} workout={item} />
  ), []);
  
  const getItemLayout = useCallback((data: any, index: number) => ({
    length: WORKOUT_CARD_HEIGHT,
    offset: WORKOUT_CARD_HEIGHT * index,
    index,
  }), []);
  
  return (
    <FlatList
      data={workouts}
      renderItem={renderWorkout}
      keyExtractor={(item) => item.id}
      getItemLayout={getItemLayout}
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      windowSize={10}
      initialNumToRender={10}
      updateCellsBatchingPeriod={50}
    />
  );
};
```

## 📦 Build & Deployment

### **Build Configuration**

```json
// package.json scripts
{
  "scripts": {
    "android:dev": "react-native run-android --variant=debug",
    "android:staging": "react-native run-android --variant=staging",
    "android:release": "react-native run-android --variant=release",
    "ios:dev": "react-native run-ios --scheme AIHomeTraining --configuration Debug",
    "ios:staging": "react-native run-ios --scheme AIHomeTraining --configuration Staging",
    "ios:release": "react-native run-ios --scheme AIHomeTraining --configuration Release",
    "build:android": "cd android && ./gradlew assembleRelease",
    "build:ios": "cd ios && xcodebuild -workspace AIHomeTraining.xcworkspace -scheme AIHomeTraining -configuration Release archive",
    "bundle:android": "npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle",
    "bundle:ios": "npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output ios/main.jsbundle"
  }
}
```

### **Environment Configuration**

```typescript
// src/config/environment.ts
import Config from 'react-native-dotenv';

interface Environment {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  API_BASE_URL: string;
  APP_ENV: 'development' | 'staging' | 'production';
}

const environment: Environment = {
  SUPABASE_URL: Config.SUPABASE_URL,
  SUPABASE_ANON_KEY: Config.SUPABASE_ANON_KEY,
  API_BASE_URL: Config.API_BASE_URL,
  APP_ENV: Config.APP_ENV || 'development',
};

export default environment;
```

This implementation guide provides a comprehensive foundation for building the AI Home Training app with best practices, performance optimizations, and maintainable code structure.