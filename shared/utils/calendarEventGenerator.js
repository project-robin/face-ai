/**
 * Generate Google Calendar events from Adaptive Playbook
 */

// Format date to RFC3339 string with timezone offset (required by Google Calendar API)
function formatDateTimeForGoogle(date, timeZone = 'America/New_York') {
  // Convert to the target timezone and get ISO string
  const formatter = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: timeZone,
    hour12: false,
    timeZoneName: 'longOffset'
  });
  
  const parts = formatter.formatToParts(date);
  const dateObj = {};
  parts.forEach(({ type, value }) => {
    dateObj[type] = value;
  });
  
  // Build RFC3339 format: 2025-10-29T09:00:00-04:00
  const offset = dateObj.timeZoneName.replace('GMT', '');
  // Convert offset from "±HH:MM" or "±HHMM" to "±HH:MM" format
  const formattedOffset = offset.includes(':') ? offset : 
    (offset.slice(0, 3) + ':' + offset.slice(3));
  
  return `${dateObj.year}-${dateObj.month}-${dateObj.day}T${dateObj.hour}:${dateObj.minute}:${dateObj.second}${formattedOffset}`;
}

export function generateCalendarEvents(playbook, startDateStr, preferences = {}) {
  const events = [];
  const startDate = new Date(startDateStr);
  const timeZone = 'America/New_York';
  
  const {
    includeReminders = true,
    reminderMinutes = 60,
    sendInvites = false
  } = preferences;

  // Iterate through each phase
  playbook.phases.forEach(phase => {
    let phaseStartDate = new Date(startDate);
    
    // Calculate phase start date based on timeframe
    if (phase.id === 'momentum') {
      phaseStartDate.setDate(phaseStartDate.getDate() + 14); // Week 3
    } else if (phase.id === 'transformation') {
      phaseStartDate.setDate(phaseStartDate.getDate() + 60); // Month 3
    }
    
    // Create events for each step
    phase.steps.forEach((step, index) => {
      const eventDate = new Date(phaseStartDate);
      
      // Schedule based on cadence
      if (step.cadence === 'daily') {
        events.push(createRecurringEvent(
          step,
          eventDate,
          'DAILY',
          getDaysInPhase(phase.id),
          { includeReminders, reminderMinutes }
        ));
      } else if (step.cadence === 'weekly') {
        // Schedule for Monday at 9 AM
        const daysUntilMonday = (1 - eventDate.getDay() + 7) % 7;
        eventDate.setDate(eventDate.getDate() + daysUntilMonday);
        
        events.push(createRecurringEvent(
          step,
          eventDate,
          'WEEKLY',
          getWeeksInPhase(phase.id),
          { includeReminders, reminderMinutes }
        ));
      } else if (step.cadence === 'monthly') {
        // First day of each month at 9 AM
        eventDate.setDate(1);
        
        events.push(createRecurringEvent(
          step,
          eventDate,
          'MONTHLY',
          getMonthsInPhase(phase.id),
          { includeReminders, reminderMinutes }
        ));
      }
    });
  });
  
  // Add check-in reminders
  playbook.recommendedCheckIns.forEach(checkIn => {
    if (checkIn.cadence === 'weekly') {
      // Sunday evenings at 6 PM
      const checkInDate = new Date(startDate);
      const daysUntilSunday = (7 - checkInDate.getDay()) % 7;
      checkInDate.setDate(checkInDate.getDate() + daysUntilSunday);
      checkInDate.setHours(18, 0, 0, 0);
      
      const checkInEnd = new Date(checkInDate);
      checkInEnd.setMinutes(checkInEnd.getMinutes() + 30);
      
      events.push({
        summary: `📸 ${checkIn.label}`,
        description: 'Take a selfie and track your progress in Face AI app.',
        start: { dateTime: formatDateTimeForGoogle(checkInDate, timeZone), timeZone: timeZone },
        end: { dateTime: formatDateTimeForGoogle(checkInEnd, timeZone), timeZone: timeZone },
        recurrence: [`RRULE:FREQ=WEEKLY;COUNT=12`],
        colorId: '7', // Peacock blue for check-ins
        reminders: includeReminders ? {
          useDefault: false,
          overrides: [{ method: 'popup', minutes: reminderMinutes }]
        } : undefined
      });
    } else if (checkIn.cadence === 'biweekly') {
      const checkInDate = new Date(startDate);
      checkInDate.setDate(checkInDate.getDate() + 7);
      checkInDate.setHours(19, 0, 0, 0);
      
      const checkInEnd = new Date(checkInDate);
      checkInEnd.setMinutes(checkInEnd.getMinutes() + 30);
      
      events.push({
        summary: `📊 ${checkIn.label}`,
        description: 'Review your habits and progress over the last 2 weeks.',
        start: { dateTime: formatDateTimeForGoogle(checkInDate, timeZone), timeZone: timeZone },
        end: { dateTime: formatDateTimeForGoogle(checkInEnd, timeZone), timeZone: timeZone },
        recurrence: [`RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=6`],
        colorId: '9', // Blue for reviews
        reminders: includeReminders ? {
          useDefault: false,
          overrides: [{ method: 'popup', minutes: reminderMinutes }]
        } : undefined
      });
    } else if (checkIn.cadence === 'monthly') {
      const checkInDate = new Date(startDate);
      checkInDate.setDate(1);
      checkInDate.setMonth(checkInDate.getMonth() + 1);
      checkInDate.setHours(9, 0, 0, 0);
      
      const checkInEnd = new Date(checkInDate);
      checkInEnd.setMinutes(checkInEnd.getMinutes() + 60);
      
      events.push({
        summary: `🎯 ${checkIn.label}`,
        description: 'Retake facial analysis and compare your progress.',
        start: { dateTime: formatDateTimeForGoogle(checkInDate, timeZone), timeZone: timeZone },
        end: { dateTime: formatDateTimeForGoogle(checkInEnd, timeZone), timeZone: timeZone },
        recurrence: [`RRULE:FREQ=MONTHLY;COUNT=6`],
        colorId: '11', // Red for important milestones
        reminders: includeReminders ? {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 1440 }, // 1 day before
            { method: 'popup', minutes: reminderMinutes }
          ]
        } : undefined
      });
    }
  });
  
  return events;
}

function createRecurringEvent(step, startDate, frequency, count, preferences) {
  const timeZone = 'America/New_York';
  const eventStart = new Date(startDate);
  eventStart.setHours(9, 0, 0, 0); // 9 AM
  
  const eventEnd = new Date(eventStart);
  eventEnd.setMinutes(eventEnd.getMinutes() + 30); // 30-min blocks
  
  return {
    summary: `🎯 ${step.title}`,
    description: `${step.description}\n\n` +
                 `Effort: ${step.effort} | Impact: +${step.impact.toFixed(1)} pts\n` +
                 `Tags: ${step.tags.join(', ')}\n\n` +
                 `Track completion in Face AI app for streak rewards!`,
    start: { dateTime: formatDateTimeForGoogle(eventStart, timeZone), timeZone: timeZone },
    end: { dateTime: formatDateTimeForGoogle(eventEnd, timeZone), timeZone: timeZone },
    recurrence: [`RRULE:FREQ=${frequency};COUNT=${count}`],
    colorId: getColorIdByEffort(step.effort),
    reminders: preferences.includeReminders ? {
      useDefault: false,
      overrides: [{ method: 'popup', minutes: preferences.reminderMinutes }]
    } : undefined
  };
}

function getColorIdByEffort(effort) {
  // Google Calendar color IDs
  return {
    low: '10',    // Green - easy wins
    medium: '5',  // Yellow - moderate effort
    high: '11'    // Red - high effort/impact
  }[effort] || '1'; // Default lavender
}

function getDaysInPhase(phaseId) {
  return {
    foundation: 14,
    momentum: 45,
    transformation: 120
  }[phaseId] || 14;
}

function getWeeksInPhase(phaseId) {
  return {
    foundation: 2,
    momentum: 6,
    transformation: 16
  }[phaseId] || 2;
}

function getMonthsInPhase(phaseId) {
  return {
    foundation: 1,
    momentum: 2,
    transformation: 4
  }[phaseId] || 1;
}

// ============================================================================
// WEEKLY CHECK-IN SYSTEM
// ============================================================================

/**
 * Get the next Sunday from a given date
 */
function getNextSunday(fromDate) {
  const date = new Date(fromDate);
  const dayOfWeek = date.getDay();
  const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek; // If Sunday, go to next Sunday
  date.setDate(date.getDate() + daysUntilSunday);
  return date;
}

/**
 * Extract top 3 high-impact priorities from playbook
 */
function extractTopPriorities(playbook) {
  const allSteps = [];
  
  // Collect all steps from all phases
  playbook.phases.forEach(phase => {
    phase.steps.forEach(step => {
      allSteps.push({
        ...step,
        phaseId: phase.id,
        phaseName: phase.name
      });
    });
  });
  
  // Sort by impact (desc) and effort priority (high first)
  const effortPriority = { high: 3, medium: 2, low: 1 };
  allSteps.sort((a, b) => {
    // First by impact
    if (b.impact !== a.impact) return b.impact - a.impact;
    // Then by effort priority (high impact tasks first)
    return effortPriority[b.effort] - effortPriority[a.effort];
  });
  
  // Return top 3
  return allSteps.slice(0, 3);
}

/**
 * Format task for calendar description
 */
function formatTaskForCalendar(step, index) {
  const effortLabel = {
    high: 'High Impact',
    medium: 'Medium Impact',
    low: 'Quick Win'
  }[step.effort] || 'Task';
  
  let formatted = `□ ${index + 1}. [${effortLabel}] ${step.title}\n`;
  
  // Add sub-tasks or description
  if (step.description) {
    const lines = step.description.split('\n').slice(0, 2); // Max 2 lines
    lines.forEach(line => {
      if (line.trim()) {
        formatted += `   • ${line.trim()}\n`;
      }
    });
  }
  
  return formatted;
}

/**
 * Generate a single weekly check-in calendar event (12 occurrences = 3 months)
 * This replaces the cluttered 50+ individual task events with one smart reminder.
 */
export function generateWeeklyCheckIn(playbook, startDateStr, reportId, baseUrl = 'https://face-ai-dev.vercel.app') {
  const startDate = new Date(startDateStr);
  const timeZone = 'America/New_York';
  
  // Find next Sunday at 11:00 AM
  const nextSunday = getNextSunday(startDate);
  nextSunday.setHours(11, 0, 0, 0);
  
  // End time: 30 minutes later
  const endTime = new Date(nextSunday);
  endTime.setMinutes(endTime.getMinutes() + 30);
  
  // Extract starting score and potential
  const startingScore = playbook.currentScore || 7.0;
  const potential = playbook.potentialScore || 8.5;
  const improvement = potential - startingScore;
  
  // Get top 3 priorities
  const topPriorities = extractTopPriorities(playbook);
  
  // Build check-in URL with tracking
  const checkInUrl = `${baseUrl}/check-in/${reportId}`;
  const fullPlaybookUrl = `${baseUrl}/report/${reportId}`;
  
  // Build description
  const description = [
    'YOUR TRANSFORMATION JOURNEY',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    `Starting Score: ${startingScore.toFixed(1)}/10`,
    `Your Potential: ${potential.toFixed(1)}/10 (+${improvement.toFixed(1)} points)`,
    '',
    'QUICK CHECK-IN (2 minutes):',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '✓ Click below to log this week\'s progress',
    '✓ Upload optional progress photo',
    '✓ See your improvement timeline',
    '',
    '👉 CHECK IN NOW:',
    checkInUrl,
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'THIS WEEK\'S TOP 3 PRIORITIES:',
    '',
    ...topPriorities.map((step, i) => formatTaskForCalendar(step, i)),
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'TRACK YOUR PROGRESS:',
    '✓ Take new selfie in Face AI app',
    '✓ Compare with previous results',
    '✓ Log what worked this week',
    '',
    `View Full Playbook: ${fullPlaybookUrl}`
  ].join('\n');
  
  // Create event
  return {
    summary: '🎯 Face AI: Weekly Progress Check-In',
    description: description,
    start: {
      dateTime: formatDateTimeForGoogle(nextSunday, timeZone),
      timeZone: timeZone
    },
    end: {
      dateTime: formatDateTimeForGoogle(endTime, timeZone),
      timeZone: timeZone
    },
    recurrence: [
      'RRULE:FREQ=WEEKLY;BYDAY=SU;COUNT=12' // 12 Sundays = 3 months
    ],
    colorId: '9', // Blue for productivity/focus
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 0 } // Reminder at event time
      ]
    }
  };
}
