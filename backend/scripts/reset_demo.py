from __future__ import annotations

import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from scripts.seed_demo import seed_database


if __name__ == "__main__":
    result = seed_database(reset=True)
    print("ATHAR AI demo database cleanly reset and re-seeded:")
    print(json.dumps(result, indent=2))
