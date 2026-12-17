# Adam Haroon Education — Admissions V2 setup

## What is included
- `apps-script/Code.gs`: new Apps Script V2 backend for the existing Google Sheet.
- `enroll.html`, `enrollment.js`, `enrollment.css`: new all-age application page.
- `privacy.html`: draft privacy notice for review.

## Important: do not publish before deployment and testing
The website currently points to the latest endpoint selected by the project owner:

`https://script.google.com/macros/s/AKfycbwdz4dKw-_7oVb_hOcNiGMAB_-or2RQTwdk-yETojN6273v2g5-M6_VeAGuP0XWHyxonA/exec`

That endpoint must run this V2 code before the new form is published. The old endpoint/code should remain available as a rollback until testing is complete.

## 1. Update the Apps Script project
1. Open the Apps Script project that owns the currently selected Web App deployment.
2. Make a copy of the existing source code for rollback.
3. Replace the project code with `apps-script/Code.gs` (or add it as `Code.gs`, ensuring there is only one `doPost` function).
4. Confirm the spreadsheet ID and notification email in `AHE_CONFIG`.
5. Save the project.
6. Run `validateAheSetup()` from the Apps Script editor and confirm that all worksheets pass.
7. Run `authorizeAheMail()` once to authorize the notification-email scope.
8. Approve the requested Google permissions only after confirming that this is your own Apps Script project.

## 2. Deploy
1. Open **Deploy → Manage deployments**.
2. Edit the selected deployment, choose **New version**, and deploy.
3. Keep **Execute as: Me** so the script can write to the private spreadsheet.
4. For a public application form, set **Who has access** to **Anyone** if that option is available in the account's Workspace policy.
5. Keep the spreadsheet itself restricted to authorized administrators. Do not make the spreadsheet public.
6. Confirm the deployed `/exec` URL is the URL in `enrollment.js`. If Google gives a new URL, update `APPS_SCRIPT_URL` in `enrollment.js` before publishing.

## 3. Test in staging first
Submit one adult test application and one minor test application using test contact details controlled by the site owner.
- Adult test: learner email required; no guardian section should be required.
- Minor test: guardian name, email, phone, relationship and guardian consent required.
- Confirm one row appears in `Learners` and `Applications` for each test.
- Confirm a `Guardians` and `Consent Records` row appears only for the minor test.
- Confirm `ClientRequestID` prevents a duplicate if the same request is retried.
- Confirm both the administrator notification and applicant/guardian acknowledgement, and the corresponding `Communications` log rows.
- Do not change a minor application to `Accepted` until an authorized administrator has reviewed and marked guardian consent `Verified`.
- Delete test records after verifying the workflow.

## 4. Publish the website
Upload the updated site files only after the endpoint has been deployed and both test cases pass. The website submission uses a hidden iframe response with a request token; it does not use `fetch(..., mode: 'no-cors')` and falsely claim success.

## 5. Before public launch
- Review the draft Privacy Notice and Guardian Consent wording for the laws that apply to the center and applicants' countries. The current privacy and consent version labels explicitly remain `DRAFT`.
- Confirm the minimum admission age and exact child/teen/adult cohort boundaries.
- Select age-appropriate children's and teenage coursebooks.
- Configure real sessions and class capacity.
- Restrict spreadsheet sharing again; public link access is not appropriate for student or guardian records.
- Test on the actual production domain and supported mobile browsers.

## Notes
- All classes are online only.
- Guardian information and recorded consent are mandatory for applicants under 18.
- Applications are saved as `Pending`; no admission is automatically approved.
- The existing `Enrollments` tab and its historical records are not modified by this V2 backend.
