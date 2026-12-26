import json,sys,math
for f in sys.argv[1:]:
    L=[json.loads(x) for x in open(f) if x.startswith('{')]
    if not L: print(f,'bosh'); continue
    R={k:sum(l['R'][k] for l in L) for k in L[0]['R']}; mx=sorted((v for l in L for v in l['X'].pop('mx',[])),reverse=True); X={k:sum(l['X'][k] for l in L) for k in L[0]['X']}; n=sum(l['N'] for l in L)
    s=f"{f[:-4]:12s} n{n} ortida {R['ortida']/R['ega']:.2f} | gol {R['gol']/n:.2f} zarba {R['zarba']/n:.1f} | yoq {R['yoq']/R['ega']:.0%} ikki {R['ikki']/R['ega']:.0%} aniq {R['pasOk']/R['pas']:.0%} pas/daq {R['pasOk']*30/R['sek']:.1f} zanjir {R['zanjir']/R['hujum']:.0%} orqa {R['orqaga']/R['tepdi']:.0%} bir {R['bir']/R['tepdi']:.0%} qarshi {R['qarshi']/max(1,R['gol']):.0%} | tashl {X['hamla']/n:.1f} (bosh {X['qochdi']/max(1,X['hamla']):.0%}) olish {X['olish']/n:.1f} | aldandi {X['ald']/n:.1f}, yopildi {X['yopT']/max(1,X['yopN']):.2f}s | qoplangan {X['qop']/X['n']:.0%} 1-raqib {X['b1']/X['n']:.1f} 2-raqib {X['b2']/X['n']:.1f} | {X['T']/X['q']:.3f}ms"
    if X.get('on'): s+=f" | ortida: turganda {X['ot']/X['on']:.2f} ({X['on']/(X['on']+X['oqn']+X['yon']):.0%}), yangi olinganda {X['oq']/X['oqn']:.2f}, chiziqda {X['yo']/max(1,X['yon']):.2f} | 1/1000 {mx[int(X['q']/1000)-1]:.1f}ms"
    if X['teg']: s+=f" | SIZ teg {X['teg']/n:.1f} hissa {X['his']/max(1,X['golb']):.0%} rey {X['rey']/n:.2f}"
    if X['y']+X['e']: s+=f" | DUEL yangi {X['y']/n:.2f} : {X['e']/n:.2f} eski"
    print(s)
