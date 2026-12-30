import re,os,json
s=open('/home/claude/g5/nguon/txt80_raw.utf8.txt',encoding='utf8').read()
hs=[(m.start(),m.end(),m.group(0).strip()) for m in re.finditer(r'^\s*第.{1,12}章.*$',s,re.M)]
ch=[]
for i,(a,b,t) in enumerate(hs):
    e=hs[i+1][0] if i+1<len(hs) else len(s)
    ch.append((t,s[b:e].strip()))
assert '去剑州' in ch[400][0] and '赴会' in ch[301][0] and '二号的提问' in ch[200][0]
os.makedirs('/home/claude/g5/lam/chuong',exist_ok=True)
meta={}
for cn in range(401,501):
    t,b=ch[cn]; open(f'/home/claude/g5/lam/chuong/CN{cn}.txt','w',encoding='utf8').write(b); meta[cn]=len(b)
K=10
for k in range(1,K+1):
    a=401+(k-1)*10; z=a+9
    d=f'/home/claude/g5/lam/k{k}'; os.makedirs(d,exist_ok=True)
    with open(f'{d}/nguon.txt','w',encoding='utf8') as f:
        for cn in range(a,z+1):
            t,b=ch[cn]; f.write(f'\n\n=== CN{cn}｜原题：{t} ===\n\n{b}\n')
    open(f'{d}/duoi_khuc_truoc.txt','w',encoding='utf8').write(f'（以下是 CN{a-1} 的最后一段，仅供衔接时间，不属于你的范围）\n\n'+ch[a-1][1][-2500:])
    print(k,a,z,sum(meta[c] for c in range(a,z+1)))
json.dump(meta,open('/home/claude/g5/lam/do_dai.json','w'))
