# AI Home Training - Database Design & Optimization

## 🗄️ Database Architecture Overview

The AI Home Training app uses **PostgreSQL via Supabase** with a **normalized relational design** optimized for mobile app performance and scalability.

## 📊 Entity Relationship Diagram

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   auth.users    │    │    profiles     │    │workout_categories│
│                 │    │                 │    │                 │
│ • id (UUID) PK  │◄──►│ • id (UUID) PK  │    │ • id (UUID) PK  │
│ • email         │    │ • username      │    │ • name          │
│ • created_at    │    │ • full_name     │    │ • description   │
│ • ...           │    │ • avatar_url    │    │ • icon          │
│ (Supabase Auth) │    │ • fitness_level │    │ • color         │
└─────────────────┘    │ • goals[]       │    └─────────────────┘
                       │ • created_at    │            │
                       │ • updated_at    │            │
                       └─────────────────┘            │
                               │                      │
                               │                      │
        ┌─────────────────────────────────────────────┼──────────────────────┐
        │                      │                      │                      │
        ▼                      ▼                      ▼                      │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐            │
│workout_sessions │    │  user_progress  │    │    workouts     │◄───────────┘
│                 │    │                 │    │                 │
│ • id (UUID) PK  │    │ • id (UUID) PK  │    │ • id (UUID) PK  │
│ • user_id FK    │    │ • user_id FK    │    │ • category_id FK│
│ • workout_id FK │    │ • date (UNIQUE) │    │ • name          │
│ • started_at    │    │ • weight_kg     │    │ • description   │
│ • completed_at  │    │ • body_fat_%    │    │ • duration_min  │
│ • duration_min  │    │ • measurements  │    │ • difficulty    │
│ • calories_burn │    │ • notes         │    │ • equipment[]   │
│ • notes         │    │ • created_at    │    │ • calories_burn │
│ • rating        │    └─────────────────┘    │ • image_url     │
└─────────────────┘                           └─────────────────┘
        │                                             │
        │                                             │
        │                  ┌─────────────────┐       │
        │                  │   exercises     │       │
        │                  │                 │       │
        │                  │ • id (UUID) PK  │       │
        │                  │ • name          │       │
        │                  │ • description   │       │
        │                  │ • muscle_groups[]│      │
        │                  │ • equipment     │       │
        │                  │ • instructions[]│       │
        │                  │ • tips[]        │       │
        │                  │ • image_url     │       │
        │                  │ • video_url     │       │
        │                  └─────────────────┘       │
        │                           │                │
        │                           │                │
        │                  ┌─────────────────┐       │
        │                  │workout_exercises│       │
        │                  │                 │       │
        │                  │ • id (UUID) PK  │       │
        │                  │ • workout_id FK │◄──────┘
        │                  │ • exercise_id FK│◄──────┘
        │                  │ • order_index   │
        │                  │ • sets          │
        │                  │ • reps          │
        │                  │ • duration_sec  │
        │                  │ • rest_seconds  │
        │                  └─────────────────┘
        │
        │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ai_coach_convos  │    │  achievements   │    │user_achievements│
│                 │    │                 │    │                 │
│ • id (UUID) PK  │    │ • id (UUID) PK  │    │ • id (UUID) PK  │
│ • user_id FK    │◄─┐ │ • name          │    │ • user_id FK    │
│ • message       │  │ │ • description   │    │ • achievement_id│
│ • response      │  │ │ • icon          │◄──►│ • earned_at     │
│ • message_type  │  │ │ • points        │    └─────────────────┘
│ • created_at    │  │ │ • criteria JSON │
└─────────────────┘  │ └─────────────────┘
                     │
                     └─────────────────────────┘
```

## 🏗️ Table Design Specifications

### **Core Entity Tables**

#### **profiles** (User Extended Data)
```sql
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  fitness_level TEXT CHECK (fitness_level IN ('beginner', 'intermediate', 'advanced')),
  goals TEXT[], -- Array of user fitness goals
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_fitness_level ON profiles(fitness_level);
CREATE INDEX idx_profiles_updated_at ON profiles(updated_at);
```

#### **workout_categories** (Workout Classification)
```sql
CREATE TABLE workout_categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT, -- Material icon name
  color TEXT, -- Hex color code
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_workout_categories_name ON workout_categories(name);
```

#### **workouts** (Workout Definitions)
```sql
CREATE TABLE workouts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  category_id UUID REFERENCES workout_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER,
  difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  equipment_needed TEXT[], -- Array of equipment
  calories_burned INTEGER,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_workouts_category ON workouts(category_id);
CREATE INDEX idx_workouts_difficulty ON workouts(difficulty);
CREATE INDEX idx_workouts_duration ON workouts(duration_minutes);
CREATE INDEX idx_workouts_name_search ON workouts USING gin(to_tsvector('english', name));
CREATE INDEX idx_workouts_equipment ON workouts USING gin(equipment_needed);
```

#### **exercises** (Exercise Library)
```sql
CREATE TABLE exercises (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  muscle_groups TEXT[], -- Targeted muscle groups
  equipment TEXT, -- Required equipment
  instructions TEXT[], -- Step-by-step instructions
  tips TEXT[], -- Form tips and variations
  image_url TEXT,
  video_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_exercises_name ON exercises(name);
CREATE INDEX idx_exercises_muscle_groups ON exercises USING gin(muscle_groups);
CREATE INDEX idx_exercises_equipment ON exercises(equipment);
CREATE INDEX idx_exercises_search ON exercises USING gin(
  to_tsvector('english', name || ' ' || COALESCE(description, ''))
);
```

### **Relationship Tables**

#### **workout_exercises** (Workout-Exercise Junction)
```sql
CREATE TABLE workout_exercises (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  workout_id UUID REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id UUID REFERENCES exercises(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  sets INTEGER,
  reps INTEGER,
  duration_seconds INTEGER,
  rest_seconds INTEGER,
  UNIQUE(workout_id, order_index)
);

-- Indexes
CREATE INDEX idx_workout_exercises_workout ON workout_exercises(workout_id);
CREATE INDEX idx_workout_exercises_exercise ON workout_exercises(exercise_id);
CREATE INDEX idx_workout_exercises_order ON workout_exercises(workout_id, order_index);
```

### **User Activity Tables**

#### **workout_sessions** (User Workout History)
```sql
CREATE TABLE workout_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  workout_id UUID REFERENCES workouts(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_minutes INTEGER,
  calories_burned INTEGER,
  notes TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5)
);

-- Indexes
CREATE INDEX idx_workout_sessions_user ON workout_sessions(user_id);
CREATE INDEX idx_workout_sessions_workout ON workout_sessions(workout_id);
CREATE INDEX idx_workout_sessions_completed ON workout_sessions(completed_at DESC);
CREATE INDEX idx_workout_sessions_user_completed ON workout_sessions(user_id, completed_at DESC);
```

#### **user_progress** (Progress Tracking)
```sql
CREATE TABLE user_progress (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE DEFAULT CURRENT_DATE,
  weight_kg DECIMAL(5,2),
  body_fat_percentage DECIMAL(4,2),
  measurements JSONB, -- Flexible measurements storage
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Indexes
CREATE INDEX idx_user_progress_user ON user_progress(user_id);
CREATE INDEX idx_user_progress_date ON user_progress(date DESC);
CREATE INDEX idx_user_progress_user_date ON user_progress(user_id, date DESC);
CREATE INDEX idx_user_progress_measurements ON user_progress USING gin(measurements);
```

#### **ai_coach_conversations** (Chat History)
```sql
CREATE TABLE ai_coach_conversations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  response TEXT,
  message_type TEXT CHECK (message_type IN ('user', 'assistant')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_ai_conversations_user ON ai_coach_conversations(user_id);
CREATE INDEX idx_ai_conversations_created ON ai_coach_conversations(created_at DESC);
CREATE INDEX idx_ai_conversations_user_created ON ai_coach_conversations(user_id, created_at DESC);
CREATE INDEX idx_ai_conversations_search ON ai_coach_conversations USING gin(
  to_tsvector('english', message)
);
```

## 🔐 Row Level Security (RLS) Design

### **Security Policies**
```sql
-- Enable RLS on user tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_coach_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- Profile policies
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Workout session policies
CREATE POLICY "Users can manage own sessions" ON workout_sessions FOR ALL USING (auth.uid() = user_id);

-- Progress tracking policies
CREATE POLICY "Users can manage own progress" ON user_progress FOR ALL USING (auth.uid() = user_id);

-- AI conversation policies
CREATE POLICY "Users can manage own conversations" ON ai_coach_conversations FOR ALL USING (auth.uid() = user_id);

-- Achievement policies
CREATE POLICY "Users can view own achievements" ON user_achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert achievements" ON user_achievements FOR INSERT WITH CHECK (true);
```

## ⚡ Performance Optimization Strategies

### **Query Optimization**

#### **Efficient Workout Queries**
```sql
-- Optimized workout listing with category info
SELECT w.*, wc.name as category_name, wc.color as category_color,
       COUNT(we.exercise_id) as exercise_count
FROM workouts w
LEFT JOIN workout_categories wc ON w.category_id = wc.id
LEFT JOIN workout_exercises we ON w.id = we.workout_id
WHERE w.difficulty = $1 AND wc.name = $2
GROUP BY w.id, wc.id
ORDER BY w.name
LIMIT 20 OFFSET $3;

-- Index for above query
CREATE INDEX idx_workouts_optimized ON workouts(difficulty, category_id, name);
```

#### **User Progress Queries**
```sql
-- Recent progress with trend calculation
WITH progress_with_lag AS (
  SELECT *,
    LAG(weight_kg, 1) OVER (ORDER BY date) as prev_weight,
    LAG(body_fat_percentage, 1) OVER (ORDER BY date) as prev_body_fat
  FROM user_progress 
  WHERE user_id = $1 
  ORDER BY date DESC 
  LIMIT 30
)
SELECT *,
  CASE 
    WHEN prev_weight IS NOT NULL 
    THEN weight_kg - prev_weight 
    ELSE 0 
  END as weight_change,
  CASE 
    WHEN prev_body_fat IS NOT NULL 
    THEN body_fat_percentage - prev_body_fat 
    ELSE 0 
  END as body_fat_change
FROM progress_with_lag;
```

### **Materialized Views for Analytics**

#### **User Statistics View**
```sql
CREATE MATERIALIZED VIEW user_workout_stats AS
SELECT 
  ws.user_id,
  COUNT(*) as total_workouts,
  SUM(ws.duration_minutes) as total_minutes,
  AVG(ws.rating) as avg_rating,
  MAX(ws.completed_at) as last_workout,
  COUNT(CASE WHEN ws.completed_at >= NOW() - INTERVAL '7 days' THEN 1 END) as workouts_this_week,
  COUNT(CASE WHEN ws.completed_at >= NOW() - INTERVAL '30 days' THEN 1 END) as workouts_this_month
FROM workout_sessions ws
WHERE ws.completed_at IS NOT NULL
GROUP BY ws.user_id;

-- Refresh strategy
CREATE OR REPLACE FUNCTION refresh_user_stats()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY user_workout_stats;
END;
$$ LANGUAGE plpgsql;

-- Schedule refresh (Supabase Edge Functions or cron job)
SELECT cron.schedule('refresh-user-stats', '0 * * * *', 'SELECT refresh_user_stats();');
```

### **Partitioning Strategy**

#### **Time-Based Partitioning for Large Tables**
```sql
-- Partition workout_sessions by month for historical data
CREATE TABLE workout_sessions_2024_01 PARTITION OF workout_sessions
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE workout_sessions_2024_02 PARTITION OF workout_sessions
FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

-- Automatic partition management
CREATE OR REPLACE FUNCTION create_monthly_partitions()
RETURNS void AS $$
DECLARE
  start_date DATE;
  end_date DATE;
  partition_name TEXT;
BEGIN
  start_date := date_trunc('month', NOW());
  end_date := start_date + INTERVAL '1 month';
  partition_name := 'workout_sessions_' || to_char(start_date, 'YYYY_MM');
  
  EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF workout_sessions
                  FOR VALUES FROM (%L) TO (%L)',
                  partition_name, start_date, end_date);
END;
$$ LANGUAGE plpgsql;
```

## 📊 Data Integrity & Constraints

### **Check Constraints**
```sql
-- Ensure valid ratings
ALTER TABLE workout_sessions 
ADD CONSTRAINT valid_rating CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5));

-- Ensure positive durations
ALTER TABLE workouts 
ADD CONSTRAINT positive_duration CHECK (duration_minutes > 0);

-- Ensure valid difficulty levels
ALTER TABLE workouts 
ADD CONSTRAINT valid_difficulty CHECK (difficulty IN ('easy', 'medium', 'hard'));

-- Ensure valid fitness levels
ALTER TABLE profiles 
ADD CONSTRAINT valid_fitness_level CHECK (fitness_level IN ('beginner', 'intermediate', 'advanced'));
```

### **Triggers for Data Consistency**

#### **Auto-Update Timestamps**
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### **Profile Creation Trigger**
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

## 🔍 Advanced Query Patterns

### **Full-Text Search Implementation**
```sql
-- Add search vectors
ALTER TABLE workouts ADD COLUMN search_vector tsvector;
ALTER TABLE exercises ADD COLUMN search_vector tsvector;

-- Update search vectors
UPDATE workouts SET search_vector = 
  to_tsvector('english', name || ' ' || COALESCE(description, '') || ' ' || 
              COALESCE(array_to_string(equipment_needed, ' '), ''));

UPDATE exercises SET search_vector = 
  to_tsvector('english', name || ' ' || COALESCE(description, '') || ' ' || 
              COALESCE(array_to_string(muscle_groups, ' '), ''));

-- Create GIN indexes for search
CREATE INDEX idx_workouts_search_vector ON workouts USING gin(search_vector);
CREATE INDEX idx_exercises_search_vector ON exercises USING gin(search_vector);

-- Search function
CREATE OR REPLACE FUNCTION search_workouts(search_query TEXT)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  category_name TEXT,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT w.id, w.name, w.description, wc.name as category_name,
         ts_rank(w.search_vector, plainto_tsquery('english', search_query)) as rank
  FROM workouts w
  LEFT JOIN workout_categories wc ON w.category_id = wc.id
  WHERE w.search_vector @@ plainto_tsquery('english', search_query)
  ORDER BY rank DESC
  LIMIT 20;
END;
$$ LANGUAGE plpgsql;
```

### **Analytics Queries**
```sql
-- User engagement metrics
WITH user_engagement AS (
  SELECT 
    user_id,
    COUNT(*) as total_sessions,
    COUNT(CASE WHEN completed_at >= NOW() - INTERVAL '7 days' THEN 1 END) as recent_sessions,
    AVG(CASE WHEN completed_at >= NOW() - INTERVAL '30 days' 
        THEN EXTRACT(EPOCH FROM (completed_at - started_at))/60 END) as avg_session_duration,
    MAX(completed_at) as last_activity
  FROM workout_sessions
  WHERE completed_at IS NOT NULL
  GROUP BY user_id
)
SELECT 
  CASE 
    WHEN recent_sessions >= 3 THEN 'highly_active'
    WHEN recent_sessions >= 1 THEN 'active'
    WHEN last_activity >= NOW() - INTERVAL '30 days' THEN 'dormant'
    ELSE 'inactive'
  END as engagement_level,
  COUNT(*) as user_count,
  AVG(total_sessions) as avg_total_sessions,
  AVG(avg_session_duration) as avg_duration_minutes
FROM user_engagement
GROUP BY engagement_level;
```

## 🚀 Scaling Considerations

### **Read Replicas Strategy**
```sql
-- Read-only queries for analytics
-- Configure read replica in Supabase for:
-- - User statistics queries
-- - Search operations
-- - Reporting dashboards
-- - AI coach context loading
```

### **Connection Pooling Configuration**
```typescript
// Supabase client with optimized settings
const supabase = createClient(url, key, {
  db: {
    schema: 'public',
  },
  auth: {
    autoRefreshToken: true,
    persistSession: true,
  },
  global: {
    headers: {
      'x-application-name': 'ai-home-training',
    },
  },
});
```

### **Caching Strategy**
```sql
-- Cache frequently accessed data
CREATE MATERIALIZED VIEW popular_workouts AS
SELECT w.*, wc.name as category_name, COUNT(ws.id) as usage_count
FROM workouts w
LEFT JOIN workout_categories wc ON w.category_id = wc.id
LEFT JOIN workout_sessions ws ON w.id = ws.workout_id
WHERE ws.completed_at >= NOW() - INTERVAL '30 days'
GROUP BY w.id, wc.id
ORDER BY usage_count DESC
LIMIT 100;

-- Refresh every hour
SELECT cron.schedule('refresh-popular-workouts', '0 * * * *', 
  'REFRESH MATERIALIZED VIEW CONCURRENTLY popular_workouts;');
```

This database design provides a solid foundation for the AI Home Training app with optimal performance, scalability, and data integrity.