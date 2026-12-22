"""Refresh the file list and version in sw.js, and the preload list in index.html.

Run from the repo root after changing anything the app ships: python3 scripts/sw-files.py
The version is a hash of the files, so phones pick up every change and nothing else.
"""
import glob, hashlib, re

modules = sorted(glob.glob('app/*.js'))
page = open('index.html').read()
links = ''.join(f'<link rel="modulepreload" href="./{p}">\n' for p in modules)
page = re.sub(r'(<!-- modules -->\n).*?(<!-- /modules -->)', lambda m: m[1] + links + m[2], page, flags=re.S)
open('index.html', 'w').write(page)

files = ['index.html', 'manifest.webmanifest']
files += sorted(glob.glob('app/**/*.*', recursive=True)) + sorted(glob.glob('icons/*')) + sorted(glob.glob('fonts/*.woff2'))
s = open('sw.js').read()
s = re.sub(r"const FILES = \[.*?\];", lambda m: "const FILES = [" + ', '.join(f"'./{f}'" for f in files) + "];", s, flags=re.S)

digest = hashlib.sha256(re.sub(r"const VERSION = '[^']*';", '', s).encode())
for f in files:
    digest.update(open(f, 'rb').read())
version = 'cipher-' + digest.hexdigest()[:12]
s = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", s)
open('sw.js', 'w').write(s)
print(len(files), 'files,', version)
