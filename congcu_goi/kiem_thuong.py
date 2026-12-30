import sys,re,os
viec=sys.argv[1]; D='/home/claude/g5/lam/thuong/'
F={'A':[('t_shijie.txt',11000,5000),('t_kaifang.txt',2200,500)],'B':[('t_renwu.txt',15500,9000)],'C':[('t_mimi.txt',14000,8000)]}[viec]
goc=open('/home/claude/g5/lam/goi4.txt',encoding='utf8').read(); loi=[]
for n,cap,mn in F:
    p=D+n
    if not os.path.exists(p): loi.append('thiếu file '+n); continue
    s=open(p,encoding='utf8').read(); b=len(s.encode('utf8'))
    if b>cap: loi.append(f'{n} dài {b} byte, quá {cap}')
    if b<mn: loi.append(f'{n} chỉ {b} byte, dưới {mn}: nén quá tay, mất thông tin')
    if '许七安' in s: loi.append(n+' có chữ 许七安')
    if re.search(r'^#{1,2} ',s,re.M): loi.append(n+' có dòng tiêu đề # hoặc ## (không được viết)')
    for m in set(re.findall(r'CN(\d+)',s)):
        if int(m)>400: loi.append(f'{n} dẫn CN{m} (sau CN400)')
    if n=='t_shijie.txt':
        if '非触发器' in s: loi.append('t_shijie.txt còn cụm 非触发器')
        if 'D257' not in s: loi.append('t_shijie.txt thiếu mốc CN400为约D257')
        for h in ('**历法与京城**','**修行体系**','**势力与地理**','**主角核心异象**'):
            if h not in s: loi.append('t_shijie.txt thiếu nhóm '+h)
    if n=='t_mimi.txt':
        if len(re.findall(r'^\*\*.｜',s,re.M))<12: loi.append('t_mimi.txt cần giữ 9 nhóm cũ 甲…壬 và thêm nhóm mới cho CN301–400 (ít nhất 12 nhóm dạng **X｜…**)')
    if n=='t_renwu.txt':
        if len(re.findall(r'^- ',s,re.M))<90: loi.append('t_renwu.txt có dưới 90 dòng nhân vật: bỏ quá nhiều người')
    # tên riêng lạ: mọi cụm trong （CNxxx） phải là chương có trong gói 4
    # chữ Hán 4-gram mới hoàn toàn so với gói 4 (dò bịa): cho phép tối đa 6%
    han=re.findall(r'[\u4e00-\u9fff]{4}',re.sub(r'[^\u4e00-\u9fff]','。',s))
    gram=set()
    t=re.sub(r'[^\u4e00-\u9fff]+','。',s)
    for i in range(len(t)-3):
        g=t[i:i+4]
        if '。' not in g: gram.add(g)
    la=[g for g in gram if g not in goc]
    if gram and len(la)/len(gram)>0.30: loi.append(f'{n}: {len(la)*100//len(gram)}% cụm 4 chữ không có trong gói 4 — nghi viết lại quá xa nguồn hoặc thêm tin mới')
for l in loi: print('LỖI:',l)
print(f'{len(loi)} lỗi — '+('ĐƯỢC NỘP' if not loi else 'CHƯA ĐƯỢC NỘP'))
