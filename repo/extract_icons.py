import io
import os
import re
import lzma
import tarfile
import urllib.parse
import urllib.request

os.makedirs("icons", exist_ok=True)
blocks = open("Packages", "r", encoding="utf-8", errors="ignore").read().strip().split("\n\n")

for block in blocks:
    pkg = dict(re.findall(r"^([^:\s]+):\s*(.+)$", block, re.M))
    pkg_id = pkg.get("Package", "").strip()
    icon = pkg.get("Icon", "").strip()
    deb_path = pkg.get("Filename", "").strip()

    if not icon or not pkg_id:
        continue

    out_path = f"icons/{pkg_id}.png"

    if icon.startswith(("http://", "https://")):
        try:
            req = urllib.request.Request(icon, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=10) as resp, open(out_path, "wb") as out:
                out.write(resp.read())
            print(f"Downloaded icon for {pkg_id}")
        except Exception as e:
            print(f"Failed to download icon for {pkg_id}: {e}")

    elif icon.startswith("file://") and os.path.exists(deb_path):
        target_path = urllib.parse.unquote(icon.replace("file://", "")).lstrip("/")
        base, ext = os.path.splitext(target_path)
        candidates = [target_path, f"{base}@2x{ext}", f"{base}@3x{ext}"]

        with open(deb_path, "rb") as f:
            if f.read(8) != b"!<arch>\n":
                continue

            while True:
                header = f.read(60)
                if len(header) < 60:
                    break

                name = header[:16].decode("utf-8", "ignore").strip().rstrip("/")
                size = int(header[48:58].decode("utf-8").strip())
                data = f.read(size)
                if size % 2 == 1:
                    f.read(1)  # ar padding byte

                if name.startswith("data.tar"):
                    if name.endswith(".lzma"):
                        tar_stream = io.BytesIO(lzma.decompress(data, format=lzma.FORMAT_ALONE))
                    else:
                        tar_stream = io.BytesIO(data)

                    with tarfile.open(fileobj=tar_stream, mode="r:*") as tar:
                        extracted = None
                        for path in candidates:
                            for prefix in ("./", ""):
                                try:
                                    extracted = tar.extractfile(prefix + path)
                                    if extracted:
                                        break
                                except KeyError:
                                    pass
                            if extracted:
                                break

                        if extracted:
                            with open(out_path, "wb") as out:
                                out.write(extracted.read())
                            print(f"Extracted icon for {pkg_id}")
                    break
