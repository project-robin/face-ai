# FACE│SCIENT Setup Instructions

## Prerequisites
- Node.js installed
- Supabase project created
- Gemini API key

## Configuration Steps

### 1. Get Your Supabase Keys

1. Go to your Supabase project dashboard at: https://supabase.com/dashboard
2. Navigate to **Settings** → **API**
3. Copy the following:
   - **Project URL** (should be: `https://gqfiymyuvmwfhnqvdv.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)

### 2. Update Environment Variables

Edit the `.env` file in the root directory:

```env
VITE_SUPABASE_URL=https://gqfiymyuvmwfhnqvdv.supabase.co
VITE_SUPABASE_ANON_KEY=your_actual_anon_key_here
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

**Important:** Replace `your_actual_anon_key_here` and `your_gemini_api_key_here` with your actual keys.

### 3. Database Setup

The database tables have already been created with the following schema:
- `user_profiles` - Stores user profile information
- `analysis_reports` - Stores facial analysis results

Row Level Security (RLS) is enabled to ensure users can only access their own data.

### 4. Install Dependencies

```bash
npm install
```

### 5. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## Features

### Authentication
- **Sign Up**: Create a new account with email and password
- **Sign In**: Log into your existing account
- **Sign Out**: Securely log out

### User Profile
- View your profile information
- See all your analysis reports
- Track your analysis history
- View detailed reports

### Analysis
- Upload facial photos
- Get comprehensive analysis with 15+ metrics
- Automatically save results when logged in
- Access past reports from your profile

## Troubleshooting

### "Supabase anonymous key is missing"
- Make sure you've added your `VITE_SUPABASE_ANON_KEY` in the `.env` file
- Restart the development server after updating `.env`

### Authentication not working
- Verify your Supabase project URL and anon key are correct
- Check that email authentication is enabled in Supabase dashboard:
  - Go to **Authentication** → **Providers** → **Email** (should be enabled)

### Can't see saved reports
- Make sure you're logged in when performing analysis
- Check browser console for any errors
- Verify RLS policies are correctly applied in Supabase

## Support

For issues or questions, please check:
1. Supabase documentation: https://supabase.com/docs
2. Project issues on GitHub
