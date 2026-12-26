# Haqiqiy yozuvlardan o'yin tovushlarini kesadi: python -I ovoz-yig.py -> ovoz-data.js (ffmpeg, numpy, scipy kerak)
# Asl yozuvlar: ../../manba/ovoz/<freesound raqami>.ogg. Mualliflari va litsenziyalari ovoz-data.js boshida va sayt/LITSENZIYALAR.md da
import subprocess, sys, os, base64, json, io, wave
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
JOY = os.path.dirname(os.path.abspath(__file__)); MANBA = os.path.join(JOY, '..', '..', 'manba', 'ovoz'); SR = 44100
xotira = {}
def oqi(n):
    if n not in xotira:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(MANBA, f'{n}.ogg'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout
        xotira[n] = np.frombuffer(r, '<f4').reshape(-1, 2).astype(float)
    return xotira[n]
def filtr(x, tur, f, n=2): return sosfilt(butter(n, f, tur, fs=SR, output='sos'), x, axis=0)
# A-vaznli balandlik: quloq past tovushlarni kamroq eshitadi. win soniyadagi eng baland joyi, dB
def baland(x, win, sr=SR):
    y = x.mean(1) if x.ndim > 1 else x; n = max(len(y), int(win * sr)); F = np.fft.rfftfreq(n, 1 / sr); f2 = F * F
    A = (12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2)) * 1.2589
    e = np.fft.irfft(np.fft.rfft(y, n) * A, n) ** 2; c = np.concatenate([[0], np.cumsum(e)]); w = int(win * sr)
    return 10 * np.log10(max((c[w:] - c[:-w]).max() / w if len(c) > w else c[-1] / w, 1e-12))
def yumshoq(x, t=0.8): # cho'qqilarni silliq pasaytiradi, uzilmaydi
    a = np.abs(x); return np.where(a > t, np.sign(x) * (t + (0.97 - t) * np.tanh((a - t) / (0.97 - t))), x)

# --- To'pga tegish: (manba, qidirish boshi, uzunligi, past chegara Hz, yuqori chegara Hz, nisbiy tezlik, balandlik dB)
ZARB = {
    'zarba': (-20.0, [(37157, 0.30, 0.26, 45, 0, 1), (433722, 0.36, 0.26, 45, 0, 1.06), (37156, 0.19, 0.28, 45, 0, 1), (37157, 0.30, 0.24, 45, 0, 0.92)]),
    'pas': (-24.0, [(555042, 0.05, 0.2, 60, 9000, 1), (261267, 0.04, 0.18, 60, 0, 1.12), (418552, 0.82, 0.2, 70, 7000, 1), (37156, 0.19, 0.17, 80, 5200, 1.18)]),
    'osma': (-23.5, [(555042, 0.022, 0.28, 60, 0, 0.92), (433722, 0.36, 0.22, 60, 4200, 0.9)]),
    'teg': (-32.0, [(37158, 0, 0.1, 80, 3200, 1), (261267, 0.04, 0.1, 90, 2600, 1.25), (555042, 0.05, 0.1, 90, 2600, 1.2), (418552, 0.82, 0.09, 90, 3000, 1.15)]),
    'sakra': (-28.5, [(378355, 0.05, 0.17, 60, 5200, 0.95), (378355, 1.24, 0.17, 60, 5200, 0.95), (378355, 2.48, 0.17, 60, 5200, 0.95)]),
    'kokrak': (-29.5, [(37158, 0, 0.13, 60, 1500, 0.72), (418552, 0.82, 0.13, 60, 1300, 0.8)]),
    'qolqop': (-21.0, [(378355, 0.05, 0.14, 90, 3600, 1.12), (418552, 0.82, 0.16, 70, 5200, 0.92)]),
    'devor': (-22.0, [(543167, 0.84, 0.42, 45, 0, 1), (543167, 1.54, 0.4, 45, 0, 0.96)]),
}
def zarb(q, dB):
    n, a, d, past, tepa, tez = q; x = oqi(n).mean(1); i0 = int(a * SR); y = x[i0:i0 + int((d * tez + 0.1) * SR)]; m = np.abs(y).max()
    osma = n == 555042 and a < 0.05 and d > 0.25 # oshirma: poyabzal maysaga ishqalanishi ham kiradi (20 ms)
    s = max(0, int(np.argmax(np.abs(y) > (0.4 if n == 555042 else 0.12) * m)) - int((0.02 if osma else 0.0012) * SR)) # birinchi zarbning o'zi: kechikish yo'q
    y = y[s:s + int(d * tez * SR)]
    if past: y = filtr(y, 'high', past)
    if tepa: y = filtr(y, 'low', tepa)
    if tez != 1: y = np.interp(np.arange(0, len(y) - 1, tez), np.arange(len(y)), y)
    k = np.ones(len(y)); f = int(0.45 * len(y)); k[-f:] = np.cos(np.linspace(0, np.pi / 2, f)) ** 2; k[:20] = np.linspace(0, 1, 20); y = y * k
    y = resample_poly(y, 80, 147) # 24 kHz
    for _ in range(4): y = y * 10 ** ((dB - baland(y, 0.09, 24000)) / 20); y = yumshoq(y, 0.72) # tor cho'qqi yumshoq siqiladi
    return y

# --- Tribuna: har bo'lak bir necha yozuv qatlami. Qatlam: (manba, boshi, uzunligi, dB, kirish vaqti, ko'tarilish, so'nish, past, yuqori, tezlik)
XALQ = {
    # mahalla maydoni: yigirma kishicha
    'gol0a': (-17, [(264377, 0.05, 3.9, 0, 0, 0.1, 2.6, 190, 9500, 1), (138113, 0.35, 4.2, -7, 0.35, 0.3, 1.2, 250, 0, 1)]),
    'gol0b': (-17, [(264377, 8.4, 3.6, 0, 0, 0.12, 2.4, 190, 9500, 1.03), (138113, 0.9, 3.8, -8, 0.5, 0.3, 1.2, 250, 0, 1), (180096, 158.88, 0.4, -4, 0.25, 0.02, 0.1, 300, 0, 1)]),
    'uh0a': (-20, [(264499, 0.05, 1.75, 0, 0, 0.03, 0.4, 160, 7000, 1)]), 'uh0b': (-20, [(264499, 5.95, 1.7, 0, 0, 0.03, 0.4, 160, 7000, 1)]), 'uh0c': (-20, [(264499, 11.25, 1.75, 0, 0, 0.03, 0.4, 160, 7000, 0.97)]),
    'oh0': (-22, [(870650, 0.3, 2.2, 0, 0, 0.05, 0.5, 120, 6000, 1)]),
    'yey0a': (-21, [(264499, 22.05, 2.3, 0, 0, 0.02, 0.6, 180, 0, 1)]), 'yey0b': (-22, [(264499, 17.85, 1.9, 0, 0, 0.02, 0.5, 180, 0, 1)]),
    'chapak0': (-23, [(138113, 0.12, 6.0, 0, 0, 0.05, 1.8, 250, 0, 1)]),
    'qarsA': (-27, [(138113, 3.3, 2.6, 0, 0, 0.03, 0.6, 250, 0, 1)]), 'qarsB': (-27, [(615876, 6.9, 2.2, 0, 0, 0.05, 0.6, 250, 0, 1)]),
    # tuman stadioni: bir necha yuz kishi
    'gol1': (-16.5, [(264377, 2.6, 4.2, -2, 0, 0.12, 2.6, 190, 9500, 1), (264377, 12.2, 4.0, -5, 0.1, 0.2, 2.4, 190, 8000, 0.94), (397434, 2.2, 5.0, -1, 0.2, 0.4, 2.6, 160, 0, 1)]),
    'uh1': (-19.5, [(237683, 3.9, 2.9, 0, 0, 0.35, 1.2, 160, 8000, 1), (264499, 5.95, 1.7, -4, 0.35, 0.03, 0.4, 160, 6000, 1)]),
    'oh1': (-21.5, [(870650, 0.3, 2.2, 0, 0, 0.05, 0.5, 120, 6000, 1), (237683, 0.35, 2.5, -4, 0.05, 0.3, 1.2, 160, 6000, 0.92)]),
    'chapak1': (-22, [(615876, 0.45, 5.6, 0, 0, 0.1, 1.8, 220, 0, 1), (138113, 0.12, 5.4, -4, 0.15, 0.1, 1.6, 250, 0, 0.96)]),
    # respublika ligasi: to'la tribuna
    'gol2': (-16, [(528799, 3.35, 6.0, 0, 0, 0.1, 2.8, 120, 0, 1), (264377, 5.2, 3.2, -9, 0.75, 0.3, 2.0, 220, 9000, 1)]),
    'uh2a': (-19, [(237682, 5.45, 3.2, 0, 0, 0.3, 1.4, 140, 0, 1)]), 'uh2b': (-19, [(237683, 3.7, 3.4, 0, 0, 0.35, 1.4, 140, 0, 1)]),
    'oh2': (-21.5, [(237683, 0.2, 2.8, 0, 0, 0.25, 1.4, 140, 7000, 0.92), (870650, 0.3, 2.2, -5, 0.1, 0.05, 0.5, 120, 5000, 0.96)]),
    'chapak2': (-21, [(397434, 7.6, 6.0, 0, 0, 0.4, 2.2, 180, 0, 1), (615876, 0.45, 5.6, -4, 0.1, 0.1, 1.8, 220, 0, 1)]),
    # chetdan yakka qichqiriq: ko'cha futboli yozuvidan
    'hey1': (-19, [(180096, 158.86, 0.46, 0, 0, 0.02, 0.16, 330, 7500, 1)]), 'hey2': (-19, [(180096, 6.34, 0.42, 0, 0, 0.02, 0.14, 330, 7500, 1)]), 'hey3': (-20, [(180096, 47.9, 0.46, 0, 0, 0.03, 0.16, 330, 7500, 1)]),
    'hey4': (-20, [(180096, 60.83, 0.42, 0, 0, 0.03, 0.14, 330, 7500, 0.94)]), 'hey5': (-20, [(180096, 87.3, 0.5, 0, 0, 0.04, 0.18, 330, 7500, 0.94)]),
}
def xalq(dB, Q):
    n = int(max((q[4] + q[2] / q[9]) for q in Q) * SR) + 200; o = np.zeros((n, 2))
    for m, a, d, v, t0, kir, son, past, tepa, tez in Q:
        X = oqi(m); p = int(0.1 * SR); i0 = int(a * SR); y = X[max(0, i0 - p):i0 + int(d * SR)]; y = filtr(y, 'high', past)
        if tepa: y = filtr(y, 'low', tepa)
        y = y[min(i0, p):]
        if tez != 1: s = np.arange(0, len(y) - 1, tez); y = np.stack([np.interp(s, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1)
        y = y * 10 ** ((v - 20 - baland(y, 0.4 if d > 1 else 0.15)) / 20); k = np.ones(len(y)); a_, b_ = int(kir * SR), min(int(son * SR), len(y))
        k[:a_] *= np.sin(np.linspace(0, np.pi / 2, a_)) ** 2; k[-b_:] *= np.cos(np.linspace(0, np.pi / 2, b_)) ** 2; i = int(t0 * SR); o[i:i + len(y)] += (y * k[:, None])[:n - i]
    win = 0.4 if n > SR else 0.15
    for _ in range(3): o = o * 10 ** ((dB - baland(o, win)) / 20); o = yumshoq(o, 0.7)
    return o
def wav(y, sr):
    b = io.BytesIO(); w = wave.open(b, 'wb'); w.setnchannels(1 if y.ndim == 1 else 2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close(); return b.getvalue()
def mp3(y, yakka):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'wav', '-i', '-', '-ac', '1' if yakka else '2', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '56k' if yakka else '80k', '-map_metadata', '-1', '-f', 'mp3', '-'], input=wav(y, SR), stdout=subprocess.PIPE, check=True).stdout

D, jami = {}, 0; TING = sys.argv[1] if len(sys.argv) > 1 else ''
for nom, (dB, Q) in ZARB.items():
    for i, q in enumerate(Q): y = zarb(q, dB); b = wav(y, 24000); D[f'{nom}{i}'] = 'data:audio/wav;base64,' + base64.b64encode(b).decode(); jami += len(b); print(f'{nom}{i} {len(y) / 24000:.2f}s cho\'qqi {abs(y).max():.2f} A {baland(y, 0.09, 24000):.1f} dB'); TING and open(os.path.join(TING, f'{nom}{i}.wav'), 'wb').write(b)
for nom, (dB, Q) in XALQ.items():
    y = xalq(dB, Q); b = mp3(y, nom.startswith('hey')); D[nom] = 'data:audio/mpeg;base64,' + base64.b64encode(b).decode(); jami += len(b); print(f'{nom} {len(y) / SR:.2f}s cho\'qqi {abs(y).max():.2f} A {baland(y, 0.4 if len(y) > SR else 0.15):.1f} dB, {len(b) // 1024} KB'); TING and open(os.path.join(TING, f'{nom}.wav'), 'wb').write(wav(y, SR))
BOSH = '''/* Haqiqiy yozuvlardan kesilgan tovushlar. ovoz-yig.py yasaydi, qo'lda o'zgartirilmaydi.
   Manba: freesound.org, yozuvlar kesilgan, filtrlangan va aralashtirilgan.
   CC BY 4.0: soccer kick 01, soccer kick 02, soccer knee 01 (volivieri: 37156, 37157, 37158); Soccer Kicking a football (dersuperanton: 433722); small crowd applause 15 (tim.kahn: 615876).
   CC BY 3.0: Football Crowd, Near miss Ooh 3 va Near Miss ooh, Southampton Vs Hull at Saint Mary's Stadium (Quistard: 237682, 237683).
   CC0: musita182 (261267), bittermelonheart (555042), 14FPanskaBubik_Lukas (418552), 1skyland (543167), 13GPanska_Lakota_Jan (378355), HowardV (264377), noah0189 (264499), CHallSmith (870650), FoolBoyMedia (397434), snakebarney (138113), D.jones (528799), schafferdavid (180096). */
'''
open(os.path.join(JOY, 'ovoz-data.js'), 'w', encoding='utf8', newline='\n').write(BOSH + "(function (r, d) { if (typeof module === 'object' && module.exports) module.exports = d; else r.OvozData = d; })(typeof self !== 'undefined' ? self : this, " + json.dumps(D).replace('", "', '",\n"') + ');\n')
print('jami', jami // 1024, 'KB, fayl', os.path.getsize(os.path.join(JOY, 'ovoz-data.js')) // 1024, 'KB')
