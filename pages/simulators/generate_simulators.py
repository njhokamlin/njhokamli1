#!/usr/bin/env python3
"""Generate simulator cards in simulators.html from simulators.json."""

import argparse
import html
import json
import re
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
CATALOG = HERE / "simulators.json"
PAGE = HERE / "simulators.html"
START_MARKER = "<!-- GENERATED_SIMULATOR_CARDS_START -->"
END_MARKER = "<!-- GENERATED_SIMULATOR_CARDS_END -->"


def validate_simulator(simulator, index):
    if not isinstance(simulator, dict):
        raise ValueError(f"Simulator #{index} must be a JSON object.")

    for field in ("subject", "title", "description", "link"):
        if not isinstance(simulator.get(field), str) or not simulator[field].strip():
            raise ValueError(f"Simulator #{index} needs a non-empty '{field}'.")

    link = simulator["link"].strip()
    if (
        not link.startswith("./")
        or link.startswith("../")
        or "\\" in link
        or re.search(r"(^|/)\.\.(/|$)", link)
        or re.match(r"^[a-z][a-z0-9+.-]*:", link, re.IGNORECASE)
    ):
        raise ValueError(
            f"Simulator #{index} link must be a local path starting with './'."
        )
    target = (HERE / link[2:]).resolve()
    if not target.is_relative_to(HERE) or not target.is_file():
        raise ValueError(f"Simulator #{index} link does not point to a file in this folder.")

    icon = simulator.get("icon", "∑")
    if not isinstance(icon, str) or not icon.strip():
        raise ValueError(f"Simulator #{index} 'icon' must be a non-empty string.")

    return {
        "subject": simulator["subject"].strip(),
        "title": simulator["title"].strip(),
        "description": simulator["description"].strip(),
        "link": link,
        "icon": icon.strip(),
    }


def load_catalog():
    try:
        catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise ValueError(f"Invalid JSON in {CATALOG.name}: {error}") from error

    if not isinstance(catalog, list):
        raise ValueError(f"{CATALOG.name} must contain a JSON array.")

    simulators = [validate_simulator(item, index) for index, item in enumerate(catalog, 1)]
    links = [item["link"] for item in simulators]
    if len(links) != len(set(links)):
        raise ValueError("Each simulator must have a unique link.")
    return simulators


def render_card(simulator):
    subject = html.escape(simulator["subject"])
    title = html.escape(simulator["title"])
    description = html.escape(simulator["description"])
    link = html.escape(simulator["link"], quote=True)
    icon = html.escape(simulator["icon"])

    return f"""        <article class="simulator-card">
          <div class="simulator-card__preview" aria-hidden="true">
            <span class="simulator-card__icon">{icon}</span>
          </div>
          <div class="simulator-card__body">
            <span class="simulator-card__subject">{subject}</span>
            <h2>{title}</h2>
            <p>{description}</p>
            <a class="simulator-button" href="{link}">ابدأ المحاكي <span aria-hidden="true">←</span></a>
          </div>
        </article>"""


def generate_page():
    simulators = load_catalog()
    page = PAGE.read_text(encoding="utf-8")
    if page.count(START_MARKER) != 1 or page.count(END_MARKER) != 1:
        raise ValueError("Could not find the generated-card markers in simulators.html.")

    cards = "\n".join(render_card(simulator) for simulator in simulators)
    if not cards:
        cards = '        <p class="empty-state">ستتوفر المحاكيات قريبًا.</p>'
    generated = f"{START_MARKER}\n{cards}\n        {END_MARKER}"
    page = re.sub(
        re.escape(START_MARKER) + r".*?" + re.escape(END_MARKER),
        lambda _: generated,
        page,
        count=1,
        flags=re.DOTALL,
    )
    PAGE.write_text(page, encoding="utf-8")
    print(f"Generated {PAGE.name} with {len(simulators)} simulator(s).")


def add_simulator():
    simulators = load_catalog()
    print("Enter simulator details. Its link must be relative to this folder (for example ./my-simulator/index.html).")
    simulator = {
        "subject": input("Subject: ").strip(),
        "title": input("Title: ").strip(),
        "description": input("Description: ").strip(),
        "link": input("Simulator page link: ").strip(),
        "icon": input("Icon or short symbol [∑]: ").strip() or "∑",
    }
    simulator = validate_simulator(simulator, len(simulators) + 1)
    if any(item["link"] == simulator["link"] for item in simulators):
        raise ValueError("A simulator with that link is already in the catalog.")

    simulators.append(simulator)
    CATALOG.write_text(
        json.dumps(simulators, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    generate_page()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--add",
        action="store_true",
        help="prompt for simulator details, add them to the catalog, and regenerate the page",
    )
    args = parser.parse_args()

    try:
        if args.add:
            add_simulator()
        else:
            generate_page()
    except (OSError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
