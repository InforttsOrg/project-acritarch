#!/usr/bin/env python3
"""Export Acritarch registry, OpenAPI specs, and markdown docs into Wrangler KV bulk JSON."""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from registry import SERVICES, get_all_services, get_service_spec
from parser import get_project_markdown, scan_all_projects

entries = [
    {"key": "services:list", "value": json.dumps(get_all_services())},
    {"key": "services:map", "value": json.dumps(SERVICES)},
    {"key": "projects:list", "value": json.dumps(scan_all_projects())},
]

for sid in SERVICES:
    spec = get_service_spec(sid)
    if spec:
        entries.append({"key": f"spec:{sid}", "value": json.dumps(spec)})
    docs = get_project_markdown(sid)
    if docs:
        entries.append({"key": f"docs:{sid}", "value": json.dumps(docs)})

print(json.dumps(entries))
