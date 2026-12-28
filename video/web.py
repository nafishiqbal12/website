"""Writes the captions file."""
import json, os
O = os.environ.get('FILM_OUT', os.path.join(os.path.dirname(__file__), 'out')); P = os.path.join(os.path.dirname(__file__), '../public/film')
d = json.load(open(f'{O}/cues.json'))['cue']; f = lambda t: '%02d:%06.3f' % (t // 60, t % 60)
open(f'{P}/captions.vtt', 'w').write('WEBVTT\n\n' + '\n'.join(f"{f(c['s'])} --> {f(max(c['e'], c['s'] + 1))}\n{c['text']}\n" for c in d))
