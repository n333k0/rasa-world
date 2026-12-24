# Writes motion/films.json from what is really in motion/out/, so the films page and the hub never show a missing file.
# python3 motion/build-index.py   (run from thrill-city/; needs ffprobe)
import json, os, subprocess, glob
FILMS = [
    # id, name, kind, one line, how it was made, sound note
    ('presale-ad', 'Presale ad', 'Edit', 'Thirteen seconds for paid social, cut on the beat: the drop, tickets landing, the sign striking on, and the Loop flyer with the presale button to finish.',
     'ffmpeg, from The drop, Ticket drop, Power on and the Loop film', 'Own sound: one 124 bpm score written for the cut.'),
    ('power-on', 'Power on', 'Logo film', 'A dead neon sign on a wet lot. A spark rides the hat like a train on its track, the script strikes on after two false starts, CITY follows letter by letter, and the presale button lands.',
     'three.js, postprocessing bloom, sparks and puddle reflections computed per frame', 'Own sound: tube hum, sparks, a strike and a kick.'),
    ('the-drop', 'The drop', 'Ride film', 'You ride the front seat at night: the chain lift clacks up, the train hangs at the top, drops through three neon rings and brakes in front of the sign, with the presale button under it.',
     'three.js, speed worked out from gravity and drag, motion blur, bloom', 'Own sound: chain lift, wind, the rings and the brake.'),
    ('after-hours', 'After hours', '3D scene', 'The station after closing: an empty coaster car on wet concrete, and the sign striking on above it. A short film for Stories and three stills for posters and screens.',
     'Blender 4.5 on this machine: Cycles for the stills, Eevee for the film', 'Own sound: drips, a strike and the tube hum.'),
    ('ticket-drop', 'Ticket drop', 'Physics film', 'Presale tickets start landing at your feet. The camera rises, the pile grows, and the sign strikes on over it with the presale button.',
     'three.js, Rapier rigid-body physics baked at load, bloom', 'Own sound: a tap for every ticket that lands, a strike, then a 124 bpm kick.'),
    ('pick-loop', 'Loop, in motion', 'Approved flyer', 'The Loop flyer the owner picked, switched on: the track lights, the sign strikes, the park follows, then Los Angeles and the button. The last frame is the flyer.',
     'the flyer studio page itself, GSAP for the type, the shared lit-logo shader', 'Own sound: sparks along the track, a strike, then a 124 bpm kick.'),
    ('pick-marq', 'Marquee, in motion', 'Approved flyer', 'The Marquee flyer the owner picked: Los Angeles lands first, the sign comes on under the eclipse, then the presale box.',
     'the flyer studio page itself, GSAP for the type, the shared lit-logo shader', 'Own sound: a whoosh for the headline, a strike, then a 124 bpm kick.'),
]
FMT = {'story': ('9:16', 'Story and Reels'), 'feed': ('4:5', 'Feed'), 'wide': ('16:9', 'Screens and YouTube'), 'square': ('1:1', 'Square')}
def probe(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', f], capture_output=True, text=True)
    j = json.loads(r.stdout); a = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip()
    return j['streams'][0]['width'], j['streams'][0]['height'], float(j['format']['duration']), bool(a)
out = []
for fid, name, kind, line, how, sound in FILMS:
    files = []
    for fmt in ('story', 'feed', 'wide', 'square'):
        f = f'motion/out/{fid}-{fmt}.mp4'
        if not os.path.exists(f): continue
        w, h, d, a = probe(f); poster = f'out/{fid}-{fmt}.jpg'
        files.append({'fmt': fmt, 'ratio': FMT[fmt][0], 'use': FMT[fmt][1], 'file': f'out/{fid}-{fmt}.mp4', 'poster': poster if os.path.exists('motion/' + poster) else '',
                      'w': w, 'h': h, 'dur': round(d, 1), 'mb': round(os.path.getsize(f) / 1048576, 1), 'audio': a})
    stills = [{'file': s[len('motion/'):], 'w': 0} for s in sorted(glob.glob(f'motion/out/{fid}-*.jpg')) if not os.path.exists(s[:-4] + '.mp4')]
    if not files and not stills: continue
    live = f'{fid}/' if os.path.exists(f'motion/{fid}/index.html') else ('picks/?only=p-' + fid[5:] if fid.startswith('pick-') else '')
    out.append({'id': fid, 'name': name, 'kind': kind, 'line': line, 'how': how, 'sound': sound if any(x['audio'] for x in files) else ('Silent.' if files else ''), 'live': live, 'files': files, 'stills': stills})
json.dump(out, open('motion/films.json', 'w'), indent=1)
print(len(out), 'films:', ', '.join(f"{x['id']} ({len(x['files'])} videos, {len(x['stills'])} stills)" for x in out))
