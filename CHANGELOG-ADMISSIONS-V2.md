# Admissions V2 — Change Log

**Version:** 2.0 staging draft  
**Date:** 17 December 2026

## Included
- Replaced the child-only enrollment inquiry with an all-age, three-program application form.
- Added conditional guardian details and mandatory guardian consent for applicants under 18.
- Added adult applicant contact details for applicants aged 18 and above.
- Restricted delivery mode to online.
- Added British English / UK pronunciation and Headway messaging for suitable Beginner and Intermediate pathways.
- Kept Grammar as an independent course.
- Added a draft privacy notice and acknowledgement capture.
- Added a hidden-iframe response handshake with a request token instead of the old opaque `no-cors` fetch.
- Added Apps Script V2 source with server-side validation, application IDs, duplicate-request protection, email notifications and communications logging.
- Added pending verification status for guardian consent; admission remains Pending until reviewed.
- Preserved the legacy Enrollments worksheet and historical records.

## Not yet completed
- Apps Script V2 has not been pasted into or deployed from the user's Apps Script project.
- The updated website has not been deployed to adamharoon.com.
- Adult and minor live submissions have not been tested against Google's production Apps Script runtime.
- Privacy and guardian consent wording remain draft pending review for applicable jurisdictions.
- Exact admission age bands and children's/teenage coursebooks remain to be approved.
- A separate authenticated web-based administrator portal is a later phase; the Google Sheets Dashboard remains the interim admin view.
