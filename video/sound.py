"""Music and effects for the film, made from scratch, mixed under the voice."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve
O = os.environ.get('FILM_OUT', os.path.join(os.path.dirname(__file__), 'out')); SR = 48000
d = json.load(open(f'{O}/cues.json')); B = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timing.json'))); C = {c['id']: c for c in B['cue']}; N = int(d['dur'] * SR); rng = np.random.default_rng(3)
s = lambda i: C[i]['s']
marks = lambda x: [0, *[v for c in x['cue'] for v in (c['s'], c['e'])], x['dur']]
W = lambda t: float(np.interp(t, marks(B), marks(d)))   # from the clock of the scenes to the clock of the voice
music = np.zeros((N, 2)); fx = np.zeros((N, 2))
def add(buf, t, w, gain=1., pan=0.):
    i = int(t * SR); w = w[:max(0, N - i)]
    if i < 0 or not len(w): return
    buf[i:i+len(w), 0] += w * gain * np.cos((pan + 1) * np.pi / 4); buf[i:i+len(w), 1] += w * gain * np.sin((pan + 1) * np.pi / 4)
T = lambda L: np.arange(int(L * SR)) / SR
f = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda x, c: sosfilt(butter(2, c, fs=SR, output='sos'), x)
hp = lambda x, c: sosfilt(butter(2, c, 'high', fs=SR, output='sos'), x)
def pad(m, L):
    t = T(L); e = np.minimum(1, t / .9) * np.minimum(1, (L - t) / 1.1)
    x = sum(np.sin(2*np.pi*f(m)*(1+k)*t + p) + .28*np.sin(4*np.pi*f(m)*(1+k)*t) for k, p in [(-.0018, 0), (.0017, 1.7), (0, .6)])
    return x * e / 3
def pluck(m, L=.9):
    t = T(L); return (np.sin(2*np.pi*f(m)*t) + .35*np.sin(4*np.pi*f(m)*t)*np.exp(-t*9) + .12*np.sin(6*np.pi*f(m)*t)*np.exp(-t*16)) * np.exp(-t*5.2) * np.minimum(1, t/.004)
def bass(m, L): t = T(L); return np.tanh(1.5*np.sin(2*np.pi*f(m)*t)) * np.minimum(1, t/.02) * np.minimum(1, (L-t)/.12)
def kick(): t = T(.32); return np.sin(2*np.pi*(46*t + 26*(1-np.exp(-t*30))/10)) * np.exp(-t*12)
def hat(): t = T(.05); return hp(rng.normal(size=len(t)), 7000) * np.exp(-t*90)
BEAT = 60/96; BAR = 4*BEAT
turn = W(s('c1') - .15)                     # the mood changes from risk to help here
tense = [[45,57,60,64],[41,53,57,60],[45,57,60,64],[40,52,56,59]]
warm = [[48,60,64,67],[43,55,59,62],[45,57,60,64],[41,53,57,60]]
t = 0.; b = 0
while t < turn - .3:
    ch = tense[b % 4]; L = min(BAR, turn - t)
    for m in ch[1:]: add(music, t, pad(m, L + .7), .10, (m % 5 - 2) * .2)
    add(music, t, bass(ch[0] - 12, max(.3, L - .1)), .13)
    for k in range(4):
        if t + k*BEAT < turn - .8: add(music, t + k*BEAT, pluck(ch[1 + k % 3] + 12), .05, .3 * (-1) ** k)
    t += BAR; b += 1
t = turn; b = 0; end = W(s('h2') + .1)
while t < end:
    ch = warm[b % 4]; L = min(BAR, end - t)
    for m in ch[1:]: add(music, t, pad(m, L + .7), .085, (m % 5 - 2) * .2)
    for k in range(8):
        q = t + k*BEAT/2
        if q >= end - .2: break
        add(music, q, pluck([ch[1], ch[2], ch[3], ch[2], ch[1] + 12, ch[3], ch[2] + 12, ch[3]][k]), .085, .45 * (-1) ** k)
        if k % 2 == 1: add(music, q, hat(), .035, .2)
        if k in (0, 4): add(music, q, kick(), .30)
        if k in (0, 3, 6): add(music, q, bass(ch[0] - 12, BEAT * .75), .13)
    t += BAR; b += 1
for m, w in zip([36, 48, 60, 64, 67, 72], range(6)): add(music, end + w*.035, pad(m, d['dur'] - end - .1), .10); add(music, end + w*.05, pluck(m + 12, 2.4), .08)
# Effects follow the times in film.ts.
def whoosh(L=.6, up=True):
    x = rng.normal(size=int(L*SR)); t = T(L); n = 12; out = np.zeros_like(x)
    for i in range(n):
        c = 350 * (7 ** ((i if up else n-1-i) / n)); out += sosfilt(butter(1, [c*.7, c*1.4], 'band', fs=SR, output='sos'), x) * np.exp(-((t/L*n - i - .5)/1.6)**2)
    return out * np.sin(np.pi * t / L)
def pop(m=76): t = T(.16); return np.sin(2*np.pi*f(m)*t*(1+.12*np.exp(-t*50))) * np.exp(-t*28)
def coin(): t = T(.4); return (np.sin(2*np.pi*1976*t) * (t < .06) + np.sin(2*np.pi*2637*t) * (t >= .06)) * np.exp(-t*11)
def thud(): t = T(.9); return np.sin(2*np.pi*(38*t + 4*(1-np.exp(-t*14)))) * np.exp(-t*4.5) + lp(rng.normal(size=len(t)), 300) * np.exp(-t*12)
def click(): t = T(.03); return hp(rng.normal(size=len(t)), 2500) * np.exp(-t*220)
def low(): t = T(1.6); return (np.sin(2*np.pi*55*t) + .7*np.sin(2*np.pi*58.3*t) + .4*np.sin(2*np.pi*110*t)) * np.minimum(1, t/.02) * np.exp(-t*2)
def good(): return np.concatenate([pluck(76, .11), pluck(83, .7)])
def fxat(t, *rest): add(fx, W(t), *rest)
for i in range(9): fxat(1.1 + i*.36 + .83, coin(), .035)
fxat(s('b1') + .4, whoosh(1.0), .55, .3); fxat(s('b2') + .35, low(), .34); fxat(s('b2') + .35, thud(), .5)
fxat(s('b3') - .4, whoosh(.65), .6); fxat(s('c1') - .25, whoosh(.8, False), .45)
for i in range(42): fxat(s('c2') + .2 + i*1.9/42, click(), .05 + .03*rng.random(), .1)
fxat(s('c2') + 2.75, click(), .3); fxat(s('c2') + 2.76, pop(64), .16)
for w, m in [(.5, 72), (2.1, 74), (2.7, 79)]: fxat(s('c3') + w, pop(m), .16)
fxat(s('c4') + .1, thud(), .32); fxat(s('c4') + .75, pop(67), .14)
for k in (.6, .85, 1.1): fxat(s('d2') + k, pop(72 + int(k*8)), .13)
fxat(s('d2') + 2.1, good(), .12, -.2); fxat(s('d2') + 2.45, good(), .12); fxat(s('d4') - .3, whoosh(.7), .3, .4); fxat(s('d4') + .7, thud(), .5); fxat(s('d4') + .8, good(), .1)
for i in range(4): fxat(s('k1') + .2 + i*.28, pop([67, 71, 74, 79][i]), .15, i*.3 - .45)
for c in ('e1', 'm1', 'o1', 'w1'): fxat(s(c) - .2, whoosh(.55), .35)
fxat(s('e2') + .1 + 3*.55, good(), .13, -.2); fxat(s('e3') + .75, low(), .26, .4); fxat(s('e3') + 1.0, whoosh(.7), .32, .5); fxat(s('e3') + 1.75, good(), .15, .4)
for i in range(5): fxat(s('m1') + .9 + i*.95 + 1.6, pop(76), .10, .2)
fxat(s('m2') + 1.15, whoosh(.5), .2, .3); fxat(s('m2') + 1.9, good(), .14, .4)
for i, w in enumerate((1.9, 3.1, 4.2)): fxat(s('o1') + w, pluck([67, 71, 76][i]), .15, i*.4 - .4)
for i in range(4): fxat(s('o2') + .7 + i*.28, pop(72), .08, .2)
fxat(s('o2') + 2.0, good(), .12)
for i in range(3): fxat(s('w1') + 1.7 + i*.55, good(), .10, .4)
fxat(s('w2') + .45, whoosh(.35), .3); fxat(s('w2') + 1.4, good(), .13)
for i in range(4): fxat(s('p1') + i*.22, pop(69 + 2*i), .11, i*.3 - .45)
fxat(s('p1') + 2.1, thud(), .35); fxat(s('p1') + 2.15, coin(), .06)
for i in range(3): fxat(s('p2') + .05 + i*.15, pop(72 + 2*i), .12, i*.4 - .4)
for i in range(7): fxat(s('p3') + .3 + i*.19, pop([67, 69, 71, 72, 74, 76, 79][i]), .13, i*.13 - .4)
fxat(s('p3') + 2.35, thud(), .35); fxat(s('p3') + 2.4, good(), .16)
for c in ('m3', 'e3', 'o2', 'w2'): fxat(s(c) + {'m3': 0, 'e3': 2.2, 'o2': 1.75, 'w2': 1.55}[c], pop(84), .08)
for i, g in enumerate(('g2', 'g3', 'g4', 'g5')): fxat(s(g) - .05, thud(), .18, i*.3 - .45); fxat(s(g) + .05, pluck([60, 64, 67, 72][i] + 12), .13, i*.3 - .45)
fxat(s('g6') - .1, whoosh(.5), .3); fxat(s('h2') - .1, whoosh(.7), .4); fxat(s('h2') + .75, good(), .13)
ir = rng.normal(size=(int(1.6*SR), 2)) * np.exp(-T(1.6)*3.6)[:, None]; ir = np.stack([lp(ir[:, i], 4200) for i in (0, 1)], 1); ir /= np.sqrt((ir**2).sum(0))
wet = lambda x, a: x + a * np.stack([fftconvolve(x[:, i], ir[:, i])[:N] for i in (0, 1)], 1)
v, vr = sf.read(f'{O}/voice.wav'); v = resample_poly(v, SR // vr, 1)[:N]; v = np.pad(v, (0, N - len(v))); v = hp(v, 75); v /= np.abs(v).max()
env = lp((np.abs(v) > .02).astype(float), 3.0); duck = 1 - .5 * np.clip(env * 1.3, 0, 1)
bed = wet(music, .35) * duck[:, None] * .30 + wet(fx, .18) * .42
x = bed + v[:, None] * .80
fade = np.ones(N); k = int(1.2*SR); fade[-k:] = np.linspace(1, 0, k) ** 1.5; x *= fade[:, None]
x = np.tanh(x * 1.05) ; x *= .89 / np.abs(x).max(); sf.write(f'{O}/mix.wav', x, SR)
r = lambda y: 20*np.log10(np.sqrt((y[np.abs(v) > .02]**2).mean()))
print('voice is', round(r(v*.8) - r(bed[:, 0]), 1), 'dB above the music and effects')
