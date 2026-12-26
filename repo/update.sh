#!/bin/bash
dpkg-scanpackages -m debs > Packages
python extract_icons.py
rm -f Packages.bz2
rm -f Packages.gz
bzip2 -k Packages
gzip -k Packages