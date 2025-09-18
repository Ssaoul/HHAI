-- Create workout recordings table
CREATE TABLE IF NOT EXISTS workout_recordings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    recording_data JSONB NOT NULL DEFAULT '[]'::jsonb,
    performance_data JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create exercise performances table for easier querying
CREATE TABLE IF NOT EXISTS exercise_performances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL,
    sets_completed INTEGER NOT NULL DEFAULT 0,
    total_time INTEGER NOT NULL DEFAULT 0, -- in milliseconds
    rest_time INTEGER NOT NULL DEFAULT 0, -- in milliseconds
    intensity VARCHAR(10) NOT NULL DEFAULT 'medium' CHECK (intensity IN ('low', 'medium', 'high')),
    actual_reps INTEGER[] DEFAULT '{}',
    actual_weights DECIMAL[] DEFAULT '{}',
    heart_rate_data INTEGER[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_workout_recordings_session_id ON workout_recordings(session_id);
CREATE INDEX IF NOT EXISTS idx_exercise_performances_session_id ON exercise_performances(session_id);
CREATE INDEX IF NOT EXISTS idx_exercise_performances_exercise_id ON exercise_performances(exercise_id);
CREATE INDEX IF NOT EXISTS idx_exercise_performances_intensity ON exercise_performances(intensity);

-- Update workout_sessions table to include notes if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'workout_sessions' 
                   AND column_name = 'notes') THEN
        ALTER TABLE workout_sessions ADD COLUMN notes TEXT;
    END IF;
END $$;

-- Enable RLS on new tables
ALTER TABLE workout_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_performances ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for workout_recordings
CREATE POLICY "Users can view their own workout recordings" 
ON workout_recordings FOR SELECT 
USING (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can insert their own workout recordings" 
ON workout_recordings FOR INSERT 
WITH CHECK (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can update their own workout recordings" 
ON workout_recordings FOR UPDATE 
USING (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can delete their own workout recordings" 
ON workout_recordings FOR DELETE 
USING (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

-- Create RLS policies for exercise_performances
CREATE POLICY "Users can view their own exercise performances" 
ON exercise_performances FOR SELECT 
USING (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can insert their own exercise performances" 
ON exercise_performances FOR INSERT 
WITH CHECK (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can update their own exercise performances" 
ON exercise_performances FOR UPDATE 
USING (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

CREATE POLICY "Users can delete their own exercise performances" 
ON exercise_performances FOR DELETE 
USING (
    session_id IN (
        SELECT id FROM workout_sessions WHERE user_id = auth.uid()
    )
);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_workout_recordings_updated_at 
    BEFORE UPDATE ON workout_recordings 
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

CREATE TRIGGER update_exercise_performances_updated_at 
    BEFORE UPDATE ON exercise_performances 
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Create view for workout recording statistics
CREATE OR REPLACE VIEW workout_recording_stats AS
SELECT 
    ws.user_id,
    ws.workout_id,
    w.name as workout_name,
    COUNT(ws.id) as total_sessions,
    AVG(ws.duration_minutes) as avg_duration_minutes,
    MIN(ws.duration_minutes) as best_time_minutes,
    SUM(ws.calories_burned) as total_calories,
    AVG(ws.calories_burned) as avg_calories
FROM workout_sessions ws
JOIN workouts w ON ws.workout_id = w.id
WHERE ws.completed_at IS NOT NULL
GROUP BY ws.user_id, ws.workout_id, w.name;

-- Create view for exercise performance trends
CREATE OR REPLACE VIEW exercise_performance_trends AS
SELECT 
    ep.exercise_id,
    e.name as exercise_name,
    ws.user_id,
    DATE_TRUNC('day', ws.completed_at) as date,
    AVG(CASE WHEN array_length(ep.actual_reps, 1) > 0 
        THEN (SELECT AVG(unnest) FROM unnest(ep.actual_reps)) 
        ELSE 0 END) as avg_reps,
    AVG(CASE WHEN array_length(ep.actual_weights, 1) > 0 
        THEN (SELECT AVG(unnest) FROM unnest(ep.actual_weights)) 
        ELSE 0 END) as avg_weight,
    COUNT(*) as sessions_count,
    AVG(ep.total_time) as avg_time_ms
FROM exercise_performances ep
JOIN workout_sessions ws ON ep.session_id = ws.id
JOIN exercises e ON ep.exercise_id = e.id
WHERE ws.completed_at IS NOT NULL
GROUP BY ep.exercise_id, e.name, ws.user_id, DATE_TRUNC('day', ws.completed_at)
ORDER BY ws.user_id, ep.exercise_id, date DESC;

-- Create function to get workout comparison data
CREATE OR REPLACE FUNCTION get_workout_comparison(
    p_user_id UUID,
    p_session_ids UUID[]
) RETURNS TABLE (
    session_id UUID,
    workout_name TEXT,
    duration_minutes INTEGER,
    calories_burned INTEGER,
    avg_intensity TEXT,
    exercise_count BIGINT,
    completed_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ws.id as session_id,
        w.name as workout_name,
        ws.duration_minutes,
        ws.calories_burned,
        CASE 
            WHEN AVG(CASE ep.intensity 
                WHEN 'high' THEN 3 
                WHEN 'medium' THEN 2 
                ELSE 1 END) > 2.5 THEN 'high'
            WHEN AVG(CASE ep.intensity 
                WHEN 'high' THEN 3 
                WHEN 'medium' THEN 2 
                ELSE 1 END) > 1.5 THEN 'medium'
            ELSE 'low'
        END as avg_intensity,
        COUNT(DISTINCT ep.exercise_id) as exercise_count,
        ws.completed_at
    FROM workout_sessions ws
    JOIN workouts w ON ws.workout_id = w.id
    LEFT JOIN exercise_performances ep ON ws.id = ep.session_id
    WHERE ws.user_id = p_user_id 
        AND ws.id = ANY(p_session_ids)
        AND ws.completed_at IS NOT NULL
    GROUP BY ws.id, w.name, ws.duration_minutes, ws.calories_burned, ws.completed_at
    ORDER BY ws.completed_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;