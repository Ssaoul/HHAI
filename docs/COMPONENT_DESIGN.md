# AIHomeTraining Component Design Specifications

**Version**: 1.0  
**Last Updated**: 2025-08-21  
**Design System**: Atomic Design with Domain-Driven Components

## 🎨 Component Design Philosophy

The AIHomeTraining app follows **Atomic Design principles** combined with **Domain-Driven Design** to create a scalable, maintainable, and consistent component architecture.

### Design Principles

1. **Atomic Design Hierarchy**: Atoms → Molecules → Organisms → Templates → Pages
2. **Single Responsibility**: Each component has one clear purpose
3. **Composition over Inheritance**: Build complex components from simple ones
4. **Consistent API**: Standardized props and event handling patterns
5. **Accessibility First**: All components meet WCAG 2.1 AA standards

## 📱 Component Hierarchy

```
Pages (Screens)
├── Templates (Layout Wrappers)
│   ├── Organisms (Complex Components)
│   │   ├── Molecules (Simple Components)
│   │   │   └── Atoms (Base Elements)
│   │   └── Domain Components
│   └── Common Components
└── Platform Components
```

## 🧩 Atomic Design System

### 1. Atoms (Base Elements)

#### Button Component
```typescript
interface ButtonProps {
  readonly variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  readonly size: 'small' | 'medium' | 'large';
  readonly children: React.ReactNode;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly icon?: IconName;
  readonly iconPosition?: 'left' | 'right';
  readonly fullWidth?: boolean;
  readonly testID?: string;
  readonly onPress: () => void;
}

// Usage Examples
<Button variant="primary" size="large" onPress={handleSubmit}>
  Get Started
</Button>

<Button 
  variant="outline" 
  size="medium" 
  icon="heart" 
  iconPosition="left"
  onPress={handleFavorite}
>
  Add to Favorites
</Button>
```

#### Input Component
```typescript
interface InputProps {
  readonly value: string;
  readonly placeholder?: string;
  readonly label?: string;
  readonly error?: string;
  readonly type?: 'text' | 'email' | 'password' | 'number';
  readonly multiline?: boolean;
  readonly numberOfLines?: number;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly leftIcon?: IconName;
  readonly rightIcon?: IconName;
  readonly testID?: string;
  readonly onChangeText: (text: string) => void;
  readonly onFocus?: () => void;
  readonly onBlur?: () => void;
}

// Usage Example
<Input
  label="Email Address"
  value={email}
  placeholder="Enter your email"
  type="email"
  error={emailError}
  leftIcon="email"
  required
  onChangeText={setEmail}
/>
```

#### Typography Components
```typescript
interface TextProps {
  readonly variant: 'h1' | 'h2' | 'h3' | 'h4' | 'body1' | 'body2' | 'caption';
  readonly color?: TextColor;
  readonly align?: 'left' | 'center' | 'right';
  readonly weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  readonly numberOfLines?: number;
  readonly children: React.ReactNode;
  readonly testID?: string;
}

// Typography Scale
const typography = {
  h1: { fontSize: 32, lineHeight: 40, fontWeight: 'bold' },
  h2: { fontSize: 28, lineHeight: 36, fontWeight: 'bold' },
  h3: { fontSize: 24, lineHeight: 32, fontWeight: 'semibold' },
  h4: { fontSize: 20, lineHeight: 28, fontWeight: 'semibold' },
  body1: { fontSize: 16, lineHeight: 24, fontWeight: 'normal' },
  body2: { fontSize: 14, lineHeight: 20, fontWeight: 'normal' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: 'normal' },
};
```

#### Icon Component
```typescript
interface IconProps {
  readonly name: IconName;
  readonly size: number | 'small' | 'medium' | 'large';
  readonly color?: string;
  readonly testID?: string;
}

// Icon System Integration
<Icon name="dumbbell" size="large" color="#4ECDC4" />
<Icon name="heart" size={24} color="red" />
```

### 2. Molecules (Simple Components)

#### StatCard Component
```typescript
interface StatCardProps {
  readonly icon: IconName;
  readonly iconColor: string;
  readonly value: string | number;
  readonly label: string;
  readonly trend?: 'up' | 'down' | 'neutral';
  readonly trendValue?: string;
  readonly onPress?: () => void;
  readonly testID?: string;
}

// Implementation
const StatCard: React.FC<StatCardProps> = ({
  icon,
  iconColor,
  value,
  label,
  trend,
  trendValue,
  onPress
}) => (
  <TouchableOpacity style={styles.container} onPress={onPress}>
    <Icon name={icon} size="large" color={iconColor} />
    <Text variant="h3" weight="bold">{value}</Text>
    <Text variant="caption" color="secondary">{label}</Text>
    {trend && trendValue && (
      <TrendIndicator direction={trend} value={trendValue} />
    )}
  </TouchableOpacity>
);
```

#### FormField Component
```typescript
interface FormFieldProps {
  readonly label: string;
  readonly required?: boolean;
  readonly error?: string;
  readonly helpText?: string;
  readonly children: React.ReactElement;
}

// Usage
<FormField 
  label="Password" 
  required 
  error={passwordError}
  helpText="Must be at least 8 characters"
>
  <Input
    type="password"
    value={password}
    onChangeText={setPassword}
  />
</FormField>
```

#### ActionSheet Component
```typescript
interface ActionSheetProps {
  readonly visible: boolean;
  readonly title?: string;
  readonly options: ActionSheetOption[];
  readonly cancelText?: string;
  readonly destructiveIndex?: number;
  readonly onSelect: (index: number) => void;
  readonly onCancel: () => void;
}

interface ActionSheetOption {
  readonly label: string;
  readonly icon?: IconName;
  readonly disabled?: boolean;
}
```

### 3. Organisms (Complex Components)

#### WorkoutCard Component
```typescript
interface WorkoutCardProps {
  readonly workout: Workout;
  readonly variant?: 'default' | 'compact' | 'featured';
  readonly showProgress?: boolean;
  readonly showFavorite?: boolean;
  readonly onPress: (workoutId: string) => void;
  readonly onFavorite?: (workoutId: string) => void;
  readonly testID?: string;
}

// Component Structure
const WorkoutCard: React.FC<WorkoutCardProps> = ({
  workout,
  variant = 'default',
  showProgress,
  showFavorite,
  onPress,
  onFavorite
}) => (
  <Card variant={variant} onPress={() => onPress(workout.id)}>
    <WorkoutImage source={workout.imageUrl} />
    <CardContent>
      <Text variant="h4">{workout.name}</Text>
      <WorkoutMetadata
        duration={workout.duration}
        difficulty={workout.difficulty}
        equipment={workout.equipment}
      />
      {showProgress && (
        <ProgressBar progress={workout.userProgress} />
      )}
    </CardContent>
    {showFavorite && (
      <FavoriteButton
        isFavorite={workout.isFavorite}
        onPress={() => onFavorite?.(workout.id)}
      />
    )}
  </Card>
);
```

#### NavigationHeader Component
```typescript
interface NavigationHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly leftAction?: HeaderAction;
  readonly rightActions?: HeaderAction[];
  readonly backgroundColor?: string;
  readonly textColor?: string;
  readonly variant?: 'default' | 'large' | 'transparent';
}

interface HeaderAction {
  readonly icon: IconName;
  readonly label?: string;
  readonly onPress: () => void;
}
```

#### SearchableList Component
```typescript
interface SearchableListProps<T> {
  readonly data: T[];
  readonly searchPlaceholder?: string;
  readonly searchFields: (keyof T)[];
  readonly renderItem: (item: T, index: number) => React.ReactElement;
  readonly renderEmpty?: () => React.ReactElement;
  readonly onItemPress?: (item: T) => void;
  readonly onRefresh?: () => Promise<void>;
  readonly loading?: boolean;
  readonly testID?: string;
}

// Generic Implementation
function SearchableList<T extends { id: string }>({
  data,
  searchPlaceholder = "Search...",
  searchFields,
  renderItem,
  renderEmpty,
  onItemPress,
  onRefresh,
  loading
}: SearchableListProps<T>) {
  // Implementation with search, filtering, and performance optimization
}
```

## 🏋️ Domain-Specific Components

### 1. Workout Domain Components

#### ExerciseCounter Component
```typescript
interface ExerciseCounterProps {
  readonly exercise: Exercise;
  readonly currentSet: number;
  readonly currentRep: number;
  readonly totalSets: number;
  readonly totalReps: number;
  readonly restTime?: number;
  readonly onSetComplete: () => void;
  readonly onRepComplete: () => void;
  readonly onPause: () => void;
  readonly onResume: () => void;
}

const ExerciseCounter: React.FC<ExerciseCounterProps> = ({
  exercise,
  currentSet,
  currentRep,
  totalSets,
  totalReps,
  restTime,
  onSetComplete,
  onRepComplete,
  onPause,
  onResume
}) => (
  <Card style={styles.counterCard}>
    <ExerciseHeader exercise={exercise} />
    <SetProgress current={currentSet} total={totalSets} />
    <RepCounter
      current={currentRep}
      total={totalReps}
      onIncrement={onRepComplete}
    />
    {restTime && <RestTimer duration={restTime} />}
    <CounterActions
      onSetComplete={onSetComplete}
      onPause={onPause}
      onResume={onResume}
    />
  </Card>
);
```

#### WorkoutTimer Component
```typescript
interface WorkoutTimerProps {
  readonly startTime: Date;
  readonly isActive: boolean;
  readonly isPaused: boolean;
  readonly variant?: 'compact' | 'full';
  readonly showSplits?: boolean;
  readonly onPause?: () => void;
  readonly onResume?: () => void;
  readonly onStop?: () => void;
}

const WorkoutTimer: React.FC<WorkoutTimerProps> = ({
  startTime,
  isActive,
  isPaused,
  variant = 'compact',
  showSplits,
  onPause,
  onResume,
  onStop
}) => {
  const elapsed = useWorkoutTimer(startTime, isActive, isPaused);
  
  return (
    <TimerContainer variant={variant}>
      <TimeDisplay time={elapsed} />
      {showSplits && <SplitTimes />}
      <TimerControls
        isActive={isActive}
        isPaused={isPaused}
        onPause={onPause}
        onResume={onResume}
        onStop={onStop}
      />
    </TimerContainer>
  );
};
```

### 2. Progress Domain Components

#### ProgressChart Component
```typescript
interface ProgressChartProps {
  readonly data: ProgressDataPoint[];
  readonly type: 'line' | 'bar' | 'area';
  readonly metric: ProgressMetric;
  readonly timeframe: TimeFrame;
  readonly color?: string;
  readonly showGoal?: boolean;
  readonly goalValue?: number;
  readonly onPointPress?: (point: ProgressDataPoint) => void;
}

interface ProgressDataPoint {
  readonly date: Date;
  readonly value: number;
  readonly note?: string;
}

type ProgressMetric = 'weight' | 'bodyFat' | 'muscle' | 'workoutCount' | 'totalTime';
type TimeFrame = 'week' | 'month' | '3months' | '6months' | 'year';
```

### 3. AI Coach Domain Components

#### ChatMessage Component
```typescript
interface ChatMessageProps {
  readonly message: ChatMessage;
  readonly variant?: 'user' | 'assistant';
  readonly showAvatar?: boolean;
  readonly showTimestamp?: boolean;
  readonly onActionPress?: (action: MessageAction) => void;
}

interface ChatMessage {
  readonly id: string;
  readonly content: string;
  readonly type: MessageType;
  readonly sender: 'user' | 'assistant';
  readonly timestamp: Date;
  readonly actions?: MessageAction[];
  readonly attachments?: MessageAttachment[];
}

interface MessageAction {
  readonly type: 'workout' | 'exercise' | 'nutrition' | 'link';
  readonly label: string;
  readonly payload: any;
}

type MessageType = 'text' | 'workout_recommendation' | 'progress_analysis' | 'motivation';
```

#### WorkoutRecommendationCard Component
```typescript
interface WorkoutRecommendationCardProps {
  readonly recommendation: WorkoutRecommendation;
  readonly showReasoning?: boolean;
  readonly onAccept: (workoutId: string) => void;
  readonly onDismiss: (recommendationId: string) => void;
  readonly onViewDetails: (workoutId: string) => void;
}

interface WorkoutRecommendation {
  readonly id: string;
  readonly workout: Workout;
  readonly score: number;
  readonly reasoning: string[];
  readonly adaptations: string[];
  readonly confidence: number;
}
```

## 🎯 Component Architecture Patterns

### 1. Compound Component Pattern

```typescript
// Usage
<WorkoutSession workout={workout}>
  <WorkoutSession.Header />
  <WorkoutSession.Timer />
  <WorkoutSession.ExerciseList>
    {exercises.map(exercise => (
      <WorkoutSession.Exercise key={exercise.id} exercise={exercise}>
        <WorkoutSession.Exercise.Instructions />
        <WorkoutSession.Exercise.Counter />
        <WorkoutSession.Exercise.Rest />
      </WorkoutSession.Exercise>
    ))}
  </WorkoutSession.ExerciseList>
  <WorkoutSession.Controls />
</WorkoutSession>

// Implementation
const WorkoutSession = ({ workout, children }) => {
  const context = useWorkoutSession(workout);
  return (
    <WorkoutSessionContext.Provider value={context}>
      {children}
    </WorkoutSessionContext.Provider>
  );
};

WorkoutSession.Header = WorkoutSessionHeader;
WorkoutSession.Timer = WorkoutTimer;
WorkoutSession.ExerciseList = ExerciseList;
// ... other sub-components
```

### 2. Render Props Pattern

```typescript
interface DataLoaderProps<T> {
  readonly loader: () => Promise<T>;
  readonly children: (state: LoaderState<T>) => React.ReactElement;
}

interface LoaderState<T> {
  readonly data: T | null;
  readonly loading: boolean;
  readonly error: Error | null;
  readonly refresh: () => void;
}

// Usage
<DataLoader loader={() => workoutService.getWorkouts()}>
  {({ data, loading, error, refresh }) => (
    <ScrollView>
      {loading && <LoadingSpinner />}
      {error && <ErrorMessage error={error} onRetry={refresh} />}
      {data?.map(workout => (
        <WorkoutCard key={workout.id} workout={workout} />
      ))}
    </ScrollView>
  )}
</DataLoader>
```

### 3. Hook-based State Management

```typescript
// Custom hook for workout session
const useWorkoutSession = (workoutId: string) => {
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [currentExercise, setCurrentExercise] = useState(0);
  const [timer, setTimer] = useState({ elapsed: 0, isActive: false });
  
  const startSession = useCallback(async () => {
    const newSession = await workoutService.startSession(workoutId);
    setSession(newSession);
    setTimer(prev => ({ ...prev, isActive: true }));
  }, [workoutId]);
  
  const completeExercise = useCallback(() => {
    setCurrentExercise(prev => prev + 1);
    // Update session progress
  }, []);
  
  return {
    session,
    currentExercise,
    timer,
    startSession,
    completeExercise,
    // ... other session methods
  };
};
```

## 🎨 Design System Integration

### 1. Theme System
```typescript
interface Theme {
  readonly colors: ColorPalette;
  readonly typography: Typography;
  readonly spacing: Spacing;
  readonly borderRadius: BorderRadius;
  readonly shadows: Shadows;
}

interface ColorPalette {
  readonly primary: ColorScale;
  readonly secondary: ColorScale;
  readonly success: ColorScale;
  readonly warning: ColorScale;
  readonly danger: ColorScale;
  readonly neutral: ColorScale;
  readonly background: BackgroundColors;
}

// Usage in components
const useTheme = () => useContext(ThemeContext);

const MyComponent = () => {
  const theme = useTheme();
  
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
      {/* Component content */}
    </View>
  );
};
```

### 2. Responsive System
```typescript
interface ResponsiveProps {
  readonly xs?: any;
  readonly sm?: any;
  readonly md?: any;
  readonly lg?: any;
  readonly xl?: any;
}

const useResponsiveValue = <T>(props: ResponsiveProps): T => {
  const screenSize = useScreenSize();
  
  if (screenSize.width >= 1200 && props.xl) return props.xl;
  if (screenSize.width >= 992 && props.lg) return props.lg;
  if (screenSize.width >= 768 && props.md) return props.md;
  if (screenSize.width >= 576 && props.sm) return props.sm;
  return props.xs;
};

// Usage
<Text fontSize={{ xs: 14, sm: 16, md: 18, lg: 20 }}>
  Responsive Text
</Text>
```

### 3. Animation System
```typescript
interface AnimationProps {
  readonly animation?: AnimationType;
  readonly duration?: number;
  readonly delay?: number;
  readonly easing?: EasingFunction;
}

type AnimationType = 'fadeIn' | 'slideUp' | 'slideDown' | 'scaleIn' | 'bounceIn';

const AnimatedComponent: React.FC<AnimationProps & { children: ReactNode }> = ({
  animation = 'fadeIn',
  duration = 300,
  delay = 0,
  easing = Easing.ease,
  children
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: 1,
      duration,
      delay,
      easing,
      useNativeDriver: true
    }).start();
  }, []);
  
  return (
    <Animated.View style={[getAnimationStyle(animation, animatedValue)]}>
      {children}
    </Animated.View>
  );
};
```

## 🧪 Component Testing Strategy

### 1. Component Testing Pattern
```typescript
describe('WorkoutCard Component', () => {
  const mockWorkout = createMockWorkout();
  
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  it('renders workout information correctly', () => {
    const { getByText } = render(
      <WorkoutCard workout={mockWorkout} onPress={jest.fn()} />
    );
    
    expect(getByText(mockWorkout.name)).toBeTruthy();
    expect(getByText(`${mockWorkout.duration} min`)).toBeTruthy();
  });
  
  it('handles press events', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <WorkoutCard workout={mockWorkout} onPress={onPress} testID="workout-card" />
    );
    
    fireEvent.press(getByTestId('workout-card'));
    expect(onPress).toHaveBeenCalledWith(mockWorkout.id);
  });
  
  it('shows favorite button when enabled', () => {
    const { getByTestId } = render(
      <WorkoutCard 
        workout={mockWorkout} 
        onPress={jest.fn()} 
        showFavorite 
        onFavorite={jest.fn()}
      />
    );
    
    expect(getByTestId('favorite-button')).toBeTruthy();
  });
});
```

### 2. Accessibility Testing
```typescript
const checkAccessibility = (component: ReactTestInstance) => {
  // Check for accessibility labels
  expect(component.findByProps({ accessibilityLabel: expect.any(String) })).toBeTruthy();
  
  // Check for accessibility roles
  expect(component.findByProps({ accessibilityRole: 'button' })).toBeTruthy();
  
  // Check for accessibility hints
  expect(component.findByProps({ accessibilityHint: expect.any(String) })).toBeTruthy();
};
```

This component design specification provides a comprehensive guide for building scalable, accessible, and maintainable components in the AIHomeTraining application, following modern React Native best practices and design system principles.