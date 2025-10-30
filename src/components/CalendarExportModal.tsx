import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, X, Clock, Check, ExternalLink } from 'lucide-react';
import { AdaptivePlaybook } from '../types/playbook';
import { playbookService } from '../services/playbookService';
import { API_URL } from '../config/api';
import { supabase } from '../services/supabaseClient';

interface CalendarExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportId: string;
  playbook: AdaptivePlaybook;
}

export function CalendarExportModal({ isOpen, onClose, reportId, playbook }: CalendarExportModalProps) {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [includeReminders, setIncludeReminders] = useState(true);
  const [reminderMinutes, setReminderMinutes] = useState(60);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [eventsCreated, setEventsCreated] = useState(0);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if calendar connected
  useEffect(() => {
    if (isOpen) {
      checkConnection();
    }
  }, [isOpen]);

  const checkConnection = async () => {
    setIsCheckingConnection(true);
    try {
      const connected = await playbookService.checkCalendarConnection();
      setCalendarConnected(connected);
    } catch (err) {
      console.error('Failed to check calendar connection:', err);
      setCalendarConnected(false);
    } finally {
      setIsCheckingConnection(false);
    }
  };

  const handleConnectCalendar = async () => {
    // Get user's session token to pass through OAuth
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.access_token) {
      setError('Please sign in again to connect calendar');
      return;
    }
    
    // Pass report ID, return context, and user token through OAuth flow
    const params = new URLSearchParams({
      report_id: reportId,
      return_to: 'playbook_modal',
      user_token: session.access_token
    }).toString();
    window.location.href = `${API_URL}/api/auth/google-calendar/authorize?${params}`;
  };

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);
    
    try {
      const result = await playbookService.exportToCalendar(reportId, startDate, {
        includeReminders,
        reminderMinutes,
        sendInvites: false
      });

      if (result.success) {
        setExportSuccess(true);
        setEventsCreated(result.eventsCreated);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to export to calendar';
      
      if (errorMessage === 'CALENDAR_NOT_CONNECTED') {
        setCalendarConnected(false);
        setError('Calendar disconnected. Please reconnect and try again.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenCalendar = () => {
    window.open('https://calendar.google.com/calendar/r', '_blank');
    onClose();
  };

  const estimatedEvents = () => {
    // Weekly check-in system: 1 recurring event (12 Sundays)
    return 1;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="glass-card max-w-2xl w-full p-8 relative max-h-[90vh] overflow-y-auto"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-neutral-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {exportSuccess ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-normal text-black mb-3">Weekly Check-In Created!</h2>
              <p className="text-neutral-600 mb-6">
                Your weekly progress reminder has been added to Google Calendar. You'll receive a check-in every Sunday at 11:00 AM for the next 3 months (12 weeks).
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={handleOpenCalendar}
                  className="px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2"
                >
                  <ExternalLink className="w-5 h-5" />
                  Open Google Calendar
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-3 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-sage-100 rounded-full flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-sage-700" />
                </div>
                <div>
                  <h2 className="text-2xl font-normal text-black">Weekly Progress Check-In</h2>
                  <p className="text-sm text-neutral-600">Stay consistent with weekly Sunday reminders</p>
                </div>
              </div>

              {isCheckingConnection ? (
                <div className="py-8 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-4"></div>
                  <p className="text-neutral-600">Checking calendar connection...</p>
                </div>
              ) : !calendarConnected ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                  <h3 className="font-semibold text-blue-900 mb-2">Connect Google Calendar</h3>
                  <p className="text-sm text-blue-700 mb-4">
                    You need to connect your Google Calendar before exporting your playbook.
                  </p>
                  <button
                    onClick={handleConnectCalendar}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <Calendar className="w-5 h-5" />
                    Connect Google Calendar
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-6 mb-6">
                    {/* Start Date */}
                    <div>
                      <label className="block text-sm font-medium text-black mb-2">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-sage-500 focus:border-transparent"
                      />
                      <p className="text-xs text-neutral-500 mt-1">
                        When do you want to start following this playbook?
                      </p>
                    </div>

                    {/* Reminder Settings */}
                    <div>
                      <label className="flex items-center gap-2 mb-3">
                        <input
                          type="checkbox"
                          checked={includeReminders}
                          onChange={(e) => setIncludeReminders(e.target.checked)}
                          className="w-4 h-4 text-sage-600 rounded focus:ring-sage-500"
                        />
                        <span className="text-sm font-medium text-black">Include reminders</span>
                      </label>
                      
                      {includeReminders && (
                        <div className="ml-6">
                          <label className="block text-sm text-neutral-600 mb-2">
                            Remind me before each event
                          </label>
                          <select
                            value={reminderMinutes}
                            onChange={(e) => setReminderMinutes(parseInt(e.target.value))}
                            className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-sage-500 focus:border-transparent"
                          >
                            <option value={15}>15 minutes before</option>
                            <option value={30}>30 minutes before</option>
                            <option value={60}>1 hour before</option>
                            <option value={120}>2 hours before</option>
                            <option value={1440}>1 day before</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Preview */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
                      <h3 className="text-sm font-semibold text-black mb-4 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-600" />
                        What You'll Get
                      </h3>
                      <div className="space-y-3 text-sm text-neutral-700">
                        <div className="flex items-start gap-3">
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">
                            ✓
                          </div>
                          <div>
                            <p className="font-medium text-black">Weekly Sunday Reminder</p>
                            <p className="text-xs text-neutral-600">Every Sunday at 11:00 AM for 12 weeks (3 months)</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">
                            ✓
                          </div>
                          <div>
                            <p className="font-medium text-black">Top 3 Weekly Priorities</p>
                            <p className="text-xs text-neutral-600">Clean checklist of your highest-impact tasks</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">
                            ✓
                          </div>
                          <div>
                            <p className="font-medium text-black">Progress Tracking Link</p>
                            <p className="text-xs text-neutral-600">Quick check-in to log weekly completion & photos</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">
                            ✓
                          </div>
                          <div>
                            <p className="font-medium text-black">No Calendar Clutter</p>
                            <p className="text-xs text-neutral-600">One recurring event instead of 50+ separate tasks</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={handleExport}
                      disabled={isExporting}
                      className="flex-1 px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isExporting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Exporting...
                        </>
                      ) : (
                        <>
                          <Calendar className="w-5 h-5" />
                          Export to Calendar
                        </>
                      )}
                    </button>
                    <button
                      onClick={onClose}
                      disabled={isExporting}
                      className="px-6 py-3 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
