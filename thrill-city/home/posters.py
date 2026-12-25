# Card pictures for the new films on the Everything page: one frame from the middle of each film (the scene, not the end card).
#   python3 home/posters.py     (from thrill-city/; needs ffmpeg; skips films that are not rendered yet)
import os, subprocess
T = {'rush': 5.6, 'eclipse': 3.3, 'prism': 3.0, 'bubble': 2.6, 'speaker': 0.7, 'wheel': 5.0, 'snake': 3.2}
for n, t in T.items():
    src = f'motion/out/{n}-story.mp4'
    if not os.path.exists(src): print('not rendered yet:', n); continue
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(t), '-i', src, '-frames:v', '1', '-vf', 'scale=540:960', '-q:v', '4', f'home/shots/f-{n}.jpg'], check=True)
    print('ok', n)
