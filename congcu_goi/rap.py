# Ráp gói 5 và kiểm. python3 -I rap.py
import re,sys,os,json,hashlib
L='/home/claude/g5/lam/'; R=lambda n: open(L+n,encoding='utf8').read()
g4=R('goi4.txt'); end=int(R('ghep/cuoi.txt')); loi=[]; luu=[]
def muc(ten, het=None):   # thân của mục "## ten" trong gói 4 (không gồm dòng tiêu đề)
    a=g4.index('\n'+ten); a=g4.index('\n',a+1)+1
    m=re.search(r'\n#{1,2} ',g4[a:]); b=a+m.start() if m else len(g4)
    return g4[a:b].strip('\n')
nb=R('ghep/nb_abs.txt').strip('\n')
d0=re.search(r'〔([^〕–]+)',nb).group(1)
dau=g4[g4.index('# 《大奉打更人》'):g4.index('# 上篇「前情核心」')]
for a,b in (('第四批：原著第301–400章','第五批：原著第401–500章'),('只据中文正文CN1–400整理','只据中文正文CN1–500整理'),
            ('本批日序：D174夜–D257；本批终点：D257（对应CN400）。上篇是前批（CN1–300）的浓缩',f'本批日序：{d0}–D{end}；本批终点：D{end}（对应CN500）。上篇是前批（CN1–400）的浓缩')):
    assert dau.count(a)==1,a; dau=dau.replace(a,b)
tl=muc('## 〇、GM铁律')
for a,b in (('只依本文与原著1–400章','只依本文与原著1–500章'),('CN400之后的剧情','CN500之后的剧情')):
    assert tl.count(a)==1,a; tl=tl.replace(a,b)
# mục lục nút gói trước: 100 dòng cũ + các vụ của gói 4
cu=muc('## 前批节点索引'); so=[int(x) for x in re.findall(r'^- 【(\d+) ',cu,re.M)]; assert so==list(range(1,len(so)+1)),so[-3:]
nb4=muc('## 五、事件年表（原著章号）'); them=[]
for i,m in enumerate(re.finditer(r'^\*\*(.+?)（CN(\d+)(?:–(\d+))?，(.+?)）\*\*$',nb4,re.M)):
    them.append(f'- 【{len(so)+1+i} {m.group(1)}】〔{m.group(4)}｜对应CN{m.group(2)}'+(f'–{m.group(3)}' if m.group(3) else '')+'〕')
assert len(them)>=25,len(them)
gt=nb4.split('\n'); chu=[l for l in gt if l.startswith('>')]; assert len(chu)==2
nb=re.sub(r'\n(\*\*)',r'\n\n\1',nb)
h69=R('ha/h_6_9.txt'); a6=h69.index('## 六、CN500世界快照（条件参照）'); a9=h69.index('## 九、悬案边界'); af=h69.index('## 附录、原文矛盾与异文')
sau6=h69[a6:a9].strip('\n'); xa=[l for l in h69[a9:af].split('\n') if l.startswith('- 悬案边界：')][0]; phuluc=h69[af:].strip('\n')
s_all_notes=''.join(R(f'ghep/ghichu_k{k}.txt') for k in range(1,11))+R('ghep/nb_abs.txt')
chin=[l for l in muc('## 九、GM提示（按世界时钟与因果）').split('\n') if l.startswith('- ')]
assert len(chin)==4 and chin[3].startswith('- 悬案边界：'),[c[:8] for c in chin]
pb=muc('## 附录·破境表')
yf=R('ha/h_yuanfen.txt').strip('\n').split('\n')
chu4=[l for l in muc('## 十、缘分表（要人与主角因何相识、因何往来）').split('\n') if l.startswith('> ')]; assert len(chu4)==1 and '止于CN400' in chu4[0]
ic=[i for i,l in enumerate(yf) if l.startswith('> ')]; assert len(ic)==1,ic
yf[ic[0]]=chu4[0].replace('止于CN400','止于CN500'); yf='\n'.join(yf)
if '六月十八' in s_all_notes and '六月十八' not in phuluc: phuluc+='\n- CN449–450称大军六月十八出征；按D64＝十月十五推算约为D307，本档日序记约D299，相差约8日；以本档D序为准。'
CHU_NV='> 表中凡属主角所做、所赠、所得、所结之事，均为原著情形，不是本局事实；本局有无其事，只看存档与本局记录，无记录即未发生。'
rw=R('ha/h_renwu.txt').strip('\n').split('\n'); assert rw[0].startswith('## 七、人物表') and rw[1]=='' and CHU_NV not in rw; rw='\n'.join([rw[0],'',CHU_NV]+rw[1:])
P=[dau.rstrip('\n'),'','# 上篇「前情核心」','','## 〇、GM铁律',tl,'','## 世界与力量要点',R('thuong/t_shijie.txt').strip('\n'),'','## 人物要点','',CHU_NV,'',R('thuong/t_renwu.txt').strip('\n'),'',
   '## 秘密总表',R('thuong/t_mimi.txt').strip('\n'),'','## CN400世界快照（本批起点，条件参照）','',muc('## 六、CN400世界快照（条件参照）'),'',
   '## 前批节点索引','',cu,'\n'.join(them),'','## 开放线索','',R('thuong/t_kaifang.txt').strip('\n'),'','---','','# 下篇「本批新增」（CN401–500）','',
   R('ha/h_123.txt').strip('\n'),'','## 五、事件年表（原著章号）','',chu[0],chu[1],'',nb.strip('\n'),'',sau6,'',rw,'',R('ha/h_mimi.txt').strip('\n'),'',
   '## 九、GM提示（按世界时钟与因果）','',chin[0],chin[1],chin[2],xa,'',yf,'',phuluc,'','## 附录·破境表','',pb,'']
s='\n'.join(P); s=re.sub(r'\n{3,}','\n\n',s)
open(L+'canon_goi5_CN401-500.txt','w',encoding='utf8').write(s)
# ---- kiểm
ch=[int(x) for x in re.findall(r'^- (?:续：)?CN(\d+)〔',s[s.index('## 五、事件年表'):s.index('## 六、CN500世界快照')],re.M)]
if ch!=list(range(401,501)): loi.append(f'年表 không đủ/không đúng thứ tự CN401–500 ({len(ch)} dòng)')
if any(int(x)>500 for x in re.findall(r'CN(\d+)',s)): loi.append('có mã chương sau CN500: '+str(sorted({x for x in re.findall(r"CN(\d+)",s) if int(x)>500})[:6]))
if s.count('许七安')!=g4.count('许七安'): loi.append(f'许七安 xuất hiện {s.count("许七安")} lần (gói 4: {g4.count("许七安")})')
hd4=[re.sub(r'CN300','CN400',re.sub(r'CN400','CN500',re.sub(r'CN301–400','CN401–500',l))) for l in g4.split('\n') if re.match(r'^#{1,2} ',l)]
hd5=[l for l in s.split('\n') if re.match(r'^#{1,2} ',l)]
hd4[0]=hd5[0]
if hd4!=hd5: loi.append('khung tiêu đề khác gói 4:\n   4: '+' | '.join(x for x in hd4 if x not in hd5)+'\n   5: '+' | '.join(x for x in hd5 if x not in hd4))
if muc('## 附录·破境表') not in s: loi.append('破境表 khác gói 4')
if re.search(r'(?<![A-Za-z])d\d',s[s.index('# 下篇'):s.index('## 附录·破境表')]): luu.append('còn chữ d+số trong 下篇 (xem có phải ngày tương đối sót không)')
if '非触发器' in s: loi.append('còn cụm 非触发器')
if '「' in nb: loi.append('年表 có 「」')
truoc=0
for m in re.finditer(r'^- (?:续：)?CN(\d+)〔([^〕]*)〕',s,re.M):
    ds=[int(x) for x in re.findall(r'D(\d+)',m.group(2))]
    if ds:
        if ds[0]<truoc: loi.append(f'CN{m.group(1)}: ngày D{ds[0]} lùi so với dòng trước D{truoc}')
        truoc=ds[0]
# khớp 3-gram từng dòng niên biểu với chương nguồn
def gram(t): 
    t=re.sub(r'[^\u4e00-\u9fff]+','。',t); return {t[i:i+3] for i in range(len(t)-2) if '。' not in t[i:i+3]}
src={cn:gram(open(f'{L}chuong/CN{cn}.txt',encoding='utf8').read()) for cn in range(401,501)}
dung=0; lech=[]
for m in re.finditer(r'^- (?:续：)?CN(\d+)〔[^〕]*〕(.+)$',s,re.M):
    cn=int(m.group(1))
    if not 401<=cn<=500: continue
    g=gram(m.group(2)); diem={c:len(g&src[c]) for c in src}; top=max(diem,key=diem.get)
    if abs(top-cn)<=1: dung+=1
    else: lech.append((cn,top,diem[cn],diem[top]))
print(f'khớp 3-gram: {dung}/100 dòng khớp nhất với chính chương của nó (±1); lệch: {lech[:12]}')
b=len(s.encode('utf8'))
for ten in ('## 世界与力量要点','## 人物要点','## 秘密总表','## 前批节点索引','## 五、事件年表','## 七、人物表','## 八、秘密','## 十、缘分表'):
    a=s.index('\n'+ten); m=re.search(r'\n#{1,2} ',s[a+1:]); print('  ',ten,len(s[a:a+1+(m.start() if m else 0)].encode('utf8')))
print(f'gói 5: {b} byte, {len(s)} ký tự, {s.count(chr(10))+1} dòng, sha256 {hashlib.sha256(s.encode("utf8")).hexdigest()[:12]}; ngày {d0}–D{end}; số vụ: {len(re.findall(r"^[*][*].+（CN4",s,re.M))+len(re.findall(r"^[*][*].+（CN500",s,re.M))}; mục lục nút: {len(so)}+{len(them)}')
for l in luu: print('LƯU Ý:',l)
for l in loi: print('LỖI:',l)
print(f'{len(loi)} lỗi')
