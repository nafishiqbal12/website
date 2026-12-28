import json,os,sys,numpy as np,soundfile as sf
OUT=os.environ.get('FILM_OUT',os.path.join(os.path.dirname(__file__),'out'));TTS=os.environ.get('KOKORO','/tmp/tts')
from kokoro_onnx import Kokoro
k=Kokoro(TTS+'/kokoro-v1.0.onnx',TTS+'/voices-v1.0.bin')
# id, text on screen, spoken text (if different), pause after
L=[
('a1',"Your customers' money sits inside a smart contract.",None,.35),
('a2',"Think of it as a safe. Somebody holds the key.",None,.5),
('b1',"If one person holds the only key,",None,.05),
('b2',"one stolen key can open everything.",None,1.0),
('b3',"So, do you know who holds yours?",None,1.0),
('c1',"BlockWaveLab shows you.","Block Wave Lab shows you.",.35),
('c2',"Paste your contract address. The scan is free.",None,.9),
('c3',"In seconds, you see who is in control, and whether the code can change.",None,.5),
('c4',"In this example, a single wallet holds the power. That is the risk.",None,.7),
('d1',"We tell you what to fix first.",None,.35),
('d2',"For example, share the control between three people.",None,.7),
('d4',"Then one stolen key is not enough.",None,1.1),
('k1',"After that, we can help you in four ways.",None,.9),
('e1',"One: Build. We make your updates safe.",None,.4),
('e2',"Every new version is tested before your customers see it.",None,.6),
('e3',"If something breaks, the last good version comes back.",None,1.5),
('m1',"Two: Automate. We take a task your team repeats every week, and it runs by itself.",None,.5),
('m2',"When money is involved, a person still decides.",None,.5),
('m3',"Your team gets its hours back.",None,1.1),
('o1',"Three: Operate. Every important release has a plan, and a person who approves it.",None,.6),
('o2',"When someone asks what changed, the answer is written down.",None,1.3),
('w1',"Four: Grow. We write clear guides and answers for your users.",None,.5),
('w2',"Every claim has proof, so people can check what you say.",None,1.3),
('p1',"Each service starts with a small check, for one hundred and fifty dollars.",None,.7),
('p2',"Or choose a monthly plan.",None,1.0),
('p3',"Try it for seven days. If it is not right for you, ask for your money back.",None,1.6),
('g1',"Working with us is simple.",None,.3),
('g2',"You tell us the problem.",None,.3),
('g3',"You see the price before we start.",None,.3),
('g4',"We do the work, and write everything down.",None,.3),
('g5',"Then your team can run it without us.",None,.6),
('g6',"And we never ask for your private key.",None,1.0),
('h1',"Know who is in control, before a thief is.",None,.4),
('h2',"Start with a free scan.",None,3.8)]
SR=24000;t=.9;out=[np.zeros(int(t*SR))];cue=[]
# Letters a second. About 14 is calm and easy to follow; the voice reads about 18 by itself.
CALM=14.0
def say(text):
    def once(speed):
        a,_=k.create(text,voice='af_heart',speed=speed,lang='en-us')
        nz=np.where(np.abs(a)>.008)[0];return a[max(0,nz[0]-400):nz[-1]+1500]
    a=once(1.0);speed=float(np.clip(CALM/(len(text)/(len(a)/SR)),.72,.95))
    return once(speed),speed
for i,txt,sp,p in L:
    a,speed=say(sp or txt);p=p*1.3+.12
    cue.append(dict(id=i,text=txt,s=round(t,3),e=round(t+len(a)/SR,3)));out+=[a,np.zeros(int(p*SR))];t+=len(a)/SR+int(p*SR)/SR
    print(i,round(speed,2),'speed',round(len(sp or txt)/(len(a)/SR),1),'letters/s')
v=np.concatenate(out);sf.write(OUT+'/voice.wav',v,SR);json.dump(dict(dur=round(len(v)/SR,3),cue=cue),open(OUT+'/cues.json','w'),indent=0)
print(len(v)/SR,np.abs(v).max())
