"""Create offline 'next up' stills from the local channel files with FFmpeg."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import shutil
import subprocess

ROOT = Path(__file__).resolve().parent.parent
CHANNELS = ("spacetoon", "mbc3", "Arteenz", "spacepower")
VIDEO_NAME = re.compile(r"\d+\.(mp4|webm|mov|m4v)")


def make_preview(source):
    target = ROOT / "runtime" / "previews" / source.relative_to(ROOT).with_suffix(source.suffix + ".jpg")
    if target.exists() and target.stat().st_mtime_ns >= source.stat().st_mtime_ns:
        return True
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(".tmp.jpg")
    try:
        # A frame a few seconds in avoids most black opening frames. Short
        # interstitials can use the first available frame.
        for offset in ("8", "1", "0"):
            result = subprocess.run(
                ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                 "-ss", offset, "-threads", "2", "-i", str(source), "-map", "0:v:0",
                 "-vf", "scale=320:240:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
                 "-frames:v", "1", "-q:v", "4", str(temporary)],
                capture_output=True, timeout=30, check=False,
            )
            if result.returncode == 0 and temporary.is_file() and temporary.stat().st_size:
                temporary.replace(target)
                return True
            temporary.unlink(missing_ok=True)
    except subprocess.TimeoutExpired:
        pass
    finally:
        temporary.unlink(missing_ok=True)
    return False


def main():
    if not shutil.which("ffmpeg"):
        raise SystemExit("FFmpeg is required to generate stills.")
    sources = [path for channel in CHANNELS for path in (ROOT / channel).iterdir()
               if path.is_file() and not path.is_symlink() and VIDEO_NAME.fullmatch(path.name)]
    with ThreadPoolExecutor(max_workers=3) as pool:
        outcomes = list(pool.map(make_preview, sources))
    failed = [str(path.relative_to(ROOT)) for path, done in zip(sources, outcomes) if not done]
    print(f"Previews ready: {len(sources) - len(failed)}/{len(sources)}")
    if failed:
        print("Could not create previews for: " + ", ".join(failed))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
