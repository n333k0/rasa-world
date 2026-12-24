# Writes motion/films.json from what is really in motion/out/, so the films page and the hub never show a missing file.
# python3 motion/build-index.py   (run from thrill-city/; needs ffprobe)
import json, os, subprocess, glob
FILMS = [
    # id, name, kind, one line, how it was made, sound note
    ('rush', 'Rush', 'Picture film', 'Fifteen seconds cut on a 124 bpm house beat: eighteen campaign pictures, whip cuts, zoom punches on the kick, four commands, a break where the kick drops out, then the logo and the presale button. This cut has no strobe passage.',
     'the campaign pictures, a WebGL shader for blur, colour split and flashes, type on its own canvas', 'Own sound: house groove at 124 bpm written in code, with a break and two drops.'),
    ('eclipse', 'Eclipse', 'Picture film', 'The eclipse picture in two layers with real parallax: the ring breathes, a train crosses the near track, the camera falls into the eclipse and the logo strikes on inside the ring.',
     'one campaign picture cut into layers in code, WebGL light and embers', 'Own sound: sub pulses, then the 124 bpm groove and a drop.'),
    ('prism', 'Prism', 'Picture film', 'The prism rider: rays sweep from behind her, the picture splits into its colours on every stab, the push speeds up into a white flash and cuts to the logo.',
     'one campaign picture, WebGL rays and colour split', 'Own sound: stabs, the 124 bpm groove and a drop.'),
    ('bubble', 'Bubble', '3D scene', 'A lit park inside a soap bubble over a violet ocean. The camera pushes in to the rides, the bubble bursts on the drop and the logo comes on over the night sea.',
     'three.js: our own geometry, a thin-film shader for the bubble, bloom. Also a live scene in the 3D lab', 'Own sound: 124 bpm groove, a riser and a drop.'),
    ('speaker', 'Speaker', '3D scene', 'A tower of speakers pumping on the kick with a track spiralling up it. You ride behind the train, the lasers cross, and the logo lands on the drop.',
     'three.js: our own geometry, cones driven by the kick, volumetric-style smoke, bloom. Also a live scene in the 3D lab', 'Own sound: 124 bpm groove, a break and a drop.'),
    ('wheel', 'Record wheel', '3D scene', 'It opens close on the grooves of a teal record. The camera pulls back: the record is the disc of a ferris wheel, the tone arm is a crane, and an aurora hangs over it.',
     'three.js: our own geometry, a groove shader, aurora ribbons, bloom. Also a live scene in the 3D lab', 'Own sound: 124 bpm groove and a drop.'),
    ('snake', 'Infinity snake', '3D scene', 'A cherry train rides a figure-eight track covered in emerald scales. The camera follows through both crossings, pulls out, and the eight turns on its side above the logo.',
     'three.js: our own geometry, an iridescent scale shader, bloom. Also a live scene in the 3D lab', 'Own sound: 124 bpm groove and a drop.'),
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
    live = f'{fid}/' if os.path.exists(f'motion/{fid}/index.html') else f'../lab/{fid}/' if os.path.exists(f'lab/{fid}/index.html') else ('picks/?only=p-' + fid[5:] if fid.startswith('pick-') else '')
    out.append({'id': fid, 'name': name, 'kind': kind, 'line': line, 'how': how, 'sound': sound if any(x['audio'] for x in files) else ('Silent.' if files else ''), 'live': live, 'files': files, 'stills': stills})
json.dump(out, open('motion/films.json', 'w'), indent=1)
print(len(out), 'films:', ', '.join(f"{x['id']} ({len(x['files'])} videos, {len(x['stills'])} stills)" for x in out))
