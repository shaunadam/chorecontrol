"""List what Home Assistant would install for itself before showing our page.

Installing it first keeps the tests from doing so, all at once, while they run:
pip install $(python tests/needs.py)
"""

import json
import re
from pathlib import Path

import homeassistant.components

HERE = Path(homeassistant.components.__path__[0])
OURS = Path(__file__).parent.parent / "custom_components/chorecontrol/manifest.json"


def main() -> None:
    """Follow every dependency's dependencies."""
    found: set[str] = set()
    seen: set[str] = set()
    todo = [
        *json.loads(OURS.read_text())["dependencies"],
        "backup",
        "hassio",
        "homeassistant",
        "mobile_app",
    ]
    # Home Assistant loads these to describe its actions to a browser.
    helper = (HERE.parent / "helpers/service.py").read_text()
    names = re.search(r"from homeassistant\.components import \((.*?)\)\n", helper, re.S)
    assert names
    todo += re.findall(r"^\s+(\w+),", names[1], re.M)
    while todo:
        name = todo.pop()
        if name in seen:
            continue
        seen.add(name)
        manifest = json.loads((HERE / name / "manifest.json").read_text())
        found.update(manifest.get("requirements", []))
        todo += manifest.get("dependencies", [])
    print(" ".join(sorted(found)))


if __name__ == "__main__":
    main()
