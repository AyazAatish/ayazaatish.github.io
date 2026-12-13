"""
Pydroid 3 / Android Sync Script — Game Accounts Marketplace (Ayaz Aatish)
Converts a downloaded `ayaz-marketplace-backup-*.json` into real image files
inside `images/profile/`, `images/covers/<game>/`, `images/accounts/<game>/`,
and `images/currency/<game>/`, and updates `js/data.js`.
Uses only Python built-in modules (no pip install required).
"""

import base64
import glob
import json
import os
import re

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SEARCH_DIRS = [
    BASE_DIR,
    "/storage/emulated/0/Download",
    "/sdcard/Download",
    os.path.expanduser("~/Downloads"),
]


def find_latest_backup():
    candidates = []
    for folder in SEARCH_DIRS:
        if os.path.isdir(folder):
            candidates.extend(glob.glob(os.path.join(folder, "ayaz-marketplace-backup*.json")))
    if not candidates:
        return None
    candidates.sort(key=os.path.getmtime, reverse=True)
    return candidates[0]


def save_data_url(data_url, out_path_no_ext):
    match = re.match(r"^data:image/([a-zA-Z0-9+.-]+);base64,(.+)$", data_url, re.DOTALL)
    if not match:
        return None
    ext = match.group(1).lower()
    if ext == "jpeg":
        ext = "jpg"
    elif ext == "svg+xml":
        ext = "svg"
    raw = base64.b64decode(match.group(2))
    out_path = f"{out_path_no_ext}.{ext}"
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(raw)
    return os.path.relpath(out_path, BASE_DIR).replace("\\", "/")


def main():
    backup_path = find_latest_backup()
    if not backup_path:
        print("No 'ayaz-marketplace-backup*.json' found in Downloads or project folder.")
        manual = input("Paste full path to backup JSON (or press Enter to exit): ").strip()
        if not manual or not os.path.isfile(manual):
            print("Cancelled.")
            return
        backup_path = manual

    print(f"Reading backup: {backup_path}")
    with open(backup_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    saved_images = 0

    settings = data.get("settings", {})
    prof_pic = settings.get("profilePic", "")
    if isinstance(prof_pic, str) and prof_pic.startswith("data:image/"):
        rel = save_data_url(prof_pic, os.path.join(BASE_DIR, "images", "profile", "profile"))
        if rel:
            settings["profilePic"] = rel
            saved_images += 1

    for game in data.get("games", []):
        gid = re.sub(r"[^a-zA-Z0-9_-]", "-", game.get("id", "game"))
        cover = game.get("cover", "")
        if isinstance(cover, str) and cover.startswith("data:image/"):
            rel = save_data_url(cover, os.path.join(BASE_DIR, "images", "covers", gid, "cover"))
            if rel:
                game["cover"] = rel
                saved_images += 1

    for acc in data.get("accounts", []):
        gid = re.sub(r"[^a-zA-Z0-9_-]", "-", acc.get("gameId", "other"))
        aid = re.sub(r"[^a-zA-Z0-9_-]", "-", acc.get("id", "acc"))
        new_imgs = []
        for idx, img in enumerate(acc.get("images", []), start=1):
            if isinstance(img, str) and img.startswith("data:image/"):
                rel = save_data_url(img, os.path.join(BASE_DIR, "images", "accounts", gid, f"{aid}-{idx}"))
                if rel:
                    new_imgs.append(rel)
                    saved_images += 1
            elif img:
                new_imgs.append(img)
        acc["images"] = new_imgs

    for pack in data.get("currencyPacks", []):
        gid = re.sub(r"[^a-zA-Z0-9_-]", "-", pack.get("gameId", "other"))
        pid = re.sub(r"[^a-zA-Z0-9_-]", "-", pack.get("id", "pack"))
        img = pack.get("image", "")
        if isinstance(img, str) and img.startswith("data:image/"):
            rel = save_data_url(img, os.path.join(BASE_DIR, "images", "currency", gid, pid))
            if rel:
                pack["image"] = rel
                saved_images += 1

    data_js_path = os.path.join(BASE_DIR, "js", "data.js")
    os.makedirs(os.path.dirname(data_js_path), exist_ok=True)

    covers_map = {g["id"]: g["cover"] for g in data.get("games", []) if "id" in g and "cover" in g}
    js_content = (
        f"const DEFAULT_COVERS = {json.dumps(covers_map, indent=2)};\n\n"
        f"function getDefaultState() {{\n"
        f"  return {json.dumps(data, indent=2)};\n"
        f"}}\n"
    )

    with open(data_js_path, "w", encoding="utf-8") as f:
        f.write(js_content)

    print(f"Done! Saved {saved_images} image(s) to images/ folders and updated js/data.js.")
    print("You can now upload/push the project folder to GitHub Pages.")


if __name__ == "__main__":
    main()
