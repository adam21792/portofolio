"""Cumulative NDC-17 through NDC-19 update v0.3.5. Approved source files only."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import tempfile
import sys

HERE = Path(__file__).resolve().parent
PAYLOAD = HERE / "payload"
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def atomic_copy(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".ndc-organization-", dir=dst.parent)
    os.close(fd)
    temp = Path(name)
    try:
        shutil.copyfile(src,temp)
        os.replace(temp,dst)
    finally:
        temp.unlink(missing_ok=True)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project",type=Path,required=True)
    args=parser.parse_args()
    project=args.project.resolve()
    if not (project/"manage.py").is_file() or not (project/"core/test_redesign.py").is_file():
        raise RuntimeError("NDC v0.3.2/v0.3.3/v0.3.4 redesigned project not found. Select the correct existing folder containing manage.py.")
    if project==PAYLOAD.resolve():
        raise RuntimeError("Select your installed NDC project, not this update payload.")
    manifest=json.loads((HERE/"manifest.json").read_text(encoding="utf-8"))
    allowed={"config/urls.py","core/contact.py","core/context.py","core/identity.py","core/institutional.py","core/management/commands/setup_roles.py","core/organization.py","core/roles.py","core/staff_views.py","core/test_contact.py","core/test_identity.py","core/test_organization.py","core/ui.json","core/views.py","core/workflows.py","docs/NDC_17_APPROVAL.md","docs/NDC_18_APPROVAL.md","docs/NDC_19_APPROVAL.md","static/ndc/css/site.css","static/ndc/css/staff-branding.css","templates/admin/access_guide.html","templates/admin/index.html","templates/base.html","templates/home.html","templates/institutional_identity.html","templates/operational_form.html","templates/org_navigation.html","templates/organization.html","templates/public_contact.html","templates/section.html"}
    if set(manifest) != allowed:
        raise RuntimeError("Unexpected update file list.")
    pending=[]
    for rel,hashes in manifest.items():
        src,dest=PAYLOAD/rel,project/rel
        if not src.resolve().is_relative_to(PAYLOAD.resolve()) or not dest.resolve().is_relative_to(project):
            raise RuntimeError(f"Unsafe file path: {rel}")
        if not src.is_file() or sha(src)!=hashes["after"]:
            raise RuntimeError(f"Release payload failed verification: {rel}")
        if dest.exists() and not dest.is_file():
            raise RuntimeError(f"Destination is not a file: {rel}")
        state=sha(dest) if dest.is_file() else None
        if state==hashes["after"]:
            continue
        if state not in hashes["before"]:
            raise RuntimeError(f"Local changes detected in {rel}. No files have been overwritten. Please request a tailored update.")
        pending.append((rel,src,dest,state))
    if not pending:
        print("NDC v0.3.5 update is already installed.")
        return
    backup=Path(tempfile.mkdtemp(prefix="ndc_organization_backup_",dir=project))
    for rel,src,dest,state in pending:
        if state is not None:
            target=backup/rel
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(dest,target)
    installed=[]
    try:
        for rel,src,dest,state in pending:
            atomic_copy(src,dest)
            installed.append((rel,dest,state))
            if sha(dest)!=manifest[rel]["after"]:
                raise RuntimeError(f"Installed file failed verification: {rel}")
    except Exception:
        for rel,dest,state in reversed(installed):
            if state is None:
                dest.unlink(missing_ok=True)
            else:
                atomic_copy(backup/rel,dest)
        raise
    print("SUCCESS: NDC v0.3.5 identity, contact and organizational structure update installed.")
    print(f"Original files backed up: {backup}")
    print("Database, virtual environment, credentials and migrations untouched.")
    print("Restart the existing project with start_windows.bat; refresh your browser with Ctrl+F5.")

if __name__=="__main__":
    try: main()
    except Exception as exc:
        print(f"STOP: {exc}",file=sys.stderr)
        sys.exit(1)
