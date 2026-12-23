python dpkg-scanpackages.py -m -o Packages debs
rm Packages.bz2
python -c "import bz2, pathlib; pathlib.Path('Packages.bz2').write_bytes(bz2.compress(pathlib.Path('Packages').read_bytes()))"