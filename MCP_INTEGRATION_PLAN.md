# 🚀 GOOGLE CALENDAR MCP INTEGRATION PLAN

**Date:** October 29, 2025  
**Goal:** Replace manual Google Calendar OAuth + API calls with MCP-based integration using Vercel AI SDK

---

## 📊 CURRENT STATE ANALYSIS

### ✅ What We Have
```json
{
  "dependencies": {
    "ai": "^5.0.78",                    // Vercel AI SDK v5
    "@ai-sdk/google": "^2.0.23",        // Google AI provider
    "googleapis": "^164.1.0",            // Direct Google APIs
    "google-auth-library": "^10.4.2"    // Manual OAuth
  }
}
```

### Current Implementation Issues

#### 1. **Manual OAuth Flow**
- `api/auth/google-calendar/authorize.js` - Manual OAuth redirect
- `api/auth/google-calendar/callback.js` - Manual token exchange
- **Problems:** 
  - Supabase upsert syntax errors
  - State management complexity
  - Token refresh manual handling

#### 2. **Direct API Calls**
- `api/playbook/export-to-calendar.js` - Direct googleapis calls
- `shared/utils/calendarEventGenerator.js` - Manual event formatting
- **Problems:**
  - DateTime format bugs (Z vs local time)
  - No AI-driven intelligence
  - Manual retry logic needed

#### 3. **No Agent/AI Integration**
- Calendar export is procedural, not intelligent
- No natural language processing for event creation
- No smart scheduling or conflict detection

---

## 🎯 TARGET STATE WITH MCP

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     User Interface                          │
│  (React Components - CalendarExportModal.tsx)               │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              Vercel AI SDK v6 (Agent)                       │
│  • streamText / generateText                                │
│  • Tool Calling                                             │
│  • MCP Client Management                                    │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              MCP Client (@ai-sdk/mcp)                       │
│  • HTTP/SSE Transport                                       │
│  • OAuth Provider Integration                               │
│  • Automatic Token Management                               │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│          Google Calendar MCP Server                         │
│  (@cocal/google-calendar-mcp)                              │
│  • list-calendars                                           │
│  • list-events                                              │
│  • create-event                                             │
│  • update-event                                             │
│  • delete-event                                             │
│  • get-freebusy                                             │
└─────────────────────────────────────────────────────────────┘
                       │
                       ▼
                 Google Calendar API
```

### Key Benefits

1. **Simplified OAuth**
   - MCP handles OAuth flow automatically
   - Built-in token refresh
   - Secure credential storage

2. **AI-Powered Scheduling**
   - Natural language event creation
   - Smart conflict detection
   - Intelligent time slot suggestions

3. **Better Error Handling**
   - Automatic retries
   - Built-in error recovery
   - MCP-level logging

4. **Type Safety**
   - TypeScript types from MCP schemas
   - Compile-time validation
   - Better IDE support

---

## 📦 INSTALLATION STEPS

### Step 1: Upgrade Dependencies

```bash
# Remove old direct API packages (optional - keep for gradual migration)
# npm uninstall google-auth-library googleapis

# Upgrade to AI SDK v6 (beta)
npm install ai@beta

# Install MCP package
npm install @ai-sdk/mcp

# Install Google Calendar MCP server package
npm install @cocal/google-calendar-mcp

# Install MCP SDK for OAuth (if using HTTP transport)
npm install @modelcontextprotocol/sdk
```

### Step 2: Set Up Google Calendar MCP Server

#### Option A: Run as Separate Service (Recommended for Production)

1. **Create MCP server directory:**
```bash
mkdir -p mcp-servers/google-calendar
cd mcp-servers/google-calendar
```

2. **Initialize and configure:**
```bash
npm init -y
npm install @cocal/google-calendar-mcp
```

3. **Create server startup script:**
```javascript
// mcp-servers/google-calendar/server.js
import { createServer } from '@cocal/google-calendar-mcp';

const server = createServer({
  port: 3001,
  credentials: process.env.GOOGLE_OAUTH_CREDENTIALS,
  transport: 'http'
});

server.listen(() => {
  console.log('Google Calendar MCP Server running on http://localhost:3001');
});
```

4. **Add to package.json scripts:**
```json
{
  "scripts": {
    "mcp:calendar": "node mcp-servers/google-calendar/server.js"
  }
}
```

#### Option B: Use Hosted MCP Server (Easier Development)

If the Google Calendar MCP provides a hosted version, use that URL directly.

### Step 3: Configure Environment Variables

```bash
# .env
# Existing variables...

# MCP Configuration
MCP_CALENDAR_SERVER_URL=http://localhost:3001
# or for hosted: https://your-hosted-mcp.com

# Google OAuth (same as before, but used by MCP server)
GOOGLE_OAUTH_CREDENTIALS={"installed":{"client_id":"...","client_secret":"...","redirect_uris":["..."]}}
```

---

## 🔨 IMPLEMENTATION PLAN

### Phase 1: Backend API Route with MCP Client

#### File: `api/playbook/export-calendar-mcp.js`

```javascript
import { experimental_createMCPClient } from 'ai';
import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let mcpClient = null;

  try {
    const user = await authenticateUser(req);
    const { reportId, startDate, preferences } = req.body;

    if (!reportId || !startDate) {
      return res.status(400).json({ 
        error: 'Missing required fields: reportId, startDate' 
      });
    }

    // Get playbook from database
    const { data: report, error: reportError } = await supabase
      .from('analysis_reports')
      .select('playbook_data')
      .eq('id', reportId)
      .eq('user_id', user.id)
      .single();

    if (reportError || !report?.playbook_data) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Get user's calendar tokens for OAuth
    const { data: tokens, error: tokensError } = await supabase
      .from('user_calendar_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (tokensError || !tokens) {
      return res.status(400).json({ 
        error: 'Calendar not connected. Please authorize Google Calendar first.',
        code: 'CALENDAR_NOT_CONNECTED'
      });
    }

    // Initialize MCP Client with OAuth
    mcpClient = experimental_createMCPClient({
      transport: {
        type: 'http',
        url: process.env.MCP_CALENDAR_SERVER_URL || 'http://localhost:3001',
        authProvider: {
          getToken: async () => tokens.access_token,
          refreshToken: async () => {
            // Token refresh handled by MCP, but we update DB
            const newTokens = await mcpClient.refreshAuth();
            
            await supabase
              .from('user_calendar_tokens')
              .update({
                access_token: newTokens.access_token,
                expires_at: new Date(Date.now() + 3600000).toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('user_id', user.id);
            
            return newTokens.access_token;
          }
        }
      }
    });

    // Convert playbook to calendar events using MCP tools
    const playbook = report.playbook_data;
    const events = generateEventDescriptions(playbook, startDate, preferences);

    console.log('[MCP-CALENDAR] Creating events:', {
      userId: user.id,
      eventCount: events.length
    });

    // Use AI SDK to call MCP tools
    const { tools } = await mcpClient.tools({
      schemas: {
        'create-event': {
          parameters: {
            calendarId: { type: 'string' },
            summary: { type: 'string' },
            description: { type: 'string' },
            start: { type: 'object' },
            end: { type: 'object' },
            recurrence: { type: 'array' },
            reminders: { type: 'object' }
          }
        }
      }
    });

    const createdEvents = [];
    const errors = [];

    // Create events through MCP
    for (const event of events) {
      try {
        const result = await tools['create-event'].execute({
          calendarId: 'primary',
          ...event
        });
        createdEvents.push(result);
      } catch (error) {
        console.error('[MCP-CALENDAR] Event creation failed:', error.message);
        errors.push({
          event: event.summary,
          error: error.message
        });
      }
    }

    console.log('[MCP-CALENDAR] Export successful:', {
      userId: user.id,
      created: createdEvents.length,
      failed: errors.length
    });

    res.json({
      success: true,
      eventsCreated: createdEvents.length,
      eventsFailed: errors.length,
      calendarLink: 'https://calendar.google.com/calendar/r',
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('[MCP-CALENDAR] Error:', error);
    
    if (error.message === 'AUTH_REQUIRED') {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    res.status(500).json({ 
      error: 'Failed to export to calendar',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    // Close MCP client connection
    if (mcpClient) {
      await mcpClient.close();
    }
  }
}

// Helper to convert playbook to event descriptions
function generateEventDescriptions(playbook, startDate, preferences) {
  const events = [];
  const start = new Date(startDate);
  
  playbook.phases.forEach((phase, phaseIndex) => {
    phase.steps.forEach((step, stepIndex) => {
      const eventDate = new Date(start);
      eventDate.setDate(eventDate.getDate() + (phaseIndex * 30) + stepIndex);
      
      const eventStart = new Date(eventDate);
      eventStart.setHours(9, 0, 0, 0);
      
      const eventEnd = new Date(eventStart);
      eventEnd.setMinutes(eventEnd.getMinutes() + 30);
      
      events.push({
        summary: `🎯 ${step.title}`,
        description: step.description,
        start: {
          dateTime: eventStart.toISOString().slice(0, 19),
          timeZone: 'America/New_York'
        },
        end: {
          dateTime: eventEnd.toISOString().slice(0, 19),
          timeZone: 'America/New_York'
        },
        recurrence: step.cadence === 'daily' 
          ? ['RRULE:FREQ=DAILY;COUNT=30']
          : ['RRULE:FREQ=WEEKLY;COUNT=12'],
        reminders: preferences.includeReminders ? {
          useDefault: false,
          overrides: [{ method: 'popup', minutes: preferences.reminderMinutes || 60 }]
        } : undefined
      });
    });
  });
  
  return events;
}
```

### Phase 2: AI-Powered Calendar Export with Agent

#### File: `api/playbook/export-calendar-agent.js`

```javascript
import { streamText } from 'ai';
import { google } from '@ai-sdk/google';
import { experimental_createMCPClient } from 'ai';
import { authenticateUser, supabase } from '../../shared/auth/supabaseAuth.js';

export default async function handler(req, res) {
  // CORS headers...
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let mcpClient = null;

  try {
    const user = await authenticateUser(req);
    const { reportId, startDate, userInstructions } = req.body;

    // Get playbook and tokens (same as before)...
    const { data: report } = await supabase
      .from('analysis_reports')
      .select('playbook_data')
      .eq('id', reportId)
      .eq('user_id', user.id)
      .single();

    const { data: tokens } = await supabase
      .from('user_calendar_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Initialize MCP Client
    mcpClient = experimental_createMCPClient({
      transport: {
        type: 'http',
        url: process.env.MCP_CALENDAR_SERVER_URL,
        authProvider: {
          getToken: async () => tokens.access_token
        }
      }
    });

    // Get MCP tools
    const { tools } = await mcpClient.tools();

    // Use AI to intelligently create calendar events
    const result = await streamText({
      model: google('gemini-2.0-flash-exp'),
      tools: tools,
      maxSteps: 10,
      system: `You are a helpful assistant that creates calendar events from playbook data.
        
Current date: ${new Date().toISOString()}
User's timezone: America/New_York

The user has a wellness playbook with multiple phases and steps. Create calendar events that:
1. Respect the user's start date: ${startDate}
2. Schedule events at appropriate times (9 AM for tasks, 6 PM for check-ins)
3. Use recurring rules to avoid clutter
4. Add helpful descriptions and reminders
5. Detect potential conflicts and suggest alternatives

Playbook data:
${JSON.stringify(report.playbook_data, null, 2)}`,
      prompt: userInstructions || 
        `Create all calendar events for this playbook starting on ${startDate}. Use the MCP tools to create events in the user's Google Calendar.`
    });

    // Stream response back to client
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });

    for await (const chunk of result.textStream) {
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    }

    // Send final result
    const finalResult = await result.response;
    res.write(`data: ${JSON.stringify({ 
      done: true, 
      toolCalls: finalResult.toolCalls,
      eventsCreated: finalResult.toolCalls?.filter(t => t.toolName === 'create-event').length || 0
    })}\n\n`);
    
    res.end();

  } catch (error) {
    console.error('[AI-CALENDAR] Error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    if (mcpClient) {
      await mcpClient.close();
    }
  }
}
```

### Phase 3: Update Frontend Service

#### File: `src/services/playbookService.ts`

```typescript
// Add new MCP-based methods

async exportToCalendarMCP(
  reportId: string,
  startDate: string,
  preferences: {
    includeReminders?: boolean;
    reminderMinutes?: number;
    sendInvites?: boolean;
  } = {}
) {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${API_URL}/api/playbook/export-calendar-mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        reportId,
        startDate,
        preferences
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      
      if (errorData.code === 'CALENDAR_NOT_CONNECTED') {
        throw new Error('CALENDAR_NOT_CONNECTED');
      }
      
      throw new Error(errorData.error || 'Failed to export to calendar');
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to export to calendar');
  }
}

// AI-powered export with natural language
async exportToCalendarWithAI(
  reportId: string,
  startDate: string,
  userInstructions: string
) {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${API_URL}/api/playbook/export-calendar-agent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        reportId,
        startDate,
        userInstructions
      })
    });

    if (!response.ok) {
      throw new Error('Failed to start AI calendar export');
    }

    // Return stream for real-time updates
    return response.body;
  } catch (error) {
    throw new Error('Failed to export with AI');
  }
}
```

---

## 🔄 MIGRATION STRATEGY

### Approach: Gradual Migration

```
Phase 1: Run both systems in parallel
  - Keep existing API routes
  - Add new MCP-based routes
  - Feature flag to switch between them

Phase 2: Test MCP thoroughly
  - A/B test with 10% of users
  - Monitor errors and performance
  - Gather feedback

Phase 3: Full migration
  - Switch all users to MCP
  - Deprecate old routes
  - Remove old code after 2 weeks
```

### Feature Flag Implementation

```typescript
// src/config/features.ts
export const FEATURES = {
  USE_MCP_CALENDAR: process.env.VITE_USE_MCP_CALENDAR === 'true' || false
};

// In CalendarExportModal.tsx
const handleExport = async () => {
  if (FEATURES.USE_MCP_CALENDAR) {
    await playbookService.exportToCalendarMCP(reportId, startDate, preferences);
  } else {
    await playbookService.exportToCalendar(reportId, startDate, preferences);
  }
};
```

---

## ✅ TESTING CHECKLIST

### Unit Tests
- [ ] MCP client initialization
- [ ] Tool schema validation
- [ ] Event description generation
- [ ] OAuth token management

### Integration Tests
- [ ] Complete OAuth flow with MCP
- [ ] Event creation through MCP tools
- [ ] Token refresh handling
- [ ] Error recovery

### E2E Tests
- [ ] User connects calendar via MCP
- [ ] User exports playbook successfully
- [ ] Events appear in Google Calendar
- [ ] Recurring events work correctly
- [ ] Reminders trigger properly

---

## 🚨 ROLLBACK PLAN

If MCP integration fails:

1. **Immediate:**
   - Set feature flag `USE_MCP_CALENDAR=false`
   - All users revert to old flow

2. **Short-term:**
   - Investigate MCP errors
   - Fix and redeploy
   - Re-enable feature flag

3. **Long-term:**
   - If unfixable, keep old implementation
   - Document MCP limitations
   - Consider alternative approaches

---

## 📊 SUCCESS METRICS

### Technical Metrics
- Calendar export success rate > 95%
- Average export time < 5 seconds
- OAuth connection success rate > 98%
- Zero datetime format errors

### User Experience Metrics
- User satisfaction score > 4.5/5
- Support tickets related to calendar < 5/month
- Feature adoption rate > 60% of active users

---

## 📚 ADDITIONAL RESOURCES

### Documentation
- [Vercel AI SDK MCP Docs](https://v6.ai-sdk.dev/docs/ai-sdk-core/mcp-tools)
- [Google Calendar MCP Repo](https://github.com/nspady/google-calendar-mcp)
- [MCP Specification](https://modelcontextprotocol.io/)

### Example Projects
- [Vercel AI SDK MCP Examples](https://github.com/vercel/ai/tree/main/examples/mcp)
- [Google Calendar MCP Examples](https://github.com/nspady/google-calendar-mcp/tree/main/examples)

---

## 🎯 NEXT STEPS

1. **Review this plan with team**
2. **Set up development environment**
3. **Install dependencies**
4. **Implement Phase 1 (Basic MCP integration)**
5. **Test thoroughly**
6. **Deploy with feature flag**
7. **Monitor and iterate**

---

**Status:** READY FOR IMPLEMENTATION  
**Estimated Timeline:** 2-3 days  
**Risk Level:** Medium (new technology, but well-documented)  
**Rollback Complexity:** Low (feature flag enabled)
