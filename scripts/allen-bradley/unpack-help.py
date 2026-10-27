"""Unpack locally supplied help ZIPs outside Git, normalizing Windows ZIP paths."""

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--archives', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
manifest = json.loads((args.archives / 'snapshots.json').read_text(encoding='utf-8-sig'))
if isinstance(manifest, dict):
    manifest = [manifest]
for snapshot in manifest:
    version = snapshot['version']
    if not version.startswith('v') or not version[1:].isdigit():
        raise ValueError('Invalid source version')
    archive = args.archives / snapshot['archive']
    if archive.resolve().parent != args.archives.resolve():
        raise ValueError('Archive must be directly inside the archive directory')
    with archive.open('rb') as stream:
        checksum = hashlib.file_digest(stream, 'sha256').hexdigest()
    if checksum != snapshot['sha256'].lower():
        raise ValueError(f'{version}: archive SHA-256 mismatch')
    destination = args.output / version
    if destination.exists():
        raise FileExistsError(f'Refusing to overwrite {destination}')
    with zipfile.ZipFile(archive) as source:
        members = []
        seen = set()
        for member in source.infolist():
            path = PurePosixPath(member.filename.replace('\\', '/'))
            if path.is_absolute() or '..' in path.parts or any(':' in part for part in path.parts):
                raise ValueError(f'Unsafe ZIP path: {member.filename}')
            if str(path) in seen:
                raise ValueError(f'Duplicate ZIP path: {member.filename}')
            seen.add(str(path))
            members.append((member, path))
        destination.mkdir(parents=True)
        for member, path in members:
            target = destination.joinpath(*path.parts)
            if member.is_dir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with source.open(member) as src, target.open('wb') as dst:
                    shutil.copyfileobj(src, dst)
    print(f'{version}: verified {checksum}; extracted {len(members)} archive entries')
