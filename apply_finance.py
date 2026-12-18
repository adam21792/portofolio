"""NDC v0.6.0 update for locally verified v0.5.0 SQLite development project."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import closing

HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/"payload"

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def atomic_copy(src,dst):
    dst.parent.mkdir(parents=True,exist_ok=True)
    fd,name=tempfile.mkstemp(prefix=".ndc-finance-",dir=dst.parent)
    os.close(fd)
    temp=Path(name)
    try:
        shutil.copyfile(src,temp)
        os.replace(temp,dst)
    finally:
        temp.unlink(missing_ok=True)

def database_backup(project,backup):
    source=project/"db.sqlite3"
    if not source.is_file() or source.stat().st_size==0:
        raise RuntimeError("Existing populated db.sqlite3 not found. Choose the working project; do not create a new database.")
    if source.resolve().parent!=project:
        raise RuntimeError("Unexpected database path; a custom upgrade is required.")
    dest=backup/"db.sqlite3"
    with closing(sqlite3.connect(source.as_uri()+"?mode=ro",uri=True)) as src, closing(sqlite3.connect(dest)) as dst:
        tables={r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {"django_migrations","auth_user","programs_course","programs_cohort","admissions_application","academics_classsession","governance_policyrevision","governance_readinessevidence","governance_trainingrecord"}.issubset(tables):
            raise RuntimeError("Selected database is not the expected NDC database.")
        if src.execute("PRAGMA quick_check").fetchone()[0]!="ok":
            raise RuntimeError("Existing database did not pass SQLite quick_check.")
        src.backup(dst)
        if dst.execute("PRAGMA quick_check").fetchone()[0]!="ok":
            raise RuntimeError("Backup did not pass SQLite quick_check.")
        expected=src.execute("SELECT COUNT(*) FROM django_migrations").fetchone()
        if dst.execute("SELECT COUNT(*) FROM django_migrations").fetchone()!=expected:
            raise RuntimeError("Backup migration history does not match the source.")
    print(f"Verified pre-upgrade database backup: {dest}",flush=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project",type=Path,required=True)
    args=parser.parse_args()
    project=args.project.resolve()
    if not (project/"manage.py").is_file() or not (project/"docs/NDC_21_APPROVAL.md").is_file():
        raise RuntimeError("Select the installed and verified NDC v0.5.0 folder containing manage.py.")
    if os.getenv("NDC_DB_NAME") or os.getenv("NDC_ENV","development")!="development":
        raise RuntimeError("This updater supports SQLite development only. A production/PostgreSQL upgrade needs a separate verified database backup procedure.")
    with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        if sock.connect_ex(("127.0.0.1",8000))==0:
            raise RuntimeError("A server is still listening on port 8000. Stop it with Ctrl+C before updating.")
    py=project/(".venv/Scripts/python.exe" if os.name=="nt" else ".venv/bin/python")
    if not py.is_file():
        raise RuntimeError("Existing project virtual environment not found. Do not reinstall until the correct project is selected.")
    env={**os.environ,"NDC_ENV":"development","NDC_ACCEPT_APPLICATIONS":"0","NDC_TEST_INTAKE":"0","NDC_TEST_NOTIFICATIONS":"0"}
    subprocess.run([str(py),"-c","import sys,django; assert sys.version_info[:2]==(3,14),sys.version; assert django.get_version()=='5.2.20',django.get_version(); print('Python',sys.version.split()[0],'- Django',django.get_version())"],check=True,cwd=project,env=env)
    manifest=json.loads((HERE/"manifest.json").read_text(encoding="utf-8"))
    allowed={'finance/migrations/0001_initial.py', 'finance/views.py', 'finance/models.py', 'billing/__init__.py', 'finance/urls.py', 'assets/models.py', 'reporting/services.py', 'finance/management/__init__.py', 'finance/forms.py', 'finance/migrations/0002_preview_lock.py', 'config/settings.py', 'administration/migrations/__init__.py', 'docs/NDC_22_APPROVAL.md', 'core/roles.py', 'assets/__init__.py', 'billing/models.py', 'finance/management/commands/__init__.py', 'finance/management/commands/ndc22_status.py', 'finance/management/commands/seed_finance_preview.py', 'finance/migrations/__init__.py', 'finance/__init__.py', 'templates/admin/index.html', 'templates/admin/ndc22_dashboard.html', 'funding/__init__.py', 'core/test_organization.py', 'assets/migrations/__init__.py', 'config/urls.py', 'templates/admin/ndc22_records.html', 'finance/tests.py', 'finance/common.py', 'funding/models.py', 'administration/models.py', 'reporting/__init__.py', 'static/ndc/css/staff-branding.css', 'billing/migrations/__init__.py', 'administration/__init__.py', 'administration/migrations/0001_initial.py', 'billing/migrations/0001_initial.py', 'finance/services.py', 'funding/migrations/0001_initial.py', 'assets/migrations/0001_initial.py', 'templates/admin/ndc22_reports.html', 'funding/migrations/__init__.py', 'templates/admin/ndc22_receipt.html', 'templates/admin/ndc22_metrics.html'}
    if set(manifest)!=allowed: raise RuntimeError("Unexpected update file list.")
    pending=[]
    for rel,hashes in manifest.items():
        src,dest=PAYLOAD/rel,project/rel
        if not src.resolve().is_relative_to(PAYLOAD.resolve()) or not dest.resolve().is_relative_to(project):
            raise RuntimeError(f"Unsafe file path: {rel}")
        if not src.is_file() or sha(src)!=hashes["after"]:
            raise RuntimeError(f"Invalid release payload: {rel}")
        if dest.exists() and not dest.is_file(): raise RuntimeError(f"Destination is not a file: {rel}")
        state=sha(dest) if dest.is_file() else None
        if state==hashes["after"]: continue
        if state!=hashes["before"]: raise RuntimeError(f"Local changes or an earlier version detected in {rel}. No project files or database were changed. Send this error.")
        pending.append((rel,src,dest,state))
    backup=Path(tempfile.mkdtemp(prefix="ndc_v060_backup_",dir=project))
    print(f"Backup folder: {backup}",flush=True)
    database_backup(project,backup)
    for rel,src,dest,state in pending:
        if state is not None:
            target=backup/"source"/rel
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(dest,target)
    installed=[]
    try:
        for rel,src,dest,state in pending:
            atomic_copy(src,dest)
            installed.append((rel,dest,state))
            if sha(dest)!=manifest[rel]["after"]: raise RuntimeError(f"Installed file verification failed: {rel}")
    except Exception:
        for rel,dest,state in reversed(installed):
            if state is None: dest.unlink(missing_ok=True)
            else: atomic_copy(backup/"source"/rel,dest)
        raise
    try:
        for command in (["check"],["migrate","--noinput"],["migrate","--check"],["check"],["ndc22_status"]):
            subprocess.run([str(py),"manage.py",*command],cwd=project,env=env,check=True)
    except subprocess.CalledProcessError as exc:
        raise RuntimeError(f"Database migration/check stopped. Do not delete the database or restart the server. Backup retained at {backup}. Send the displayed output.") from exc
    roles=subprocess.run([str(py),"manage.py","setup_roles"],cwd=project,env=env)
    if roles.returncode!=0:
        print("UPDATE INSTALLED; ROLE SETUP REQUIRES REVIEW. Existing role permissions were not overwritten. Check the staff access guide.")
    else:
        print("SUCCESS: NDC v0.6.0 financial and administrative update installed and database migrated.")
    print(f"Pre-upgrade backup retained: {backup}")
    print("No accounts assigned or financial records seeded; no live payments, real intake, certificate issuance or sensitive service activation enabled.")
    print("Restart the existing project with start_windows.bat.")

if __name__=="__main__":
    try: main()
    except Exception as exc:
        print(f"STOP: {exc}",file=sys.stderr)
        sys.exit(1)
