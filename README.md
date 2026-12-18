# New Discovery Center — Discovery redesign / Stage 6 institutional preview
**Version 0.3.2 | 18 December 2026 | Python 3.14.11 / Django 5.2.20**
NDC-16 accepted the Stage 5 baseline. Stage 6 implementation adds bilingual institutional information, nine policy drafts, documented independent publication approval, two official-source referral candidates, staff sign-in controls and safer local operation. This is not a production release, an approved institutional policy set or a deployment authorization.

## Recommended for existing Stage 6 installations
Use apply_redesign.bat at the outer release folder. It preserves your current database, credentials and environment. The following fresh-project setup is optional if you want a separate complete copy. See docs/REDESIGN_v0.3.2.md.

## Important: upgrade Windows without losing existing data
1. Stop the **Stage 5** server in its PowerShell window with Ctrl+C. Keep the entire old folder untouched as a backup; do not uninstall Python or delete the old database.
2. Extract this ZIP into a separate directory. Open the new folder containing `manage.py` (the ZIP contains a project folder; Windows may nest it inside an extraction folder). Right-click in File Explorer and open PowerShell, or use Set-Location to the actual folder.
3. Verify:
   ```powershell
   Test-Path .\manage.py
   Test-Path .\db.sqlite3
   ```
   The first should be True and the second False **before copying the old database**. If the new database exists, stop and make a backup; do not overwrite it.
4. For your existing SQLite installation, copy the old Stage 5 database into the new project. Adjust the source if your old folder is different:
   ```powershell
   $old = "C:\Users\adam2\Downloads\NDC_Django_Stage5_v0.2.0\NDC_Django_Stage5_v0.2.0\db.sqlite3"
   if (!(Test-Path .\manage.py) -or !(Test-Path $old) -or (Test-Path .\db.sqlite3)) { throw "Check paths; stop before copying." }
   Copy-Item -LiteralPath $old -Destination .\db.sqlite3
   ```
   Do not copy .venv, settings secrets, logs or generated staticfiles. If using PostgreSQL rather than SQLite, follow a tested PostgreSQL backup/restore procedure; the copy command is only for local SQLite.
5. **Double-click setup_windows.bat** in the new folder. It creates a Python 3.14 virtual environment, installs the pinned dependencies, applies migrations, creates role groups and adds new draft content without overwriting existing records. Wait for “Setup complete”. The following two new migrations are expected if the Stage 5 database was current:
   - community.0002_resource_official_url_ar
   - governance.0001_initial
6. **Double-click start_windows.bat**. It verifies applied migrations before starting the normal local server. No real or synthetic intake is enabled by default. Do not use runserver on a public network.
7. Visit http://127.0.0.1:8000/staff/ with your existing administrator credentials. Do not run createsuperuser if you copied your database. Only a fresh database needs a new administrator.
8. If any command fails, stop and send its exact output. The original Stage 5 database and folder remain available.

### Manual PowerShell alternative (one command at a time)
From the new project's folder, **after copying the database as described above**:
```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py setup_roles
.\.venv\Scripts\python.exe manage.py seed_stage6_content
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```
Do not type expected output as commands. Do not execute the last line until all earlier commands succeed. A fresh install needs createsuperuser before starting.

## Review the new Stage 6 implementation
- `/en/about/`, `/ar/about/`: owner-approved organizational model and proposed purpose; no fabricated impact or staff.
- `/en/programs/`, `/ar/programs/`: program guidance separated from actual published offerings; mixed free and paid model, delivery formats, all language and computer science tracks.
- `/en/youth/`, `/en/youth/guardians/`, `/en/awareness/gbv/`, `/en/awareness/health/`: youth and awareness boundaries and pre-opening requirements. Arabic equivalents.
- `/en/policies/`, `/ar/policies/`: nine policy categories. Policy detail shows a **development draft** if seeded and no approved version exists. In production-mode no unapproved policy body is displayed.
- `/en/support/`: existing verified resources remain; new UNHCR candidates are deliberately **unpublished** until NDC confirms them. Links can be localized English/Arabic.
- `/en/contact/`, `/en/feedback/`, `/en/faq/`: contact location and limits, no guessed street address/hours/contact/case-reporting channel.
- `/en/news/`, `/en/campaigns/`: existing Stage 5 editorial workflow and promotional pages preserved. No fabricated news.
- `/staff/`: Institutional governance → policy revisions; Community → resources; existing operation modules and permission-specific metrics.
- `/healthz/`: returns {"status":"ok"} if key public data tables respond; 503 with generic JSON on database errors. It is not a full deployment readiness check.

## Policy approval
The nine bilingual drafts are proposed working texts, not legal documents, adopted policies or proof that staff and procedures exist.
1. Review each draft offline with appropriate management, safeguarding and privacy/legal reviewers. Complete the actual responsible entity, staff role assignments and approved contact procedures. Replace placeholder/conditional statements only with verified arrangements.
2. In Staff → Groups, manually assign two trained staff accounts: one **Policy Editor**, a separate **Policy Approver**. Both need staff status, not superuser for routine work. Do not share passwords. Do not use real case data in the approval reference.
3. The editor enters both language texts, a new version, approval documentation reference and a future review due date, then selects “Submit draft for independent review”.
4. The approver checks the full draft and actual documented decision. Return it to draft if incomplete. Publish only after actual organizational sign-off using “Publish reviewed policy”. Even a superuser cannot self-approve a revision they submitted. Published/reviewed records are read-only in ordinary admin editing; replacing a published policy requires a new version and independent review. Previous versions are archived and retained. Expired reviews remain visible but stage6_status flags them.
5. For technical practice, use a separate disposable development database and clearly synthetic policy, not the institutional drafts. Do not click Publish on unapproved drafts simply to test the system. The automated suite exercises publication, archive and failure cases.

## Referral review
Community → Resources holds two new draft candidates from UNHCR Egypt's official bilingual help and partner pages. NDC must inspect both languages, confirm the current information and appropriate scope, set Verified on and Review by, and publish manually. Expired, unverified or non-HTTPS entries are excluded by the public directory. NDC is independent; these are sources, not claims of a partnership. UNHCR and its partners' services are free. NDC education fees are separate. No personal data is transmitted to these sources by the directory. See docs/STAGE_6_IMPLEMENTATION_STATUS.md for source links and outstanding decisions.

## Safety and security
- All forms are closed unless development-only test intake is enabled. Production-mode intake stays blocked even if environment test flags are true. Test forms accept only example-domain email addresses; enter synthetic names/ages/messages too. Never collect sensitive records or real personal data. Test addresses do not ensure the rest of an entry is fictional.
- Optional in-memory receipts remain development-only; SMTP, online payments, donations and specialist incident reporting are not activated.
- Staff login POSTs: 12 attempts per five-minute window per server-observed IP, including valid attempts; 429 with Retry-After after the limit. Counters use a keyed pseudonymous digest, no raw IP/password/username. The counter is shared via the database, not local process memory. The site does not trust client-supplied forwarded IP headers. Behind a reverse proxy users can share a bucket; confirm proxy-level throttling and MFA before deployment. The limiter is not comprehensive denial-of-service or brute-force protection. If locked out locally, wait until the retry interval ends. Never weaken the limiter merely to pass testing.
- Essential cookies, CSRF, HTTPS and secure-cookie protections for production remain. Added 8-hour browser-session limit and close-on-browser-close behavior, non-cacheable staff responses, permissions policy and public CSP. Staff admin is excluded from strict CSP pending compatibility review. All pages are noindex during this preview; noindex is not access control.
- Default development settings must never be exposed publicly. Deployment review is required for actual database connectivity, server/proxy, domain, secret storage, staff MFA, secure logging, headers, performance, dependency updates and security testing.

## Maintenance and verification (local)
Stop the server or use a second PowerShell window in the same folder:
```powershell
.\.venv\Scripts\python.exe manage.py showmigrations community governance
.\.venv\Scripts\python.exe manage.py stage6_status
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py collectstatic --noinput
```
SQLite backup (destination must be NEW, parent directory must exist):
```powershell
.\.venv\Scripts\python.exe manage.py backup_sqlite --destination "ndc_backup_20261218.sqlite3"
```
Keep backups confidential, separate and outside public directories. Command verifies SQLite quick_check, not full disaster recovery. Never send a database containing accounts/records in chat.
`manage.py purge_login_windows` removes expired pseudonymous login counters only; schedule it at least hourly in production. Run Django clearsessions under a reviewed maintenance policy. No automatic deletion of user records until a retention procedure is approved.

## Status
68 automated tests passed on Python 3.14.11 / Django 5.2.20 on Linux, including all 63 earlier Stage 6/logo tests. A simulated upgrade from the actual Stage 5 ZIP preserved synthetic existing superuser/password, course, news and resource; both new migrations applied, idempotent seeds did not publish content. SQLite backup quick_check passed. Browser launch was attempted but the installed Chromium binary is unavailable, so visual/mobile and assistive-technology audits have NOT been completed. PostgreSQL, proxy deployment, SMTP, MFA, live operational approvals and domain changes remain pending. The files do not contain credentials, .venv, data, logs or test fixtures.
