#!/usr/bin/env python3
"""Builds the three campaign emails into email/*.html. Run: python3 tools/email-build.py
Table layout and inline styles so they hold up in Gmail, Apple Mail and Outlook.
Image paths are relative for the preview: swap IMG for the hosted folder before loading into the email platform."""
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'email')
IMG = 'img/'                      # e.g. https://cdn.example.com/thrill-city/email/
LINK = {'presale': '../presale/', 'tickets': '../presale/', 'map': '../map/', 'invite': '../invite/', 'site': '../v4/', 'ig': 'https://www.instagram.com/rasa.us/'}
INK, INK2, CREAM, PINK, TEAL, AMBER, VIOLET = '#07060d', '#110e1c', '#fff4e2', '#ff3f92', '#2fd6e6', '#ffb24a', '#b56bff'
SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif"
SANS = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
MONO = "'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace"

def btn(label, href, bg=CREAM, fg=INK):
    return f'''<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto"><tr><td align="center" bgcolor="{bg}" style="border-radius:999px">
<a href="{href}" style="display:inline-block;padding:17px 30px;font:700 13px/1 {SANS};letter-spacing:.16em;text-transform:uppercase;color:{fg};text-decoration:none;border-radius:999px">{label} &#8599;</a></td></tr></table>'''

def row(html, pad='0 32px'):
    return f'<tr><td style="padding:{pad}">{html}</td></tr>'

def h1(t): return f'<h1 style="margin:0;font:400 44px/1 {SERIF};letter-spacing:-.02em;color:{CREAM};text-align:center">{t}</h1>'
def p(t, size=16, op=.86, align='center'): return f'<p style="margin:0;font:400 {size}px/1.6 {SANS};color:rgba(255,244,226,{op});text-align:{align};text-wrap:balance">{t}</p>'
def mono(t, color='rgba(255,244,226,.6)', align='center'): return f'<p style="margin:0;font:500 11px/1.6 {MONO};letter-spacing:.14em;text-transform:uppercase;color:{color};text-align:{align}">{t}</p>'
def gap(h): return f'<tr><td style="height:{h}px;line-height:{h}px;font-size:0">&nbsp;</td></tr>'
def rule(): return f'<tr><td style="padding:0 32px"><div style="border-top:1px solid rgba(255,244,226,.16);height:0;line-height:0;font-size:0">&nbsp;</div></td></tr>'

def steps(items):
    out = []
    for i, (color, head, body) in enumerate(items):
        out.append(f'''<tr><td style="padding:0 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="56" valign="top" style="font:500 11px/1.9 {MONO};letter-spacing:.14em;color:{color}">0{i + 1}</td>
<td valign="top"><p style="margin:0;font:400 25px/1.1 {SERIF};color:{CREAM}">{head}</p><p style="margin:6px 0 0;font:400 15px/1.55 {SANS};color:rgba(255,244,226,.78);text-wrap:pretty">{body}</p></td></tr></table></td></tr>''')
        if i < len(items) - 1: out += [gap(18), rule(), gap(18)]
    return ''.join(out)

def shell(subject, pre, body):
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>{subject}</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>body{{margin:0;padding:0;background:{INK}}} img{{border:0;display:block;max-width:100%;height:auto}} a{{color:{CREAM}}}
@media (max-width:620px){{ .w{{width:100%!important}} h1{{font-size:38px!important}} }}</style></head>
<body style="margin:0;padding:0;background:{INK}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">{pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{INK}"><tr><td align="center" style="padding:0">
<table role="presentation" class="w" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="{INK}" style="width:600px;max-width:600px">
{body}
{gap(44)}{rule()}{gap(26)}
{row(mono('RASA presents Thrill City &middot; Los Angeles &middot; 21+'))}
{gap(10)}
{row(p(f'<a href="{LINK["ig"]}" style="color:rgba(255,244,226,.7)">@rasa.us</a> &nbsp;&middot;&nbsp; <a href="#" style="color:rgba(255,244,226,.7)">Unsubscribe</a> &nbsp;&middot;&nbsp; <a href="#" style="color:rgba(255,244,226,.7)">View in browser</a>', 12, .6))}
{gap(8)}
{row(p('You are getting this because you signed up for Thrill City presale. RASA, Los Angeles, CA.', 12, .45))}
{gap(40)}
</table></td></tr></table></body></html>'''

def hero(name, alt): return f'<tr><td><img src="{IMG}{name}" width="600" alt="{alt}" style="width:100%;height:auto;display:block"></td></tr>'

E = {}
E['01-on-the-list'] = ('You\'re on the list', 'Presale opens to you first. One email, the moment it does.', ''.join([
    hero('hero-list.jpg', 'Thrill City, Los Angeles'), gap(40),
    row(h1('You\'re on the list')), gap(16),
    row(p('Thrill City is coming back to Los Angeles. You will hear from us before anyone else does.')), gap(34),
    steps([(TEAL, 'Presale opens', 'You get the link first, by email. The lowest price tier is in this window.'),
           (AMBER, 'The lineup drops', 'Three stages of house and techno. You see the names before the public post.'),
           (VIOLET, 'The gates open', 'The park after dark: coasters, music, art, and one more ride before you leave.')]),
    gap(36), row(btn('Bring your crew', LINK['invite'])), gap(14),
    row(mono('Send them an invitation with their name on it')),
]))
E['02-presale-open'] = ('Presale is open', 'Your link is inside. The first tier goes fast.', ''.join([
    hero('hero-open.jpg', 'Hold tight'), gap(40),
    row(h1('Presale is open')), gap(16),
    row(p('You signed up, so you go first. This link works before tickets go on public sale.')), gap(30),
    row(btn('Get presale tickets', LINK['tickets'], PINK, INK)), gap(14),
    row(mono('Presale closes [date] &middot; or when the tier sells out', AMBER)), gap(36), rule(), gap(30),
    steps([(TEAL, 'Presale', 'The lowest price of the campaign. [Price and limit per order].'),
           (AMBER, 'General admission', 'Opens after presale. [Price].'),
           (VIOLET, 'VIP', 'Priority entry, private bars and lounges. [Price and what is included for 2027].')]),
    gap(32), row(p('Los Angeles &middot; May 1, 2027 (tentative) &middot; 21+<br>All sales are final. Tables: reservations@rasa.world', 14, .7)),
]))
E['03-lineup'] = ('The lineup is here', 'Three stages. Every name, A to Z.', ''.join([
    hero('hero-soon.jpg', 'Hands up'), gap(40),
    row(h1('The lineup is here')), gap(16),
    row(p('Three stages, every name below. Presale holders keep their price. Everyone else: tickets are on sale now.')), gap(30),
    f'<tr><td style="padding:0 32px"><img src="{IMG}lineup.jpg" width="536" alt="Thrill City lineup" style="width:100%;height:auto;display:block"></td></tr>', gap(30),
    row(btn('Get tickets', LINK['tickets'])), gap(14),
    row(mono('Plan your night on the park map')), gap(10),
    row(p(f'<a href="{LINK["map"]}" style="color:{TEAL}">Open the map</a>', 14, 1)),
]))

for name, (subject, pre, body) in E.items():
    open(os.path.join(OUT, name + '.html'), 'w').write(shell(subject, pre, body))
    print('wrote', name, '|', subject, '|', pre)
