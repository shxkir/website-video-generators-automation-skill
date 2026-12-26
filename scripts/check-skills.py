"""Check the shipped skill collection without invoking a model or an online service."""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import json
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / ".claude" / "skills"
EXPECTED = {
    "artifact-design", "astryx", "chrome-browser", "company-api", "company-film",
    "company-maintenance", "company-web", "elevenlabs", "frontend-design", "ltx-video",
    "mobile-agent-testers", "remotion", "ui-ux-pro-max", "writing-plans",
}


def check(condition, reason):
    if not condition:
        raise SystemExit(reason)


def validate_claude():
    # The CLI's plugin validator can report success with no skills for an
    # unmanifested directory. Stage the same skill files under a temporary
    # plugin manifest and require the returned inventory to match exactly.
    check(shutil.which("claude"), "Install Claude Code for --claude validation")
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        manifest = root / ".claude-plugin" / "plugin.json"
        manifest.parent.mkdir()
        manifest.write_text(json.dumps({
            "name": "generator-skills",
            "description": "Web and video project skills",
            "version": "1.0.0",
            "author": {"name": "shxkir"},
        }), encoding="utf-8")
        shutil.copytree(SKILLS, root / "skills", ignore=shutil.ignore_patterns("__pycache__"))
        result = subprocess.run(
            ["claude", "plugin", "validate", tmp, "--strict", "--json"],
            capture_output=True, text=True, timeout=45,
        )
        check(result.returncode == 0, result.stderr or result.stdout[:1800])
        report = json.loads(result.stdout)
        names = {name.split(":")[-1] for name in report["provides"]["skills"]}
        check(report["success"] and names == EXPECTED, "Unexpected Claude skill inventory")
        print(f"Claude Code recognized all {len(names)} skills in the validation package.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--claude", action="store_true")
    args = parser.parse_args()
    names = {p.parent.name for p in SKILLS.glob("*/SKILL.md")}
    check(names == EXPECTED, f"Skill inventory differs by {names ^ EXPECTED}")
    index = (ROOT / "ai-skills" / "README.md").read_text(encoding="utf-8")
    for name in sorted(names):
        path = SKILLS / name / "SKILL.md"
        text = path.read_text(encoding="utf-8")
        check(text.startswith("---\n") and "\n---\n" in text, f"Missing header in {name}")
        header, body = text[4:].split("\n---\n", 1)
        check(f"name: {name}" in header.splitlines(), f"Name mismatch for {name}")
        check(re.search(r"^description: .+", header, re.M) and body.strip(), f"Incomplete {name}")
        check(f"../.claude/skills/{name}/SKILL.md" in index, f"Missing index entry for {name}")
        for ref in re.findall(r"`(rules/[^\s`]+\.md|references/[^\s`]+\.md|reference\.md)`", body):
            check((path.parent / ref).is_file(), f"Missing {ref} in {name}")
    print(f"Verified {len(names)} project skills, index links and reference paths.", flush=True)
    scripts = SKILLS / "ui-ux-pro-max" / "scripts"
    subprocess.run([sys.executable, "-B", str(scripts / "validate_data.py")], check=True)
    output = subprocess.check_output(
        [sys.executable, "-B", str(scripts / "search.py"), "keyboard focus", "--domain", "ux", "-n", "1"],
        text=True,
    )
    check("focus" in output.lower() and "Found:** 1 results" in output, "UI search failed")
    if args.claude:
        validate_claude()


if __name__ == "__main__":
    main()
