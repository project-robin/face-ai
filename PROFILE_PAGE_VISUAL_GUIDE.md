# Profile Page Update - Visual Guide

## Before & After Comparison

### BEFORE (Original Profile Page):
```
┌─────────────────────────────────────────────┐
│ [Profile Header]                            │
│  👤 User Name                    [Sign Out] │
│  user@email.com                             │
│  Member since March 2024                    │
└─────────────────────────────────────────────┘

┌──────────────┬──────────────┬──────────────┐
│ Total Reports│ Latest Score │ Last Analysis│
│     5        │     7.2      │   2 days ago │
└──────────────┴──────────────┴──────────────┘

┌─────────────────────────────────────────────┐
│ Analysis History          [New Analysis]    │
│                                             │
│ [Report 1] 7.2 | March 15, 2024            │
│ [Report 2] 6.8 | March 10, 2024            │
└─────────────────────────────────────────────┘
```

### AFTER (Updated Profile Page):
```
┌─────────────────────────────────────────────┐
│ [Profile Header]                            │
│  👤 User Name                    [Sign Out] │
│  user@email.com                             │
│  Member since March 2024                    │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐  ⬅️ NEW!
│ Profile Information       [Edit Profile] 📝 │
│                                             │
│ ┌────────────┬────────────┬────────────┐   │
│ │ 📅 Age     │ 👥 Gender  │ 👥 Ethnicity│   │
│ │  28 years  │  Male      │  East Asian │   │
│ └────────────┴────────────┴────────────┘   │
│                                             │
│ ┌────────────┬────────────┬────────────┐   │
│ │ 💧 Skin    │ ❤️ Lifestyle│ 🎯 Goals   │   │
│ │  Combination│ Active    │ Improve... │   │
│ └────────────┴────────────┴────────────┘   │
│                                             │
│ [Complete Your Profile Banner] ⬅️ if incomplete
└─────────────────────────────────────────────┘

┌──────────────┬──────────────┬──────────────┐
│ Total Reports│ Latest Score │ Last Analysis│
│     5        │     7.2      │   2 days ago │
└──────────────┴──────────────┴──────────────┘

┌─────────────────────────────────────────────┐
│ Analysis History          [New Analysis]    │
│                                             │
│ [Report 1] 7.2 | March 15, 2024            │
│ [Report 2] 6.8 | March 10, 2024            │
└─────────────────────────────────────────────┘
```

---

## New Profile Information Section Details

### Card Layout (Desktop - 3 columns):
```
┌─────────────────────────────────────────────────────────────┐
│ Profile Information                     [Edit Profile] 📝   │
│                                                             │
│  ┌──────────────────┬──────────────────┬─────────────────┐ │
│  │ 📅 AGE           │ 👥 GENDER        │ 👥 ETHNICITY    │ │
│  │ 28 years         │ Male             │ East Asian      │ │
│  └──────────────────┴──────────────────┴─────────────────┘ │
│                                                             │
│  ┌──────────────────┬──────────────────┬─────────────────┐ │
│  │ 💧 SKIN TYPE     │ ❤️ LIFESTYLE     │ 🎯 HEALTH GOALS │ │
│  │ Combination      │ Active (regular  │ Improve skin    │ │
│  │                  │ exercise)        │ texture, reduce │ │
│  │                  │                  │ fine lines      │ │
│  └──────────────────┴──────────────────┴─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Card Layout (Tablet - 2 columns):
```
┌─────────────────────────────────────────────┐
│ Profile Information       [Edit Profile] 📝 │
│                                             │
│  ┌──────────────────┬──────────────────┐   │
│  │ 📅 AGE           │ 👥 GENDER        │   │
│  │ 28 years         │ Male             │   │
│  └──────────────────┴──────────────────┘   │
│                                             │
│  ┌──────────────────┬──────────────────┐   │
│  │ 👥 ETHNICITY     │ 💧 SKIN TYPE     │   │
│  │ East Asian       │ Combination      │   │
│  └──────────────────┴──────────────────┘   │
│                                             │
│  ┌──────────────────┬──────────────────┐   │
│  │ ❤️ LIFESTYLE     │ 🎯 HEALTH GOALS  │   │
│  │ Active (regular  │ Improve skin     │   │
│  │ exercise)        │ texture...       │   │
│  └──────────────────┴──────────────────┘   │
└─────────────────────────────────────────────┘
```

### Card Layout (Mobile - 1 column):
```
┌──────────────────────────┐
│ Profile Information      │
│    [Edit Profile] 📝     │
│                          │
│  ┌────────────────────┐  │
│  │ 📅 AGE             │  │
│  │ 28 years           │  │
│  └────────────────────┘  │
│                          │
│  ┌────────────────────┐  │
│  │ 👥 GENDER          │  │
│  │ Male               │  │
│  └────────────────────┘  │
│                          │
│  ┌────────────────────┐  │
│  │ 👥 ETHNICITY       │  │
│  │ East Asian         │  │
│  └────────────────────┘  │
│                          │
│  ┌────────────────────┐  │
│  │ 💧 SKIN TYPE       │  │
│  │ Combination        │  │
│  └────────────────────┘  │
│                          │
│  ┌────────────────────┐  │
│  │ ❤️ LIFESTYLE       │  │
│  │ Active (regular    │  │
│  │ exercise)          │  │
│  └────────────────────┘  │
│                          │
│  ┌────────────────────┐  │
│  │ 🎯 HEALTH GOALS    │  │
│  │ Improve skin       │  │
│  │ texture, reduce    │  │
│  │ fine lines         │  │
│  └────────────────────┘  │
└──────────────────────────┘
```

---

## Onboarding Completion Prompt

**When Profile is NOT Complete:**
```
┌─────────────────────────────────────────────────────────┐
│ 🎯 Complete Your Profile                                │
│                                                         │
│ Add your demographic information to get personalized,   │
│ accurate facial analysis results based on your ethnic   │
│ background, age, and health goals.                      │
│                                                         │
│           [Complete Profile] ▶                          │
└─────────────────────────────────────────────────────────┘
```

---

## Edit Profile Flow

### Step 1: User Clicks "Edit Profile" Button
```
┌─────────────────────────────────────────────┐
│ Profile Information       [Edit Profile] 📝 │  ⬅️ Click here
│                                             │
│ [Demographic cards displayed...]            │
└─────────────────────────────────────────────┘
```

### Step 2: Navigates to Onboarding Page (Pre-filled)
```
┌─────────────────────────────────────────────┐
│         Edit Your Profile                   │  ⬅️ Changed heading
│                                             │
│ Update your demographic information to      │  ⬅️ Changed description
│ continue receiving personalized results     │
│                                             │
│ ┌─────────────────────────────────────┐   │
│ │ Form with existing data pre-filled   │   │  ⬅️ Pre-filled!
│ │                                      │   │
│ │ Age: [28]                            │   │
│ │ Gender: [Male ▼]                     │   │
│ │ Ethnicity: [East Asian ▼]           │   │
│ │ ...                                  │   │
│ └─────────────────────────────────────┘   │
│                                             │
│  [Cancel]  [Update Profile] ▶               │  ⬅️ Different buttons
└─────────────────────────────────────────────┘
```

### Step 3: After Clicking "Update Profile"
```
✅ Profile Updated!

Redirects to: /profile

Shows updated demographic data
```

### Step 3 (Alternative): After Clicking "Cancel"
```
❌ Changes Discarded

Redirects to: /profile

Shows original demographic data (no changes)
```

---

## User Experience Flows

### Flow 1: New User (No Profile Data)
```
1. Login → Profile Page
   └─> Shows "Complete Your Profile" banner
   └─> All fields show "Not specified"

2. Click "Complete Profile" or "Edit Profile"
   └─> Navigate to /onboarding
   └─> Form is empty (initial setup)
   └─> Buttons: [Skip for now] [Complete Setup]

3. Fill form and submit
   └─> Navigate to /analysis
   
4. Return to Profile Page
   └─> All demographic data now displays
   └─> Banner disappears
```

### Flow 2: Existing User (With Profile Data)
```
1. Login → Profile Page
   └─> Shows all demographic data in cards
   └─> No completion banner

2. Click "Edit Profile"
   └─> Navigate to /onboarding
   └─> Form pre-filled with current data
   └─> Buttons: [Cancel] [Update Profile]

3. Update fields and submit
   └─> Navigate back to /profile
   └─> Shows updated data

4. Or click "Cancel"
   └─> Navigate back to /profile
   └─> Shows original data (no changes)
```

---

## Design System Elements Used

### Glass Card Style:
```css
.glass-card {
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 1rem;
  box-shadow: 
    0 8px 32px 0 rgba(0, 0, 0, 0.08),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.5);
}
```

### Sage Color Palette:
```css
--sage-50: #E4E5DF   /* Light sage background */
--sage-100: #989990  /* Medium sage for icons */
```

### Icons Used:
- 📅 Calendar (Age)
- 👥 Users (Gender, Ethnicity)
- 💧 Droplet (Skin Type)
- ❤️ Heart (Lifestyle)
- 🎯 Target (Health Goals)
- 📝 Edit3 (Edit Profile button)

---

## Responsive Breakpoints

### Desktop (lg: 1024px+):
- 3 columns for demographic cards
- Full-width labels
- Large text (text-2xl)

### Tablet (sm: 640px - lg: 1023px):
- 2 columns for demographic cards
- Horizontal button layout
- Medium text (text-xl)

### Mobile (< 640px):
- 1 column (stacked cards)
- Vertical button layout
- Smaller text (text-lg)
- Full-width buttons

---

## Animation Sequence

```
Time: 0ms        → Profile Header fades in
Time: 100ms      → Profile Information fades in
Time: 200ms      → Stats Overview fades in
Time: 300ms      → Analysis History header fades in
Time: 400ms      → First report card fades in
Time: 450ms      → Second report card fades in
Time: 500ms      → Third report card fades in
...
```

All animations use:
- `initial={{ opacity: 0, y: 20 }}`
- `animate={{ opacity: 1, y: 0 }}`
- Smooth easing with duration 0.6s

---

## Data Display Examples

### Example 1: Complete Profile
```
Age: 28 years
Gender: Male
Ethnicity: East Asian
Skin Type: Combination
Lifestyle: Active (regular exercise)
Health Goals: Improve skin texture, reduce fine lines
```

### Example 2: Partial Profile
```
Age: 32 years
Gender: Female
Ethnicity: Caucasian/European
Skin Type: Not specified
Lifestyle: Not specified
Health Goals: Not specified
```

### Example 3: Minimal Profile
```
Age: Not specified
Gender: Not specified
Ethnicity: Not specified
Skin Type: Not specified
Lifestyle: Not specified
Health Goals: Not specified

[Complete Your Profile banner shown]
```

---

## Technical Implementation Details

### Data Flow:
```
AuthContext.profile
  └─> UserProfile component
      └─> Displays in glass cards
      └─> Format helpers apply
      └─> "Edit Profile" button
          └─> Navigate to /onboarding
              └─> Pre-fill form with profile data
              └─> Submit updates
                  └─> profileService.updateDemographics()
                      └─> Refresh AuthContext.profile
                          └─> Navigate back to /profile
                              └─> Updated data displays
```

### Helper Functions:
```typescript
formatGender(gender: string) → "Male" | "Female" | ...
formatEthnicity(ethnicity: string) → "Caucasian/European" | ...
formatSkinType(skinType: string) → "Combination" | ...
formatLifestyle(lifestyle: string) → "Active (regular exercise)" | ...
```

---

**Visual Guide Version:** 1.0.0  
**Last Updated:** 2025-10-25  
**Status:** ✅ Complete
