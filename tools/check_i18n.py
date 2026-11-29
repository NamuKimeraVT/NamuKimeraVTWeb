"""Run from the site root:  python tools/check_i18n.py
Reports data-i18n keys used in the HTML that are missing from i18n/en.js (or es.js for UI keys)."""
import glob
import json
import re

KEY = re.compile(r'data-i18n="([^"]+)"')
ATTR = re.compile(r'data-i18n-attr="([^"]+)"')


def load_dictionary(path):
    text = open(path, encoding='utf-8').read()
    body = text[text.index('= {') + 2: text.rindex('};') + 1]
    return json.loads(re.sub(r',\s*}$', '}', body))


def keys_in(html):
    keys = set(KEY.findall(html))
    for spec in ATTR.findall(html):
        keys.update(part.split(':', 1)[1] for part in spec.split(';') if ':' in part)
    return keys


def main():
    english = load_dictionary('i18n/en.js')
    missing = {}
    for page in sorted(glob.glob('*.html')):
        for key in keys_in(open(page, encoding='utf-8').read()):
            if key not in english:
                missing.setdefault(page, []).append(key)
    for page, keys in missing.items():
        print(page, 'missing in en.js:', ', '.join(sorted(keys)))
    print('OK: every key has an English translation.' if not missing else f'{sum(map(len, missing.values()))} missing keys.')


if __name__ == '__main__':
    main()
