# Áp kết quả đọc lại (kiem/doc_*.txt) vào ghep/nb_abs.txt. Chạy: python3 -I ap_doc.py [ghi]
import re,sys,glob,shutil
L='/home/claude/g5/lam/'
nb=open(L+'ghep/nb_abs.txt',encoding='utf8').read().split('\n')
vt={}
for i,l in enumerate(nb):
    m=re.match(r'^- (续：)?CN(\d+)〔([^〕]*)〕',l)
    if m: vt[int(m.group(2))]=(i,m.group(0))
loi=[]; kq={}; sua={}
for f in sorted(glob.glob(L+'kiem/doc_*.txt')):
    cn=None
    for l in open(f,encoding='utf8').read().split('\n'):
        m=re.match(r'^## CN(\d+)[：:]\s*(đúng|sai|thiếu)',l)
        if m:
            cn=int(m.group(1))
            if cn in kq: loi.append(f'CN{cn} bị kiểm hai lần')
            kq[cn]=m.group(2); continue
        m=re.match(r'^SỬA[：:]\s*(.+)$',l)
        if m and cn:
            s=m.group(1).strip()
            if cn not in vt: loi.append(f'CN{cn} không có trong niên biểu'); continue
            i,dau=vt[cn]
            if not s.startswith(dau): loi.append(f'CN{cn}: đầu dòng SỬA khác dòng cũ'); continue
            if '许七安' in s or '「' in s or '」' in s: loi.append(f'CN{cn}: có 许七安 hoặc 「」'); continue
            if re.search(r'CN(\d+)',s[len(dau):]) and any(int(x)>500 for x in re.findall(r'CN(\d+)',s)): loi.append(f'CN{cn}: nhắc CN>500')
            d=len(s.encode())-len(nb[i].encode())
            if d>90: loi.append(f'CN{cn}: dài hơn dòng cũ {d} byte')
            sua[cn]=s
thieu=[c for c in range(401,501) if c not in kq]
if thieu: loi.append('chưa kiểm: '+','.join(map(str,thieu)))
for c,k in kq.items():
    if k!='đúng' and c not in sua: loi.append(f'CN{c}: {k} mà không có dòng SỬA dùng được')
from collections import Counter
print('kết quả:',dict(Counter(kq.values())),'| dòng sẽ đổi:',len(sua))
cu=len('\n'.join(nb).encode())
for c,s in sua.items(): nb[vt[c][0]]=s
print('niên biểu:',cu,'→',len('\n'.join(nb).encode()),'byte')
print(len(loi),'lỗi'); [print(' -',x) for x in loi]
if len(sys.argv)>1 and sys.argv[1]=='ghi' and not loi:
    shutil.copy(L+'ghep/nb_abs.txt',L+'ghep/nb_abs_truoc_doc_lai.txt'); open(L+'ghep/nb_abs.txt','w',encoding='utf8').write('\n'.join(nb)); print('đã ghi')
