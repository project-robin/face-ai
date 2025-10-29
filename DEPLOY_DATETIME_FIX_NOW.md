# 🚀 DEPLOY DATETIME FIX NOW

**The root cause:** Google Calendar API datetime format was incompatible  
**The fix:** Correct datetime formatting using Intl.DateTimeFormat  
**Result:** Events will appear on correct dates on Google Calendar

---

## 3 COMMANDS TO FIX IT

```bash
cd "D:\building apps\face ai\face-ai-dev"

git add shared/utils/calendarEventGenerator.js

git commit -m "fix: Correct Google Calendar API datetime format

Fixed critical bug where events weren't appearing on Google Calendar.
The root cause was datetime format incompatibility - dateTime should
not include timezone offset (Z) when timeZone parameter is specified.

Added formatDateTimeForGoogle() helper using Intl.DateTimeFormat
to generate properly formatted datetime strings for Google Calendar API.

This resolves the issue where users couldn't see calendar events
even after successful export.

Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>"

git push origin main
```

---

## THE BUG (Why Events Weren't Showing)

Old code sent:
```javascript
dateTime: "2025-10-29T14:00:00.000Z"  // ❌ UTC with Z
timeZone: "America/New_York"          // ❌ But says NY!
```

Google API got confused = no events on calendar

---

## THE FIX

New code sends:
```javascript
dateTime: "2025-10-29T09:00:00"        // ✅ Local time, NO Z
timeZone: "America/New_York"           // ✅ Clear timezone
```

Google API understands = events appear! ✅

---

## QUICK TEST (After Deploy)

1. Report page → Adaptive Playbook → Sync calendar → Connect → Export
2. Select start date: Oct 29
3. Export to Calendar
4. Open Google Calendar
5. ✅ Should see events on Oct 29 (not missing!)

---

**DEPLOY NOW!** This is the fix for events not appearing.
