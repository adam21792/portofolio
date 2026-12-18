"""NDC in-place redesign v0.3.2 installer. Only approved changed source files."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import tempfile
import sys

HERE = Path(__file__).resolve().parent
PAYLOAD = HERE / "NDC_Django_Redesign_v0.3.2"
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def atomic_copy(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".ndc-redesign-", dir=dst.parent)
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
    if not (project/"manage.py").is_file() or not (project/"governance/migrations/0001_initial.py").is_file():
        raise RuntimeError("Existing Stage 6 project not found. Select the folder containing manage.py.")
    if project==PAYLOAD.resolve():
        raise RuntimeError("This is the pristine release source; start it directly for a fresh install, or target your existing Stage 6 folder.")
    manifest=json.loads((HERE/"manifest.json").read_text(encoding="utf-8"))
    pending=[]
    for rel,hashes in manifest.items():
        if not (rel.startswith(("templates/","static/ndc/","core/test_","docs/REDESIGN")) or rel in {"README.md","programs/views.py"}):
            raise RuntimeError(f"Unexpected update file: {rel}")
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
        print("Redesign is already installed.")
        return
    backup=Path(tempfile.mkdtemp(prefix="ndc_redesign_backup_",dir=project))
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
    print("SUCCESS: NDC Discovery redesign v0.3.2 installed.")
    print(f"Original files backed up: {backup}")
    print("Database, virtual environment, credentials and migrations untouched.")
    print("Restart the existing project with start_windows.bat; refresh your browser with Ctrl+F5.")

if __name__=="__main__":
    try: main()
    except Exception as exc:
        print(f"STOP: {exc}",file=sys.stderr)
        sys.exit(1)
