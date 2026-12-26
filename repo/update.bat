@echo off
python dpkg-scanpackages.py -m -o Packages debs
python extract_icons.py
del /f /q Packages.bz2 Packages.gz 2>nul
python -c "import bz2, pathlib; pathlib.Path('Packages.bz2').write_bytes(bz2.compress(pathlib.Path('Packages').read_bytes()))"
python -c "import gzip, pathlib; pathlib.Path('Packages.gz').write_bytes(gzip.compress(pathlib.Path('Packages').read_bytes()))"
