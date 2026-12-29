#!/usr/bin/env python3
"""Read-only production/staging checks. Usage: python3 scripts/seo-smoke.py https://loto-tracker.fr"""
import sys, urllib.request, re, json, xml.etree.ElementTree as ET
from html.parser import HTMLParser
base = (sys.argv[1] if len(sys.argv)>1 else 'http://localhost:5500').rstrip('/')
class Page(HTMLParser):
    def __init__(self): super().__init__(); self.h1=False; self.headings=[]; self.capture=False; self.ld=[]; self.buf=''; self.canonical=[]; self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='h1': self.h1=True
        if tag=='script' and a.get('type')=='application/ld+json': self.capture=True; self.buf=''
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a.get('href'))
        if tag=='a': self.links.append(a.get('href',''))
    def handle_data(self,data):
        if self.h1: self.headings.append(data)
        if self.capture: self.buf+=data
    def handle_endtag(self,tag):
        if tag=='h1': self.h1=False
        if tag=='script' and self.capture: self.ld.append(json.loads(self.buf)); self.capture=False
def get(path):
    with urllib.request.urlopen(base+path, timeout=30) as resp:
        assert resp.status==200, path
        return resp.read().decode('utf-8')
def page(path):
    html=get(path); p=Page(); p.feed(html)
    assert ''.join(p.headings).strip(), f'H1 empty: {path}'
    assert len(p.canonical)==1, f'Canonical missing/duplicate: {path}'
    assert p.ld, f'JSON-LD missing: {path}'
    assert 'EventCompleted' not in html, f'Invalid schema status: {path}'
    print('PASS', path, p.canonical[0])
    return p
latest=page('/dernier-tirage')
home=page('/')
assert any('/dernier-tirage' in x for x in home.links), 'No crawlable latest draw link'
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
tree=ET.fromstring(get('/sitemap-tirages.xml'))
locations=[x.text for x in tree.findall('s:url/s:loc',ns)]
assert locations and len(locations)==len(set(locations)), 'Sitemap empty or duplicate'
assert all(re.search(r'/tirage/\d{4}-\d{2}-\d{2}$',x) for x in locations)
date=locations[0].rsplit('/',1)[1]
page('/tirage/'+date)
assert ET.fromstring(get('/resultats.xml')).tag=='rss'
assert 'Sitemap:' in get('/robots.txt')
assert 'Loto Tracker' in get('/llms.txt')
print('PASS sitemap',len(locations),'canonical results; RSS; robots; llms.txt')
