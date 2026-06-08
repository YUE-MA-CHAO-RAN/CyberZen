from pathlib import Path

from fontTools.ttLib import TTFont


def to_woff2(src: Path, dst: Path) -> None:
    font = TTFont(str(src), recalcBBoxes=False, recalcTimestamp=False)
    font.flavor = "woff2"
    dst.parent.mkdir(parents=True, exist_ok=True)
    font.save(str(dst))


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    fonts_dir = root / "static" / "fonts"

    pairs = [
        (fonts_dir / "NotoSansCJKsc-Regular.otf", fonts_dir / "FlowSans.woff2"),
        (fonts_dir / "NotoSerifCJKsc-Regular.otf", fonts_dir / "FlowSerif.woff2"),
        (fonts_dir / "LXGWWenKai-Regular.ttf", fonts_dir / "FlowHand.woff2"),
    ]

    for src, dst in pairs:
        if not src.exists():
            raise SystemExit(f"missing: {src}")
        to_woff2(src, dst)
        print(f"ok: {src.name} -> {dst.name} ({dst.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

