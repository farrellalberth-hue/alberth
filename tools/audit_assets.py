"""Conservative inventory of root CSS/JS files with no literal reference.
Run from any directory: python tools/audit_assets.py
A candidate is NOT proof of dead code: dynamic URLs and external consumers
may exist. Review candidates and run browser smoke tests before deleting.
"""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
files = [ROOT / p for p in paths if p and (ROOT / p).is_file()]
candidates = [p for p in files if p.parent == ROOT and p.suffix in {".css", ".js"}]
contents = {}
for p in files:
    if p == Path(__file__).resolve():
        continue
    # Bytes preserve literal references regardless of the source file encoding.
    contents[p] = p.read_bytes()
unreferenced = []
for candidate in sorted(candidates):
    name = candidate.name.encode()
    refs = [str(p.relative_to(ROOT)) for p, data in contents.items()
            if p != candidate and name in data]
    if refs:
        print(f"KEEP {candidate.name}: {', '.join(refs)}")
    else:
        unreferenced.append(candidate.name)
        print(f"REVIEW {candidate.name}: no literal reference")
print(f"Root assets: {len(candidates)}; review candidates: {len(unreferenced)}")
print("No files were deleted. Check external consumers and dynamic URLs.")
