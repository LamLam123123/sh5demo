import os
import glob
import re

html_files = glob.glob('*.html')

for filepath in html_files:
    if filepath == 'event.html':
        continue
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    pattern = r'(<a\s+href="clan\.html"[^>]*>Clan</a>)'
    
    if 'href="event.html"' in content:
        continue

    if re.search(pattern, content):
        new_content = re.sub(pattern, r'\1\n        <a href="event.html" id="link-event">Sự kiện</a>', content)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
