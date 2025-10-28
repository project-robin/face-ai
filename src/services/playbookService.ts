import { supabase } from './supabaseClient';
import { API_URL } from '../config/api';

export interface PlaybookProgress {
  id: string;
  user_id: string;
  report_id: string;
  step_id: string;
  phase_id: string;
  completed: boolean;
  completed_at: string | null;
  last_completed_date: string | null;
  current_streak_days: number;
  best_streak_days: number;
  notes: string | null;
  attached_photo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface StreakStats {
  totalCompleted: number;
  bestStreak: number;
  lastActivity: string | null;
}

export interface CompletionResult {
  success: boolean;
  progress: {
    completed: boolean;
    completedAt: string;
    currentStreak: number;
    bestStreak: number;
    photoUrl?: string;
  };
}

async function getAuthToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error || !session) {
    throw new Error('Authentication required. Please sign in.');
  }
  
  return session.access_token;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = error => reject(error);
  });
}

export const playbookService = {
  /**
   * Log step completion
   */
  async logStepCompletion(
    reportId: string,
    stepId: string,
    phaseId: string,
    notes?: string,
    photoFile?: File
  ): Promise<CompletionResult> {
    try {
      const token = await getAuthToken();
      let photoBase64: string | undefined;
      
      if (photoFile) {
        photoBase64 = await fileToBase64(photoFile);
      }
      
      console.log('[PLAYBOOK-SERVICE] Calling log-completion API:', { reportId, stepId, phaseId });
      
      const response = await fetch(`${API_URL}/api/playbook/log-completion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reportId, stepId, phaseId, notes, photoBase64 })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[PLAYBOOK-SERVICE] API error response:', errorData);
        
        // Return user-friendly error messages
        if (errorData.code === 'DB_FUNCTION_MISSING' || errorData.code === 'DB_TABLE_MISSING') {
          throw new Error('Database setup incomplete. Please contact support or check the setup guide.');
        }
        
        if (errorData.code === 'AUTH_REQUIRED' || errorData.code === 'INVALID_TOKEN') {
          throw new Error('Your session has expired. Please refresh the page and sign in again.');
        }
        
        if (errorData.code === 'RLS_POLICY_VIOLATION') {
          throw new Error('Permission denied. Please try refreshing the page.');
        }
        
        throw new Error(errorData.error || 'Failed to log completion');
      }
      
      const result = await response.json();
      console.log('[PLAYBOOK-SERVICE] Completion logged successfully');
      return result;
      
    } catch (error) {
      console.error('[PLAYBOOK-SERVICE] Log completion error:', error);
      throw error;
    }
  },
  
  /**
   * Get progress for a report
   */
  async getProgress(reportId: string): Promise<{ progress: PlaybookProgress[]; stats: StreakStats }> {
    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_URL}/api/playbook/get-progress?reportId=${reportId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch progress');
      }
      
      return await response.json();
      
    } catch (error) {
      console.error('[PLAYBOOK-SERVICE] Get progress error:', error);
      return {
        progress: [],
        stats: { totalCompleted: 0, bestStreak: 0, lastActivity: null }
      };
    }
  },
  
  /**
   * Export playbook to Google Calendar
   */
  async exportToCalendar(
    reportId: string,
    startDate: string,
    preferences: {
      includeReminders?: boolean;
      reminderMinutes?: number;
      sendInvites?: boolean;
    }
  ): Promise<{ success: boolean; eventsCreated: number; calendarLink: string }> {
    try {
      const token = await getAuthToken();
      
      const response = await fetch(`${API_URL}/api/playbook/export-to-calendar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reportId, startDate, preferences })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (errorData.code === 'CALENDAR_NOT_CONNECTED') {
          throw new Error('CALENDAR_NOT_CONNECTED');
        }
        
        throw new Error(errorData.error || 'Failed to export to calendar');
      }
      
      return await response.json();
      
    } catch (error) {
      console.error('[PLAYBOOK-SERVICE] Export error:', error);
      throw error;
    }
  },
  
  /**
   * Check if calendar is connected
   */
  async checkCalendarConnection(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      
      const { data, error } = await supabase
        .rpc('is_calendar_connected', { p_user_id: user.id });
      
      if (error) {
        console.error('[PLAYBOOK-SERVICE] Calendar check error:', error);
        return false;
      }
      
      return data === true;
      
    } catch (error) {
      console.error('[PLAYBOOK-SERVICE] Calendar check exception:', error);
      return false;
    }
  },
  
  /**
   * Disconnect calendar
   */
  async disconnectCalendar(): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      await supabase
        .from('user_calendar_tokens')
        .delete()
        .eq('user_id', user.id);
      
    } catch (error) {
      console.error('[PLAYBOOK-SERVICE] Disconnect error:', error);
      throw error;
    }
  }
};
