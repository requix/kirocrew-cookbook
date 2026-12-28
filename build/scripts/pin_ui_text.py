"""Pin the dashboard's own English UI text the cookbook quotes (tab names and descriptions).

The Dashboard map shows each Customize tab with the one-line description the
dashboard itself shows. Those strings live in the dashboard's translation
files, which the UI index does not carry, so this copies the few the cookbook
needs from the installed KiroCrew, or from a source checkout.

    python3 pin_ui_text.py                        # from the installed kirocrew
    python3 pin_ui_text.py /path/to/KiroCrew      # from a source checkout

Writes ../data/ui-text.json with the build's commit, so you know which
build the words came from.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "ui-text.json"
# Keys the cookbook uses. Anything else in the catalog is left out.
WANT = re.compile(
    r"^(pages\.capabilitiesPage\.\w+_(label|description)"
    r"|pages\.capabilitiesPage\.group_\w+"
    r"|settings\.tabs\.[\w-]+\.(label|description)"
    r"|privacyDisclosure\.settings(Label|Description)"
    r"|components\.chatInput\.optimize_prompt)$"
)


def flatten(d: dict, prefix: str = "") -> dict[str, str]:
    out: dict[str, str] = {}
    for k, v in d.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, key))
        elif isinstance(v, str):
            out[key] = v
    return out


# The built dashboard keeps its English strings as object literals in these bundles:
# {key:`text`,nested:{...},big:JSON.parse(`{...}`)}
BUNDLES = ("first-load-shared-*.js", "en-rest-*.js")
JS_KEY = re.compile(r'([A-Za-z_$][\w$]*|"[^"]*"|\d+):')
JS_STR = re.compile(r"""`((?:[^`\\]|\\.)*)`|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'""", re.S)
JS_ESC = re.compile(r"\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|(.))", re.S)


def unescape(text: str) -> str:
    def one(m: re.Match) -> str:
        code = m[1] or m[2] or m[3]
        return chr(int(code, 16)) if code else {"n": "\n", "t": "\t", "r": "\r"}.get(m[4], m[4])
    return JS_ESC.sub(one, text)


def js_string(src: str, i: int) -> tuple[str, int]:
    m = JS_STR.match(src, i)
    if not m:
        raise ValueError(f"no string at {i}")
    return unescape(next(g for g in m.groups() if g is not None)), m.end()


def js_object(src: str, i: int) -> tuple[dict, int]:
    """Read a literal that holds only strings and nested objects; ValueError on anything else."""
    out: dict = {}
    i += 1
    while src[i] != "}":
        m = JS_KEY.match(src, i)
        if not m:
            raise ValueError(f"no key at {i}")
        i = m.end()
        if src[i] == "{":
            value, i = js_object(src, i)
        elif src.startswith("JSON.parse(", i):
            text, i = js_string(src, i + len("JSON.parse("))
            value, i = json.loads(text), i + 1
        else:
            value, i = js_string(src, i)
        out[m[1].strip('"')] = value
        if src[i] == ",":
            i += 1
        elif src[i] != "}":
            raise ValueError(f"unexpected {src[i]!r} at {i}")
    return out, i + 1


def from_install() -> tuple[dict[str, str], str]:
    exe = shutil.which("kirocrew")
    if not exe:
        sys.exit("kirocrew is not on PATH; pass a source checkout instead")
    prefix = Path(exe).resolve().parent.parent
    dists = sorted(prefix.glob("lib/python3*/site-packages/kiro_crew/static/dist"))
    if not dists:
        sys.exit(f"no built dashboard under {prefix}")
    strings: dict[str, str] = {}
    for pattern in BUNDLES:
        for path in sorted((dists[0] / "assets").glob(pattern)):
            src = path.read_text(encoding="utf-8")
            for m in re.finditer(r"[(,=]\{[A-Za-z]\w*:\{", src):   # catalogs are split; other literals fail to parse
                try:
                    strings.update(flatten(js_object(src, m.start() + 1)[0]))
                except (ValueError, IndexError):
                    continue
    build = json.loads((dists[0] / "build-id.json").read_text(encoding="utf-8"))["buildId"]
    return strings, build.rsplit("-", 1)[-1]


def from_checkout(repo: Path) -> tuple[dict[str, str], str]:
    locales = repo / "website" / "src" / "i18n" / "locales"
    strings: dict[str, str] = {}
    # en.manual.json is the hand-written base; en.json (generated) wins where both define a key.
    for name in ("en.manual.json", "en.json"):
        path = locales / name
        if path.exists():
            strings.update(flatten(json.loads(path.read_text(encoding="utf-8"))))
    commit = subprocess.run(["git", "-C", str(repo), "rev-parse", "--short", "HEAD"],
                            capture_output=True, text=True).stdout.strip()
    return strings, commit


def main() -> None:
    if len(sys.argv) > 2:
        sys.exit(__doc__)
    if len(sys.argv) == 2:
        strings, commit = from_checkout(Path(sys.argv[1]).expanduser().resolve())
    else:
        strings, commit = from_install()
    picked = {k: v for k, v in sorted(strings.items()) if WANT.match(k)}
    if not picked:
        sys.exit("no matching strings found")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"source_commit": commit, "strings": picked}, ensure_ascii=False, indent=1) + "\n",
                   encoding="utf-8")
    print(f"Pinned {len(picked)} strings from KiroCrew {commit} into {OUT}")


if __name__ == "__main__":
    main()
