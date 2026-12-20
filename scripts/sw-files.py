"""Refresh the file list and version in sw.js. Run from the repo root: python3 scripts/sw-files.py [version-suffix]"""
import glob, re, sys, datetime
files = ['./', './index.html', './manifest.webmanifest']
files += ['./' + p for p in sorted(glob.glob('app/**/*.*', recursive=True))]
files += ['./' + p for p in sorted(glob.glob('icons/*'))]
files += ['./' + p for p in sorted(glob.glob('fonts/*.woff2'))]
s = open('sw.js').read()
s = re.sub(r"const FILES = \[.*?\];", "const FILES = [" + ', '.join(f"'{f}'" for f in files) + "];", s, flags=re.S)
ver = datetime.date.today().isoformat() + (sys.argv[1] if len(sys.argv) > 1 else 'a')
s = re.sub(r"const VERSION = '[^']*';", f"const VERSION = 'cipher-{ver}';", s)
open('sw.js', 'w').write(s)
print(len(files), 'files,', ver)
