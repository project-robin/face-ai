# 🔧 Playbook Feature - Technical Reference

**Date:** October 29, 2025  
**Version:** 1.0

---

## 📚 Database Schema Reference

### **Table: playbook_progress**

```sql
CREATE TABLE public.playbook_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES analysis_reports(id) ON DELETE CASCADE,
  step_id TEXT NOT NULL,
  phase_id TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  last_completed_date DATE,
  current_streak_days INTEGER DEFAULT 0,
  best_streak_days INTEGER DEFAULT 0,
  notes TEXT,
  attached_photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_user_report_step UNIQUE(user_id, report_id, step_id)
);
```

**Indexes:**
- `idx_playbook_progress_user_report` - (user_id, report_id)
- `idx_playbook_progress_phase` - (phase_id)
- `idx_playbook_progress_completed` - (completed, completed_at DESC)

---

### **Table: check_in_logs**

```sql
CREATE TABLE public.check_in_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES analysis_reports(id) ON DELETE CASCADE,
  check_in_type TEXT NOT NULL,
  check_in_date DATE NOT NULL,
  photo_url TEXT,
  notes TEXT,
  mood_rating INTEGER CHECK (mood_rating >= 1 AND mood_rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_user_report_checkin UNIQUE(user_id, report_id, check_in_type, check_in_date)
);
```

**Indexes:**
- `idx_check_in_logs_user_report` - (user_id, report_id)
- `idx_check_in_logs_date` - (check_in_date DESC)

---

### **Table: user_calendar_tokens**

```sql
CREATE TABLE public.user_calendar_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  calendar_id TEXT DEFAULT 'primary',
  sync_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Indexes:**
- `idx_calendar_tokens_user` - (user_id)
- `idx_calendar_tokens_expires` - (expires_at)

---

## 🔧 Database Functions

### **Function: calculate_streak()**

```sql
calculate_streak(
  p_user_id UUID,
  p_report_id UUID,
  p_step_id TEXT,
  p_completion_date DATE
) RETURNS TABLE(current_streak INTEGER, best_streak INTEGER)
```

**Logic:**
- First completion: streak = 1
- Same day: no change
- Consecutive day: increment streak
- Gap: reset to 1
- Updates best_streak if current > best

---

### **Function: get_user_streak_stats()**

```sql
get_user_streak_stats(
  p_user_id UUID,
  p_report_id UUID
) RETURNS TABLE(
  total_completed INTEGER,
  current_best_streak INTEGER,
  last_activity_date DATE
)
```

**Returns:**
- Total completed steps
- Best streak achieved
- Last activity date

---

### **Function: is_calendar_connected()**

```sql
is_calendar_connected(p_user_id UUID) RETURNS BOOLEAN
```

**Checks:**
- User has calendar tokens
- sync_enabled = true
- Token not expired

---

## 🔐 RLS Policies

### **playbook_progress Policies:**
1. SELECT: `auth.uid() = user_id`
2. INSERT: `auth.uid() = user_id`
3. UPDATE: `auth.uid() = user_id`
4. DELETE: `auth.uid() = user_id`

### **check_in_logs Policies:**
1. SELECT: `auth.uid() = user_id`
2. INSERT: `auth.uid() = user_id`
3. UPDATE: `auth.uid() = user_id`
4. DELETE: `auth.uid() = user_id`

### **user_calendar_tokens Policies:**
1. SELECT: `auth.uid() = user_id`
2. INSERT: `auth.uid() = user_id`
3. UPDATE: `auth.uid() = user_id`
4. DELETE: `auth.uid() = user_id`

---

## 📡 API Endpoints

### **POST /api/playbook/log-completion**

**Request:**
```json
{
  "reportId": "uuid",
  "stepId": "string",
  "phaseId": "string",
  "notes": "optional string",
  "photoBase64": "optional base64"
}
```

**Response:**
```json
{
  "success": true,
  "progress": {
    "completed": true,
    "completedAt": "ISO timestamp",
    "currentStreak": 5,
    "bestStreak": 10,
    "photoUrl": "optional url"
  }
}
```

---

### **GET /api/playbook/get-progress?reportId=uuid**

**Response:**
```json
{
  "success": true,
  "progress": [...],
  "stats": {
    "totalCompleted": 15,
    "bestStreak": 10,
    "lastActivity": "2025-10-29"
  }
}
```

---

### **POST /api/playbook/export-to-calendar**

**Request:**
```json
{
  "reportId": "uuid",
  "startDate": "2025-10-29",
  "preferences": {...}
}
```

**Response:**
```json
{
  "success": true,
  "eventsCreated": 30,
  "calendarLink": "https://calendar.google.com/calendar/r"
}
```

---

## 🧪 Testing Queries

### **Test Streak Calculation:**
```sql
SELECT * FROM calculate_streak(
  'user-uuid',
  'report-uuid',
  'step-1',
  CURRENT_DATE
);
```

### **Test Progress Stats:**
```sql
SELECT * FROM get_user_streak_stats(
  'user-uuid',
  'report-uuid'
);
```

### **Test Calendar Connection:**
```sql
SELECT is_calendar_connected('user-uuid');
```

---

## 📊 Performance Metrics

**Expected Query Times:**
- Get progress: <50ms (with indexes)
- Calculate streak: <100ms
- Get stats: <50ms
- Calendar check: <20ms

**Storage:**
- playbook_progress: ~1KB per step
- check_in_logs: ~2KB per check-in
- user_calendar_tokens: ~500B per user

---

**Last Updated:** October 29, 2025

