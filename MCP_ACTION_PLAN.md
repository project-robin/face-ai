# 🎬 MCP INTEGRATION - ACTION PLAN

**Quick Start Guide for Implementation**

---

## 📋 OVERVIEW

This document provides a **step-by-step action plan** to integrate Google Calendar MCP with Vercel AI SDK into your Face AI application.

**Timeline:** 5-7 days  
**Risk Level:** Low (feature flag protected)  
**Team Required:** 1-2 developers

---

## 🚀 DAY 1: SETUP & DEPENDENCIES

### Morning: Environment Setup

**Step 1: Create feature branch**
```bash
cd "D:\building apps\face ai\face-ai-dev"
git checkout -b feature/mcp-calendar-integration
```

**Step 2: Upgrade dependencies**
```bash
# Upgrade to AI SDK v6 beta
npm install ai@beta

# Install MCP packages
npm install @ai-sdk/mcp
npm install @cocal/google-calendar-mcp

# Install MCP SDK (for OAuth)
npm install @modelcontextprotocol/sdk
```

**Step 3: Verify installations**
```bash
npm list ai
npm list @ai-sdk/mcp
npm list @cocal/google-calendar-mcp
```

### Afternoon: MCP Server Setup

**Step 4: Create MCP server directory**
```bash
mkdir -p mcp-servers/google-calendar
cd mcp-servers/google-calendar
npm init -y
npm install @cocal/google-calendar-mcp
```

**Step 5: Create server file**
```javascript
// mcp-servers/google-calendar/server.js
import { createMCPServer } from '@cocal/google-calendar-mcp';

const server = createMCPServer({
  port: 3001,
  credentials: JSON.parse(process.env.GOOGLE_OAUTH_CREDENTIALS || '{}'),
  transport: 'http'
});

server.listen(() => {
  console.log('✅ Google Calendar MCP Server running on http://localhost:3001');
});
```

**Step 6: Add npm script**
```json
// In root package.json
{
  "scripts": {
    "mcp:calendar": "node mcp-servers/google-calendar/server.js"
  }
}
```

**Step 7: Update .env**
```bash
# Add to .env
MCP_CALENDAR_SERVER_URL=http://localhost:3001
```

**Step 8: Test MCP server**
```bash
# Terminal 1: Start MCP server
npm run mcp:calendar

# Terminal 2: Test health
curl http://localhost:3001/health
```

---

## 💻 DAY 2: BACKEND IMPLEMENTATION

### Morning: Create MCP API Route

**Step 1: Create new API file**
```bash
# Create file: api/playbook/export-calendar-mcp.js
```

**Step 2: Copy implementation from MCP_INTEGRATION_PLAN.md**
- Find "Phase 1: Backend API Route with MCP Client" section
- Copy the complete code to `api/playbook/export-calendar-mcp.js`
- Adjust imports if needed

**Step 3: Test endpoint locally**
```bash
# Terminal 1: Start MCP server
npm run mcp:calendar

# Terminal 2: Start dev server
npm run dev

# Terminal 3: Test API
curl -X POST http://localhost:3000/api/playbook/export-calendar-mcp \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TEST_TOKEN" \
  -d '{
    "reportId": "test-report-id",
    "startDate": "2025-10-30",
    "preferences": {
      "includeReminders": true,
      "reminderMinutes": 60
    }
  }'
```

### Afternoon: Update Frontend Service

**Step 4: Update playbookService.ts**
```typescript
// Add to src/services/playbookService.ts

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
```

**Step 5: Add feature flag**
```typescript
// Create src/config/features.ts
export const FEATURES = {
  USE_MCP_CALENDAR: import.meta.env.VITE_USE_MCP_CALENDAR === 'true' || false
};
```

**Step 6: Update .env**
```bash
# Add to .env
VITE_USE_MCP_CALENDAR=false  # Start disabled for safety
```

---

## 🎨 DAY 3: FRONTEND INTEGRATION

### Morning: Update CalendarExportModal

**Step 1: Import feature flag**
```typescript
// At top of src/components/CalendarExportModal.tsx
import { FEATURES } from '../config/features';
```

**Step 2: Update handleExport function**
```typescript
const handleExport = async () => {
  setIsExporting(true);
  setError(null);
  
  try {
    let result;
    
    if (FEATURES.USE_MCP_CALENDAR) {
      console.log('[CALENDAR] Using MCP integration');
      result = await playbookService.exportToCalendarMCP(reportId, startDate, {
        includeReminders,
        reminderMinutes,
        sendInvites: false
      });
    } else {
      console.log('[CALENDAR] Using legacy integration');
      result = await playbookService.exportToCalendar(reportId, startDate, {
        includeReminders,
        reminderMinutes,
        sendInvites: false
      });
    }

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
```

### Afternoon: Testing

**Step 3: Create test report**
```bash
# Use your app to:
1. Go to Analysis page
2. Upload test image
3. Generate analysis
4. Navigate to report page
5. Open Adaptive Playbook
```

**Step 4: Test legacy flow**
```bash
# In .env: VITE_USE_MCP_CALENDAR=false
npm run dev

# Test:
1. Click "Sync calendar"
2. Verify old OAuth flow works
3. Export to calendar
4. Check Google Calendar for events
```

**Step 5: Test MCP flow**
```bash
# Terminal 1: Start MCP server
npm run mcp:calendar

# Terminal 2: Update .env: VITE_USE_MCP_CALENDAR=true
npm run dev

# Test:
1. Click "Sync calendar"
2. OAuth should still work (same flow initially)
3. Export to calendar via MCP
4. Check Google Calendar for events
5. Verify events appear correctly
```

---

## 🧪 DAY 4-5: TESTING & DEBUGGING

### Unit Tests

**Step 1: Test MCP client initialization**
```bash
# Create tests/mcp-client.test.js
npm run test
```

**Step 2: Test token management**
- Verify token fetch from Supabase
- Test token refresh logic
- Confirm OAuth flow

### Integration Tests

**Step 3: Test complete flow**
```bash
# Test checklist:
☐ User can connect calendar via MCP
☐ OAuth completes successfully  
☐ Tokens stored in database
☐ Export creates events
☐ Events appear in Google Calendar
☐ Recurring events work correctly
☐ Reminders trigger properly
☐ DateTime format correct (no Z issues)
☐ Token refresh works automatically
☐ Error handling graceful
```

### Edge Cases

**Step 4: Test error scenarios**
```bash
☐ MCP server down → Fallback to legacy
☐ Invalid OAuth token → Redirect to auth
☐ Network timeout → Show error message
☐ Calendar API rate limit → Queue and retry
☐ Duplicate export → Handle gracefully
```

### Performance Testing

**Step 5: Measure performance**
```bash
☐ Export time < 5 seconds
☐ MCP server response time < 500ms
☐ No memory leaks during repeated exports
☐ Concurrent users handled (10+ simultaneous)
```

---

## 🚢 DAY 6: DEPLOYMENT PREPARATION

### Pre-Deploy Checklist

**Step 1: Code review**
```bash
☐ All console.logs removed or converted to proper logging
☐ Error messages user-friendly
☐ TypeScript types correct
☐ No unused imports
☐ Code commented where necessary
```

**Step 2: Environment variables**
```bash
# In Vercel dashboard, add:
☐ MCP_CALENDAR_SERVER_URL
☐ VITE_USE_MCP_CALENDAR=false  # Start disabled
☐ Existing GOOGLE_OAUTH_* variables still present
```

**Step 3: MCP server deployment**

**Option A: Deploy to Vercel as separate function**
```bash
# Create vercel.json for MCP server
{
  "functions": {
    "mcp-servers/google-calendar/server.js": {
      "maxDuration": 10
    }
  }
}
```

**Option B: Deploy to separate service**
```bash
# Use Railway, Render, or AWS Lambda
# Update MCP_CALENDAR_SERVER_URL to point to deployed URL
```

**Step 4: Test deployment**
```bash
# Deploy to Vercel preview
git push origin feature/mcp-calendar-integration

# Vercel will auto-deploy preview
# Test the preview URL thoroughly
```

---

## 🎯 DAY 7: PRODUCTION ROLLOUT

### Morning: Soft Launch

**Step 1: Merge to main**
```bash
git checkout main
git merge feature/mcp-calendar-integration
git push origin main
```

**Step 2: Enable for 10% users**
```bash
# In Vercel dashboard:
# Set VITE_USE_MCP_CALENDAR=true for 10% traffic
# Use Vercel Edge Config or custom logic
```

**Step 3: Monitor closely**
```bash
# Watch Vercel logs for:
☐ [MCP-CALENDAR] success messages
☐ Error rates < 1%
☐ Response times < 5s
☐ No OAuth failures
```

### Afternoon: Full Rollout

**Step 4: Increase to 50%**
```bash
# After 4 hours of monitoring:
# If error rate < 0.5%, increase to 50%
```

**Step 5: Monitor feedback**
```bash
☐ Check user support tickets
☐ Monitor error logs
☐ Track success metrics
```

**Step 6: Enable for 100%**
```bash
# After 24 hours of stable operation:
# Set VITE_USE_MCP_CALENDAR=true globally
```

---

## 📊 SUCCESS METRICS

### Day 1 Metrics
```bash
☐ Dependencies installed successfully
☐ MCP server running locally
☐ Health check passing
```

### Week 1 Metrics  
```bash
☐ Calendar export success rate > 95%
☐ Average export time < 5 seconds
☐ Zero datetime format errors
☐ OAuth connection rate > 98%
```

### Week 2-4 Metrics
```bash
☐ User adoption rate > 60%
☐ Support tickets < 5/week
☐ Feature satisfaction > 4.5/5
☐ Zero production incidents
```

---

## 🔄 ROLLBACK PLAN

### If Issues Found (Any Stage)

**Immediate Rollback:**
```bash
# Set feature flag to false
VITE_USE_MCP_CALENDAR=false

# Redeploy
vercel --prod

# All users revert to legacy flow
```

**Investigation:**
```bash
1. Check Vercel logs
2. Review error messages
3. Test locally with same data
4. Fix issue in feature branch
5. Re-test thoroughly
6. Re-deploy with caution
```

---

## 📁 CLEANUP (Post-Success)

### After 2 Weeks of Stable MCP

**Step 1: Archive old code**
```bash
# Move to archive folder
mkdir -p archive/legacy-calendar
mv api/auth/google-calendar archive/legacy-calendar/
mv shared/utils/calendarEventGenerator.js archive/legacy-calendar/
```

**Step 2: Remove legacy service methods**
```typescript
// In playbookService.ts
// Remove or deprecate:
// - exportToCalendar (old method)
// Keep MCP method as primary
```

**Step 3: Update documentation**
```bash
# Archive old calendar fix docs
mkdir -p docs/archive/calendar-fixes
mv CALENDAR_*.md docs/archive/calendar-fixes/
mv *FIX*.md docs/archive/calendar-fixes/

# Keep only:
# - MCP_INTEGRATION_PLAN.md
# - MCP_INTEGRATION_SUMMARY.md
# - MCP_ACTION_PLAN.md (this file)
```

**Step 4: Remove feature flag**
```typescript
// Remove conditional logic
// Always use MCP
const result = await playbookService.exportToCalendarMCP(/* ... */);
```

---

## 🎓 LEARNING RESOURCES

### During Implementation

**Reference Documents:**
1. **MCP_INTEGRATION_PLAN.md** - Technical architecture & code
2. **MCP_INTEGRATION_SUMMARY.md** - Executive summary & rationale
3. **Vercel AI SDK MCP Docs** - https://v6.ai-sdk.dev/docs/ai-sdk-core/mcp-tools
4. **Google Calendar MCP Repo** - https://github.com/nspady/google-calendar-mcp

### Debugging Tips

**MCP Server Issues:**
```bash
# Check if server running
curl http://localhost:3001/health

# View server logs
npm run mcp:calendar

# Test OAuth manually
curl -X POST http://localhost:3001/auth/google
```

**Frontend Issues:**
```bash
# Check feature flag
console.log('MCP Enabled:', FEATURES.USE_MCP_CALENDAR);

# Monitor network requests
# Open DevTools → Network → Filter: "calendar"
```

**Backend Issues:**
```bash
# Check Vercel logs
vercel logs --follow

# Search for MCP errors
vercel logs | grep "MCP-CALENDAR"
```

---

## 🤝 SUPPORT & QUESTIONS

### Common Questions

**Q: What if MCP server crashes?**
```bash
A: Feature flag automatically reverts to legacy flow.
   Users won't experience downtime.
```

**Q: Can we use both flows simultaneously?**
```bash
A: Yes! That's the point of gradual migration.
   Feature flag controls which flow is used per user.
```

**Q: How do we monitor MCP performance?**
```bash
A: Check Vercel logs with [MCP-CALENDAR] prefix.
   Set up alerts for error rate > 1%.
```

**Q: What if we want to rollback permanently?**
```bash
A: Simply keep VITE_USE_MCP_CALENDAR=false
   Old code remains functional.
```

---

## ✅ FINAL CHECKLIST

### Before Starting
```bash
☐ Read MCP_INTEGRATION_SUMMARY.md (context)
☐ Read MCP_INTEGRATION_PLAN.md (technical details)
☐ Review current calendar implementation
☐ Backup database (just in case)
☐ Create feature branch
```

### During Implementation
```bash
☐ Follow daily action plan
☐ Test each step before moving forward
☐ Document any issues encountered
☐ Keep feature flag disabled until ready
☐ Monitor logs continuously
```

### After Deployment
```bash
☐ Monitor metrics for 24-48 hours
☐ Collect user feedback
☐ Fix any issues promptly
☐ Document lessons learned
☐ Celebrate success! 🎉
```

---

## 🚀 READY TO START?

**Next Command:**
```bash
cd "D:\building apps\face ai\face-ai-dev"
git checkout -b feature/mcp-calendar-integration
npm install ai@beta @ai-sdk/mcp @cocal/google-calendar-mcp @modelcontextprotocol/sdk
```

**Then:** Follow DAY 1 instructions above!

---

**Good luck! You've got this!** 💪

If you encounter any issues, refer back to the documentation or ask for help.

---

**Document Version:** 1.0  
**Last Updated:** October 29, 2025  
**Status:** READY FOR IMPLEMENTATION
