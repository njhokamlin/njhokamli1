# Adding a simulator

1. Put the simulator in a folder under `pages/simulators/`.
2. Run `python3 pages/simulators/generate_simulators.py --add` from the project root.
3. Enter its subject, title, short description, and page link (for example `./my-simulator/index.html`). The script updates `simulators.json` and regenerates `simulators.html`.

To edit or remove catalog entries directly, update `simulators.json` and run `python3 pages/simulators/generate_simulators.py`.
