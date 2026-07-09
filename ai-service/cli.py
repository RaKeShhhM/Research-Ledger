"""
cli.py
------
The command-line entry point (kept from Phase 1-2 for local testing).
Run this from the command line:

    python cli.py "Impact of AI on renewable energy forecasting"

It will:
  1. Validate your API keys are set
  2. Run the full research pipeline
  3. Save the resulting markdown report to reports/<timestamp>.md
"""

import sys
from datetime import datetime
from pathlib import Path

from src.config import validate_config
from src.pipeline import run_pipeline


def main():
    if len(sys.argv) < 2:
        print('Usage: python main.py "your research topic here"')
        sys.exit(1)

    topic = sys.argv[1]

    # Fail fast with a clear message if keys aren't set up
    validate_config()

    report = run_pipeline(topic)

    # Save to reports/ with a timestamped filename
    reports_dir = Path("reports")
    reports_dir.mkdir(exist_ok=True)

    filename = reports_dir / f"{datetime.now().strftime('%Y%m%d_%H%M%S')}.md"
    filename.write_text(report, encoding="utf-8")

    print(f"\n✅ Report saved to: {filename}\n")
    print("--- PREVIEW ---\n")
    print(report[:800] + ("..." if len(report) > 800 else ""))


if __name__ == "__main__":
    main()
