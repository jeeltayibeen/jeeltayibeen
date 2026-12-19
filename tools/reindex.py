"""Build a local broadcast timetable. Requires ffprobe and Python 3.10+."""
import json
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
folders = ("spacetoon", "mbc3", "Arteenz", "spacepower")
catalogue = []
grid = {"epoch": 1704067200000, "channels": {}}
for folder in folders:
    channel = folder.lower()
    entries = grid["channels"][channel] = []
    local = []
    files = [p for p in (root/folder).iterdir() if p.is_file() and not p.is_symlink()
             and p.stem.isdecimal() and p.suffix in (".mp4", ".webm", ".m4v", ".mov")]
    for path in sorted(files, key=lambda p: int(p.stem)):
        seconds = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                           "-of", "csv=p=0", str(path)], text=True)
        record = {"key": path.relative_to(root).as_posix(), "size": path.stat().st_size}
        entries.append({**record, "ms": round(float(seconds)*1000)})
        local.append({**record, "channel": channel})
    catalogue.extend(local)
    (root/"data"/f"local-{channel}.json").write_text(json.dumps({"videos": local}, indent=2), "utf8")
(root/"data/catalogue.json").write_text(json.dumps({"videos": catalogue}, indent=2), "utf8")
(root/"runtime/tv-live-grid.json").write_text(json.dumps(grid, indent=2), "utf8")
print(f"{len(catalogue)} videos indexed.")
