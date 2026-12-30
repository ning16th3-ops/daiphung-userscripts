# Kiểm đầu ra một khúc: python3 -I kiem_khuc.py <thư mục khúc> <CN đầu> <CN cuối>
import sys,re,os
d,a,z=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); loi=[]
def doc(n):
    p=os.path.join(d,n)
    if not os.path.exists(p): loi.append(f'thiếu file {n}'); return ''
    return open(p,encoding='utf8').read()
nb,gc,ng=doc('nb.txt'),doc('ghichu.txt'),doc('ngay.txt')
for n,s,cap in (('nb.txt',nb,4200),('ghichu.txt',gc,9000)):
    b=len(s.encode('utf8'))
    if b>cap: loi.append(f'{n} dài {b} byte, quá {cap}')
    if '许七安' in s: loi.append(f'{n} có chữ 许七安 (phải dùng 主角)')
    if re.search(r'(?<![A-Za-z])D\d',s): loi.append(f'{n} có ngày viết D hoa (phải là d thường, tương đối)')
    for m in re.findall(r'CN(\d+)',s):
        if not a<=int(m)<=z and not (n=='ghichu.txt' and int(m)<a): loi.append(f'{n} dẫn CN{m} ngoài khúc {a}–{z}'); break
    if n=='nb.txt' and ('「' in s or '」' in s): loi.append('nb.txt có dấu 「」')
# nb: dòng chương
dong=[l for l in nb.split('\n') if l.strip()]
ch=[]; tieude=[]; truoc=-1
for l in dong:
    m=re.match(r'^- (续：)?CN(\d+)〔([^〕]*)〕(.+)$',l)
    t=re.match(r'^\*\*(.+?)（CN(\d+)(?:–(\d+))?，([^）]*)）\*\*$',l)
    if m:
        cn=int(m.group(2)); ch.append(cn)
        ds=[int(x) for x in re.findall(r'd(\d+)',m.group(3))]
        if not ds: loi.append(f'CN{cn}: trong 〔〕 không có ngày dạng d+số')
        else:
            if ds[0]<truoc: loi.append(f'CN{cn}: ngày bắt đầu d{ds[0]} lùi so với dòng trước (d{truoc})')
            truoc=ds[0]
        n=len(re.sub(r'\s','',m.group(4)))
        if n<40: loi.append(f'CN{cn}: dòng quá ngắn ({n} chữ)')
        if n>230: loi.append(f'CN{cn}: dòng quá dài ({n} chữ)')
        if not tieude: loi.append(f'CN{cn}: dòng chương đứng trước tiêu đề vụ đầu tiên')
    elif t:
        x=int(t.group(2)); y=int(t.group(3) or t.group(2)); tieude.append((x,y,t.group(1)))
        if not re.search(r'd\d+',t.group(4)): loi.append(f'tiêu đề vụ "{t.group(1)}" thiếu khoảng ngày d+số')
    else: loi.append('dòng sai mẫu trong nb.txt: '+l[:40])
if ch!=list(range(a,z+1)): loi.append(f'nb.txt phải có đúng mỗi chương {a}–{z} một dòng, đúng thứ tự; đang có: {ch}')
if not 2<=len(tieude)<=6: loi.append(f'số vụ là {len(tieude)}, cần 3 tới 5')
ke=a
for x,y,ten in tieude:
    if x!=ke or y<x: loi.append(f'tiêu đề vụ "{ten}" ghi CN{x}–{y}, phải bắt đầu ở CN{ke} (các vụ liền nhau, phủ kín khúc)')
    ke=y+1
if tieude and ke!=z+1: loi.append(f'các tiêu đề vụ chưa phủ tới CN{z}')
for h in ('## 一 世界设定新增','## 二 主角核心异象新增','## 三 势力与地理新增','## 七 人物','## 八 秘密','## 缘分','## 快照','## 悬案','## 矛盾'):
    if h not in gc: loi.append(f'ghichu.txt thiếu tiêu đề "{h}"')
g=re.search(r'^GAP=(\?|\d+)\s*$',ng,re.M); e=re.search(r'^END=d(\d+)\s*$',ng,re.M)
if not g: loi.append('ngay.txt thiếu dòng GAP=<số hoặc ?>')
if not e: loi.append('ngay.txt thiếu dòng END=d<số>')
if not re.search(r'^依据=.+',ng,re.M): loi.append('ngay.txt thiếu dòng 依据=')
mx=max([int(x) for x in re.findall(r'(?<![A-Za-z])d(\d+)',nb)] or [0])
if e and int(e.group(1))!=mx: loi.append(f'END=d{e.group(1)} nhưng ngày lớn nhất trong nb.txt là d{mx}')
for l in loi: print('LỖI:',l)
print(f'{len(loi)} lỗi — '+('ĐƯỢC NỘP' if not loi else 'CHƯA ĐƯỢC NỘP'))
