import sys,re,os
v=sys.argv[1]; D='/home/claude/g5/lam/ha/'
CFG={'1':('h_123.txt',9000,2500,['## 一、世界设定（本批新增）','## 二、主角核心异象（本批新增）','## 三、势力与地理（本批新增）']),
     '2':('h_renwu.txt',15500,7000,['## 七、人物表（身份、性格、条件与知情）']),
     '3':('h_mimi.txt',12000,5000,['## 八、秘密：谁知道什么（须满足知情条件）']),
     '4':('h_6_9.txt',6700,2500,['## 六、CN500世界快照（条件参照）','## 九、悬案边界','## 附录、原文矛盾与异文']),
     '5':('h_yuanfen.txt',9500,6000,['## 十、缘分表（要人与主角因何相识、因何往来）'])}
n,cap,mn,hs=CFG[v]; loi=[]; p=D+n
if not os.path.exists(p): print('LỖI: thiếu file',n); print('1 lỗi — CHƯA ĐƯỢC NỘP'); sys.exit()
s=open(p,encoding='utf8').read(); b=len(s.encode('utf8'))
if b>cap: loi.append(f'{n} dài {b} byte, quá {cap}')
if b<mn: loi.append(f'{n} chỉ {b} byte, dưới {mn}: thiếu nội dung')
if '许七安' in s: loi.append('có chữ 许七安')
if '「' in s or '」' in s: loi.append('có dấu 「」')
td=[l for l in s.split('\n') if re.match(r'^#{1,6} ',l)]
if td!=hs: loi.append(f'các dòng tiêu đề phải đúng và đủ, theo thứ tự: {hs}; đang có: {td}')
for m in set(re.findall(r'CN(\d+)',s)):
    if int(m)>500: loi.append(f'dẫn CN{m} (sau CN500)')
if re.search(r'(?<![A-Za-z])d\d',s): loi.append('còn ngày dạng d thường (phải dùng D tuyệt đối như trong nguồn)')
if v in '123' and len(re.findall(r'CN4\d\d|CN500',s))<15: loi.append('quá ít mã chương CN401–500: mỗi ý phải kèm (CNxxx)')
if v=='2' and len(re.findall(r'^- ',s,re.M))<45: loi.append('dưới 45 dòng nhân vật')
if v=='3' and len(re.findall(r'^\*\*.+（CN\d+',s,re.M))<5: loi.append('cần ít nhất 5 nhóm **名称（CNa–b）**')
if v=='4':
    x=[l for l in s.split('\n') if l.startswith('- 悬案边界：')]
    if len(x)!=1: loi.append('phần 九 phải có đúng một dòng bắt đầu bằng "- 悬案边界："')
    elif not x[0].rstrip().endswith('GM不得自行设定这些事的答案。'): loi.append('dòng 悬案边界 phải kết bằng "GM不得自行设定这些事的答案。"')
    elif len(x[0].encode('utf8'))>1500: loi.append('dòng 悬案边界 quá 1.500 byte')
if v=='5':
    if '止于CN500' not in s: loi.append('thiếu dòng ghi chú có 止于CN500')
    g4=open('/home/claude/g5/lam/goi4.txt',encoding='utf8').read()
    a=g4.index('## 十、缘分表'); z=g4.index('## 附录、原文矛盾与异文')
    cu=[re.match(r'^- ([^（：，；]+)',l).group(1) for l in g4[a:z].split('\n') if l.startswith('- ')]
    mat=[t for t in cu if t not in s]
    if mat: loi.append('mất người của bảng cũ: '+'、'.join(mat[:8]))
    nhom=[l for l in g4[a:z].split('\n') if l.startswith('**')]
    for h in nhom:
        if h not in s: loi.append('mất nhóm cũ '+h)
for l in loi: print('LỖI:',l)
print(f'{len(loi)} lỗi — '+('ĐƯỢC NỘP' if not loi else 'CHƯA ĐƯỢC NỘP'))
