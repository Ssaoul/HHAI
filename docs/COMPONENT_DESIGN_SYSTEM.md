# AI Home Training - Component Design System

## 🎨 Design System Overview

The AI Home Training app follows **Atomic Design principles** with a consistent, scalable component architecture that promotes reusability and maintainability.

## 🏗️ Component Hierarchy

```
Design System Architecture
├── Tokens (Design Tokens)
│   ├── Colors
│   ├── Typography
│   ├── Spacing
│   └── Borders
├── Atoms (Basic Elements)
│   ├── Button
│   ├── Text
│   ├── Input
│   └── Icon
├── Molecules (Simple Components)
│   ├── SearchBar
│   ├── StatCard
│   ├── ExerciseItem
│   └── MessageBubble
├── Organisms (Complex Components)
│   ├── Header
│   ├── WorkoutCard
│   ├── ProgressChart
│   └── ChatInterface
├── Templates (Page Layouts)
│   ├── AuthTemplate
│   ├── MainTemplate
│   └── DetailTemplate
└── Pages (Complete Screens)
    ├── HomeScreen
    ├── WorkoutsScreen
    └── ProfileScreen
```

## 🎯 Design Tokens

### **Color System**
```typescript
export const Colors = {
  // Primary Brand Colors
  primary: {
    main: '#4ECDC4',      // Teal - Main brand color
    light: '#7DDDD7',     // Light teal - Hover states
    dark: '#3BAB9F',      // Dark teal - Active states
    contrast: '#FFFFFF',   // White text on primary
  },
  
  // Secondary Colors
  secondary: {
    red: '#FF6B6B',       // Error, strength category
    orange: '#FFD93D',    // Warning, medium difficulty
    green: '#95E77E',     // Success, easy difficulty
    purple: '#A8E6CF',    // Info, yoga/stretching
    blue: '#74B9FF',      // Info, cardio
  },
  
  // Neutral Colors
  neutral: {
    white: '#FFFFFF',
    gray50: '#F9FAFB',
    gray100: '#F3F4F6',
    gray200: '#E5E7EB',
    gray300: '#D1D5DB',
    gray400: '#9CA3AF',
    gray500: '#6B7280',
    gray600: '#4B5563',
    gray700: '#374151',
    gray800: '#1F2937',
    gray900: '#111827',
    black: '#000000',
  },
  
  // Semantic Colors
  semantic: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  
  // Background Colors
  background: {
    primary: '#FFFFFF',
    secondary: '#F5F5F5',
    tertiary: '#FAFAFA',
    overlay: 'rgba(0, 0, 0, 0.5)',
  }
} as const;
```

### **Typography System**
```typescript
export const Typography = {
  // Font Families
  fontFamily: {
    primary: 'System',  // iOS: SF Pro, Android: Roboto
    mono: 'Courier',    // Monospace for code
  },
  
  // Font Sizes (React Native uses logical pixels)
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 36,
    '6xl': 48,
  },
  
  // Line Heights
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
    loose: 1.8,
  },
  
  // Font Weights
  fontWeight: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
  
  // Text Styles
  textStyles: {
    h1: {
      fontSize: 32,
      fontWeight: '700',
      lineHeight: 1.2,
    },
    h2: {
      fontSize: 28,
      fontWeight: '600',
      lineHeight: 1.3,
    },
    h3: {
      fontSize: 24,
      fontWeight: '600',
      lineHeight: 1.4,
    },
    body: {
      fontSize: 16,
      fontWeight: '400',
      lineHeight: 1.5,
    },
    caption: {
      fontSize: 14,
      fontWeight: '400',
      lineHeight: 1.4,
    },
    small: {
      fontSize: 12,
      fontWeight: '400',
      lineHeight: 1.3,
    },
  },
} as const;
```

### **Spacing System**
```typescript
export const Spacing = {
  // Base unit: 4px
  xs: 4,    // 4px
  sm: 8,    // 8px
  md: 16,   // 16px
  lg: 24,   // 24px
  xl: 32,   // 32px
  '2xl': 48, // 48px
  '3xl': 64, // 64px
  '4xl': 96, // 96px
  
  // Component-specific spacing
  container: {
    padding: 20,
    margin: 16,
  },
  
  card: {
    padding: 15,
    margin: 10,
  },
  
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
} as const;
```

## ⚛️ Atomic Components

### **Button Component**
```typescript
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'outline' | 'ghost';
  size: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  children: React.ReactNode;
  icon?: string;
  fullWidth?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  onPress,
  children,
  icon,
  fullWidth = false,
}) => {
  const buttonStyles = [
    styles.base,
    styles[variant],
    styles[size],
    disabled && styles.disabled,
    fullWidth && styles.fullWidth,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? Colors.neutral.white : Colors.primary.main}
          size="small"
        />
      ) : (
        <View style={styles.content}>
          {icon && <Icon name={icon} size={20} color={getIconColor(variant)} />}
          <Text style={[styles.text, styles[`${variant}Text`]]}>
            {children}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primary: {
    backgroundColor: Colors.primary.main,
  },
  secondary: {
    backgroundColor: Colors.neutral.gray100,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.primary.main,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  sm: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    minHeight: 36,
  },
  md: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: 44,
  },
  lg: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    minHeight: 52,
  },
  disabled: {
    opacity: 0.5,
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.semibold,
    marginLeft: 8,
  },
  primaryText: {
    color: Colors.neutral.white,
  },
  secondaryText: {
    color: Colors.neutral.gray700,
  },
  outlineText: {
    color: Colors.primary.main,
  },
  ghostText: {
    color: Colors.primary.main,
  },
});
```

### **Input Component**
```typescript
interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  disabled?: boolean;
  multiline?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  leftIcon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
}

const Input: React.FC<InputProps> = ({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  disabled = false,
  multiline = false,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  leftIcon,
  rightIcon,
  onRightIconPress,
}) => {
  return (
    <View style={styles.container}>
      {label && (
        <Text style={styles.label}>{label}</Text>
      )}
      
      <View style={[
        styles.inputContainer,
        error && styles.inputContainerError,
        disabled && styles.inputContainerDisabled,
      ]}>
        {leftIcon && (
          <Icon
            name={leftIcon}
            size={20}
            color={Colors.neutral.gray400}
            style={styles.leftIcon}
          />
        )}
        
        <TextInput
          style={[
            styles.input,
            multiline && styles.inputMultiline,
          ]}
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          editable={!disabled}
          multiline={multiline}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          placeholderTextColor={Colors.neutral.gray400}
        />
        
        {rightIcon && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={styles.rightIcon}>
            <Icon
              name={rightIcon}
              size={20}
              color={Colors.neutral.gray400}
            />
          </TouchableOpacity>
        )}
      </View>
      
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
    </View>
  );
};
```

## 🧬 Molecular Components

### **Stat Card Component**
```typescript
interface StatCardProps {
  icon: string;
  iconColor: string;
  value: string | number;
  label: string;
  trend?: {
    direction: 'up' | 'down';
    value: string;
  };
  onPress?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  icon,
  iconColor,
  value,
  label,
  trend,
  onPress,
}) => {
  const Component = onPress ? TouchableOpacity : View;
  
  return (
    <Component style={styles.container} onPress={onPress}>
      <View style={styles.iconContainer}>
        <Icon name={icon} size={24} color={iconColor} />
      </View>
      
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      
      {trend && (
        <View style={styles.trendContainer}>
          <Icon
            name={trend.direction === 'up' ? 'trending-up' : 'trending-down'}
            size={16}
            color={trend.direction === 'up' ? Colors.semantic.success : Colors.semantic.error}
          />
          <Text style={[
            styles.trendText,
            { color: trend.direction === 'up' ? Colors.semantic.success : Colors.semantic.error }
          ]}>
            {trend.value}
          </Text>
        </View>
      )}
    </Component>
  );
};
```

### **Search Bar Component**
```typescript
interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  onClear?: () => void;
  loading?: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = "Search...",
  onSubmit,
  onClear,
  loading = false,
}) => {
  return (
    <View style={styles.container}>
      <Icon name="magnify" size={20} color={Colors.neutral.gray400} />
      
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        placeholderTextColor={Colors.neutral.gray400}
      />
      
      {loading ? (
        <ActivityIndicator size="small" color={Colors.primary.main} />
      ) : value.length > 0 ? (
        <TouchableOpacity onPress={onClear}>
          <Icon name="close-circle" size={20} color={Colors.neutral.gray400} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};
```

## 🧩 Organism Components

### **Workout Card Component**
```typescript
interface WorkoutCardProps {
  workout: {
    id: string;
    name: string;
    description?: string;
    duration_minutes: number;
    difficulty: 'easy' | 'medium' | 'hard';
    calories_burned: number;
    category_name: string;
    equipment_needed?: string[];
    image_url?: string;
  };
  onPress: (workoutId: string) => void;
  onStart?: (workoutId: string) => void;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({
  workout,
  onPress,
  onStart,
}) => {
  const difficultyColor = getDifficultyColor(workout.difficulty);
  
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress(workout.id)}
      activeOpacity={0.8}>
      
      {workout.image_url && (
        <Image source={{ uri: workout.image_url }} style={styles.image} />
      )}
      
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>{workout.name}</Text>
            <Text style={styles.category}>{workout.category_name}</Text>
          </View>
          
          <View style={[styles.difficultyBadge, { backgroundColor: difficultyColor + '30' }]}>
            <Icon
              name={getDifficultyIcon(workout.difficulty)}
              size={16}
              color={difficultyColor}
            />
            <Text style={[styles.difficultyText, { color: difficultyColor }]}>
              {workout.difficulty}
            </Text>
          </View>
        </View>
        
        {workout.description && (
          <Text style={styles.description} numberOfLines={2}>
            {workout.description}
          </Text>
        )}
        
        <View style={styles.stats}>
          <StatItem
            icon="clock-outline"
            value={`${workout.duration_minutes} min`}
          />
          <StatItem
            icon="fire"
            value={`${workout.calories_burned} cal`}
          />
          {workout.equipment_needed?.length > 0 && (
            <StatItem
              icon="dumbbell"
              value={workout.equipment_needed.join(', ')}
            />
          )}
        </View>
        
        {onStart && (
          <View style={styles.actions}>
            <Button
              variant="primary"
              size="sm"
              onPress={() => onStart(workout.id)}
              icon="play">
              Start Workout
            </Button>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};
```

### **Chat Interface Component**
```typescript
interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isTyping?: boolean;
  placeholder?: string;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  onSendMessage,
  isTyping = false,
  placeholder = "Type a message...",
}) => {
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);
  
  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };
  
  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}>
        
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isUser={message.isUser}
          />
        ))}
        
        {isTyping && (
          <View style={styles.typingIndicator}>
            <TypingAnimation />
          </View>
        )}
      </ScrollView>
      
      <View style={styles.inputContainer}>
        <Input
          value={inputText}
          onChangeText={setInputText}
          placeholder={placeholder}
          multiline
          rightIcon="send"
          onRightIconPress={handleSend}
        />
      </View>
    </View>
  );
};
```

## 📋 Component Documentation Template

### **Component Specification**
```typescript
/**
 * WorkoutCard Component
 * 
 * @description Displays workout information in a card format
 * @category Organism
 * @example
 * <WorkoutCard
 *   workout={workoutData}
 *   onPress={handleWorkoutPress}
 *   onStart={handleWorkoutStart}
 * />
 */

interface WorkoutCardProps {
  /** Workout data object */
  workout: Workout;
  /** Callback when card is pressed */
  onPress: (workoutId: string) => void;
  /** Optional callback for start workout button */
  onStart?: (workoutId: string) => void;
  /** Show start button */
  showStartButton?: boolean;
  /** Custom styling */
  style?: ViewStyle;
}

// Default props
const defaultProps: Partial<WorkoutCardProps> = {
  showStartButton: true,
};

// Usage examples in Storybook format
const stories = {
  Default: {
    args: {
      workout: mockWorkout,
      onPress: () => {},
    },
  },
  WithStartButton: {
    args: {
      workout: mockWorkout,
      onPress: () => {},
      onStart: () => {},
      showStartButton: true,
    },
  },
  Loading: {
    args: {
      workout: mockWorkout,
      onPress: () => {},
      loading: true,
    },
  },
};
```

## 🎨 Theme System

### **Theme Provider**
```typescript
interface Theme {
  colors: typeof Colors;
  typography: typeof Typography;
  spacing: typeof Spacing;
  isDark: boolean;
}

const ThemeContext = React.createContext<Theme | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false);
  
  const theme: Theme = {
    colors: isDark ? DarkColors : Colors,
    typography: Typography,
    spacing: Spacing,
    isDark,
  };
  
  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
```

### **Responsive Design Utilities**
```typescript
// Screen size breakpoints
export const Breakpoints = {
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
};

// Responsive hook
export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  
  return {
    width,
    height,
    isSmall: width < Breakpoints.sm,
    isMedium: width >= Breakpoints.sm && width < Breakpoints.md,
    isLarge: width >= Breakpoints.md,
    isTablet: width >= Breakpoints.md && width < Breakpoints.lg,
    orientation: width > height ? 'landscape' : 'portrait',
  };
};

// Responsive style helper
export const responsive = (styles: {
  sm?: ViewStyle;
  md?: ViewStyle;
  lg?: ViewStyle;
}) => {
  const { isSmall, isMedium, isLarge } = useResponsive();
  
  return [
    isSmall && styles.sm,
    isMedium && styles.md,
    isLarge && styles.lg,
  ].filter(Boolean);
};
```

This comprehensive design system ensures consistency, scalability, and maintainability across the entire AI Home Training application.