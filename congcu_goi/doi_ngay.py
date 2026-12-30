# Đổi ngày tương đối d+n của 10 khúc sang ngày tuyệt đối D, nối các khúc. python3 -I doi_ngay.py [k=gap ...]
import re,sys,os
L='/home/claude/g5/lam/'; GOC=257   # CN400 kết ở 约D257晨
ep={a.split('=')[0]:int(a.split('=')[1]) for a in sys.argv[1:]}
prev=GOC; out=[]; bang=[]
for k in range(1,11):
    ng=open(f'{L}k{k}/ngay.txt',encoding='utf8').read()
    g=re.search(r'^GAP=(\?|\d+)',ng,re.M).group(1); e=int(re.search(r'^END=d(\d+)',ng,re.M).group(1))
    yc=re.search(r'^依据=(.*)$',ng,re.M).group(1)[:60]
    if f'k{k}' in ep: g2=ep[f'k{k}']
    elif g=='?': g2=None
    else: g2=int(g)
    if g2 is None: print(f'k{k}: GAP=? — cần quyết bằng tham số k{k}=<số>; 依据={yc}'); sys.exit(1)
    base=prev+g2
    f=lambda s: re.sub(r'(?<![A-Za-z])d(\d+)',lambda m:'D'+str(base+int(m.group(1))),s)
    nb=f(open(f'{L}k{k}/nb.txt',encoding='utf8').read().strip())
    out.append(nb)
    open(f'{L}ghep/ghichu_k{k}.txt','w',encoding='utf8').write(f'（第{k}段：CN{391+k*10}–CN{400+k*10}）\n'+f(open(f'{L}k{k}/ghichu.txt',encoding='utf8').read()))
    bang.append((k,g,g2,base,base+e,yc)); prev=base+e
open(L+'ghep/nb_abs.txt','w',encoding='utf8').write('\n'.join(out)+'\n')
for b in bang: print('k%d GAP=%s→%d  D%d–D%d  %s'%b)
print('CUỐI: D%d'%prev); open(L+'ghep/cuoi.txt','w').write(str(prev))
