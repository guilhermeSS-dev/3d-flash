"""Generate WebP delivery assets; never overwrite the user-supplied originals.

Requires Pillow (generation only). npm install/build do not depend on Python.
"""
import hashlib
import json
from pathlib import Path
from PIL import Image, features

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'public/assets'
# PNG artwork keeps high quality; keychain pixels/alpha are lossless.
SOURCES = {
    'images/logo.png': [480, 960],
    'images/pessoa-hero-transparente.png': [640, 960],
    'images/capinha-digital.png': [384, 768],
    'images/capinha-fisica.png': [384, 768],
    'images/iniciante-paisagem.png': [],
    'images/banner-modelagem-horizontal.png': [],
    'images/iniciante-retrato.jpg': [640, 960],
    'images/personalizados.jpg': [640, 960],
    'images/shopee.jpg': [640, 960],
    'images/maker-world.jpg': [640, 960],
    'images/iniciante.png': [],
    'images/modelagem.png': [],
    **{f'keychains/{name}.png': [] for name in [
        'ro-modas', 'brasileira-acai', 'leca-tintas', 'e4kc-motorsport', 'v-motos-racing'
    ]},
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


if not features.check('webp'):
    raise RuntimeError('This Pillow installation does not support WebP')

manifest = []
variants = {}
for source_name, widths in SOURCES.items():
    source = ASSETS / source_name
    original_bytes = source.read_bytes()
    lossless = source_name.startswith('keychains/')
    quality = 88 if source.suffix == '.jpg' else 94
    with Image.open(source) as original:
        candidates = []
        for width in [*filter(lambda value: value < original.width, widths), original.width]:
            full_size = width == original.width
            prepared = original.copy()
            if not full_size:
                prepared = prepared.resize(
                    (width, round(original.height * width / original.width)), Image.Resampling.LANCZOS
                )
            destination = source.with_name(
                source.stem + ('' if full_size else f'-{width}') + '.webp'
            )
            prepared.save(destination, 'WEBP', lossless=lossless, quality=quality, method=6, exact=True)
            with Image.open(destination) as decoded:
                assert decoded.size == prepared.size, destination
                assert decoded.convert('RGBA').getchannel('A').tobytes() == prepared.convert('RGBA').getchannel('A').tobytes(), destination
                if lossless:
                    assert decoded.convert('RGBA').tobytes() == prepared.convert('RGBA').tobytes(), destination
            encoded = destination.read_bytes()
            relative = destination.relative_to(ROOT).as_posix()
            candidates.append(f"{relative.removeprefix('public/')} {width}w")
            manifest.append({
                'source': source.relative_to(ROOT).as_posix(),
                'destination': relative,
                'source_sha256': digest(original_bytes),
                'sha256': digest(encoded),
                'source_bytes': len(original_bytes),
                'bytes': len(encoded),
                'width': prepared.width,
                'height': prepared.height,
                'full_size': full_size,
                'lossless': lossless,
                'quality': quality,
                'alpha_verified_equal': True,
            })
        if widths:
            variants[source.with_suffix('.webp').relative_to(ROOT / 'public').as_posix()] = ', '.join(candidates)
    assert source.read_bytes() == original_bytes, 'An original image was changed'

(ROOT / 'docs/optimized-images-manifest.json').write_text(
    json.dumps({'schema_version': 1, 'assets': manifest}, indent=2) + '\n'
)
(ROOT / 'src/app/core/config/image-variants.generated.json').write_text(
    json.dumps(variants, indent=2) + '\n'
)
full = [item for item in manifest if item['full_size']]
before = sum(item['source_bytes'] for item in full)
after = sum(item['bytes'] for item in full)
print(f'{len(full)} originals preserved; {len(manifest)} WebP files generated')
print(f'Full-size delivery assets: {before:,} -> {after:,} bytes ({1-after/before:.1%} smaller)')
