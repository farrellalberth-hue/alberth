#!/usr/bin/env python3
"""Fail when a GitHub Actions workflow references a mutable external action ref."""

from pathlib import Path
import re
import sys

WORKFLOWS = Path(".github/workflows")
USES = re.compile(r"^[ \t]*(?:-[ \t]*)?uses:[ \t]*([^\s#]+)", re.MULTILINE)
IMMUTABLE_SHA = re.compile(r"^[^@]+@[0-9a-f]{40}$")


def main() -> int:
    if not WORKFLOWS.is_dir():
        print(f"Workflow directory not found: {WORKFLOWS}", file=sys.stderr)
        return 2

    failures: list[str] = []
    files = sorted((*WORKFLOWS.glob("*.yml"), *WORKFLOWS.glob("*.yaml")))
    for path in files:
        content = path.read_text(encoding="utf-8")
        for reference in USES.findall(content):
            if reference.startswith(("./", "docker://")):
                continue
            if not IMMUTABLE_SHA.fullmatch(reference):
                failures.append(f"{path}: mutable or invalid action reference: {reference}")

    if failures:
        print("GitHub Actions must be pinned to full 40-character commit SHAs:")
        print("\n".join(f"- {failure}" for failure in failures))
        return 1

    print(f"Verified immutable SHA pins for all external actions in {len(files)} workflow files.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
