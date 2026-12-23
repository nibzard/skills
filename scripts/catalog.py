#!/usr/bin/env python3
# ABOUTME: Writes .claude-plugin/marketplace.json from the frontmatter of each SKILL.md.
# ABOUTME: With --check, writes nothing and fails if the catalog or a skill is wrong.

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / ".claude-plugin" / "marketplace.json"


def frontmatter(path: Path) -> dict[str, str]:
    """Return the single-line fields of the frontmatter."""
    match = re.match(r"---\n(.*?)\n---\n", path.read_text(encoding="utf-8"), re.S)
    if not match:
        sys.exit(f"{path}: no frontmatter")
    return dict(re.findall(r"^([\w-]+): *(\S.*)$", match[1], re.M))


def main() -> None:
    plugins = []
    for path in sorted((ROOT / "skills").glob("*/SKILL.md")):
        name, fields = path.parent.name, frontmatter(path)
        description = fields.get("description", "")
        if fields.get("name") != name:
            sys.exit(f"{path}: name must be '{name}'")
        if not 20 <= len(description) <= 1024:
            sys.exit(f"{path}: description must be one line of 20 to 1024 characters")
        plugins.append(
            {
                "name": name,
                "source": f"./skills/{name}",
                "description": description,
                "skills": ["."],
            }
        )

    catalog = {
        "name": "skills",
        "owner": {"name": "nibzard", "url": "https://github.com/nibzard/skills"},
        "metadata": {"description": "Agent skills that nibzard uses"},
        "plugins": plugins,
    }
    text = json.dumps(catalog, indent=2, ensure_ascii=False) + "\n"
    if "--check" in sys.argv[1:]:
        if text != CATALOG.read_text(encoding="utf-8"):
            sys.exit("marketplace.json is out of date. Run: python3 scripts/catalog.py")
    else:
        CATALOG.write_text(text, encoding="utf-8")
    print(f"{len(plugins)} skills OK")


if __name__ == "__main__":
    main()
