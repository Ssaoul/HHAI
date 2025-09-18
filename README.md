# AI Home Training App

A React Native mobile application for AI-powered home fitness training with Supabase backend integration.

## 🚀 Features

- **🤖 AI Fitness Coach**: Personalized chat-based coaching for workout advice, nutrition tips, and motivation
- **💪 Workout Library**: Categorized workouts with difficulty levels, equipment requirements, and calorie tracking
- **📊 Progress Tracking**: Monitor weight, body fat percentage, and workout history with visual analytics
- **🔐 Secure Authentication**: Email/password signup and login with Supabase Auth
- **🎯 Exercise Database**: Detailed exercise instructions with sets, reps, and rest periods
- **🏆 Achievement System**: Gamification with achievements and progress streaks
- **📱 Responsive Design**: Beautiful UI optimized for both iOS and Android

## 🛠 Tech Stack

- **Frontend**: React Native with TypeScript
- **Backend**: Supabase (PostgreSQL, Authentication, Real-time)
- **Navigation**: React Navigation (Stack & Tab Navigation)
- **Icons**: React Native Vector Icons (Material Community Icons)
- **State Management**: React Hooks
- **Styling**: StyleSheet (React Native)

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- React Native development environment set up
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)
- Supabase account

## 🚧 Installation

1. **Install dependencies**:
```bash
npm install
```

2. **iOS specific setup** (macOS only):
```bash
cd ios && pod install && cd ..
```

## ⚙️ Configuration

### 1. Create Supabase Project
- Go to [supabase.com](https://supabase.com) and create a new project
- Wait for the project to be fully set up

### 2. Environment Variables
Update the `.env` file with your Supabase credentials:
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup
- Go to your Supabase dashboard
- Navigate to **SQL Editor**
- Copy and run the SQL from `supabase/schema.sql` file
- This will create all necessary tables, policies, and sample data

### 4. React Native Vector Icons Setup

**For Android**:
Add this to `android/app/build.gradle`:
```gradle
apply from: file("../../node_modules/react-native-vector-icons/fonts.gradle");
```

**For iOS** (if using iOS):
- Follow the setup instructions for react-native-vector-icons
- Add fonts to `Info.plist`

## 🏃 Running the App

### Android
```bash
npm run android
```

### iOS (macOS only)
```bash
npm run ios
```

### Metro Bundler
```bash
npm start
```

## 📁 Project Structure

```
AIHomeTraining/
├── src/
│   ├── lib/
│   │   └── supabase.ts              # Supabase client configuration
│   ├── navigation/
│   │   ├── AuthNavigator.tsx        # Authentication flow navigation
│   │   └── MainNavigator.tsx        # Main app navigation with tabs
│   ├── screens/
│   │   ├── auth/                    # Authentication screens
│   │   │   ├── WelcomeScreen.tsx    # Onboarding screen
│   │   │   ├── LoginScreen.tsx      # User login
│   │   │   └── SignUpScreen.tsx     # User registration
│   │   └── main/                    # Main app screens
│   │       ├── HomeScreen.tsx       # Dashboard with stats
│   │       ├── WorkoutsScreen.tsx   # Workout catalog
│   │       ├── WorkoutDetailScreen.tsx # Individual workout details
│   │       ├── ExerciseDetailScreen.tsx # Exercise information
│   │       ├── ProgressScreen.tsx   # Progress tracking
│   │       ├── AICoachScreen.tsx    # AI chat interface
│   │       └── ProfileScreen.tsx    # User profile & settings
├── supabase/
│   └── schema.sql                   # Complete database schema
├── App.tsx                          # Root component with auth logic
├── .env                             # Environment variables
└── README.md                        # This file
```

## 🗄️ Database Schema

### Core Tables
- **`profiles`** - Extended user profiles
- **`workout_categories`** - Workout categorization (Strength, Cardio, Yoga, etc.)
- **`workouts`** - Workout definitions with metadata
- **`exercises`** - Exercise library with instructions
- **`workout_exercises`** - Many-to-many workout-exercise relationships

### User Data
- **`workout_sessions`** - User workout history and tracking
- **`user_progress`** - Weight, body fat, and measurement tracking
- **`ai_coach_conversations`** - Chat history with AI coach
- **`user_achievements`** - Achievement system progress

### Security
- Row Level Security (RLS) enabled on all user tables
- Policies ensure users can only access their own data
- Automatic profile creation trigger for new users

## 🎯 Key Features Detail

### Authentication Flow
- Welcome screen with app introduction
- Email/password registration with validation
- Secure login with session management
- Automatic profile creation on first signup

### AI Coach System
- Context-aware responses for fitness questions
- Workout recommendations based on user goals
- Nutrition advice and meal planning tips
- Motivation and progress encouragement
- Conversation history persistence across sessions

### Workout Management
- Browse workouts by category (Strength, Cardio, Yoga, HIIT)
- Filter by difficulty level (Easy, Medium, Hard)
- Detailed workout information with:
  - Exercise list with sets/reps
  - Equipment requirements
  - Estimated duration and calories
  - Difficulty indicators
- Start workout sessions with tracking

### Progress Analytics
- Weight and body fat percentage logging
- Historical progress visualization
- Workout streak tracking
- Achievement system with unlockable badges
- Notes and observations for each entry

## 🔧 Development

### Available Scripts
- `npm start` - Start Metro bundler
- `npm run android` - Run Android development build
- `npm run ios` - Run iOS development build (macOS only)
- `npm run lint` - Run ESLint
- `npm test` - Run Jest tests

### Code Style
- TypeScript for type safety
- ESLint for code quality
- Prettier for formatting
- Material Design principles for UI/UX

## 🐛 Troubleshooting

### Common Issues

**Metro bundler issues**:
```bash
npx react-native start --reset-cache
```

**Android build issues**:
```bash
cd android && ./gradlew clean && cd ..
```

**iOS build issues** (macOS):
```bash
cd ios && pod install && cd ..
```

**Supabase connection issues**:
- Verify `.env` file has correct credentials
- Check if Supabase project is active
- Ensure database schema was created successfully

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the troubleshooting section above
- Review Supabase and React Native documentation

## 🙏 Acknowledgments

- [Supabase](https://supabase.com) for the backend infrastructure
- [React Native](https://reactnative.dev) for the mobile framework
- [React Navigation](https://reactnavigation.org) for navigation
- [Material Community Icons](https://materialdesignicons.com/) for icons