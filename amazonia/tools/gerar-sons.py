"""Sons próprios da Amazônia, sintetizados aqui (nenhuma gravação): python3 tools/gerar-sons.py  (precisa de numpy e ffmpeg)
Gera RP/sounds/am/*.ogg (mono, 22 kHz) e RP/sounds/sound_definitions.json.
"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
TX = 22050
rng = np.random.default_rng(7)
t_ = lambda s: np.arange(int(s * TX)) / TX


def suave(x, n):
    return np.convolve(x, np.ones(n) / n, "same")


def envelope(n, ataque, queda):
    a, q = int(ataque * TX), int(queda * TX)
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    e[-q:] *= np.linspace(1, 0, q) ** 1.5
    return e


def eco(x, atraso=0.13, forca=0.35, vezes=4):
    n = int(atraso * TX)
    y = np.concatenate([x, np.zeros(n * vezes)])
    for k in range(1, vezes + 1):
        y[n * k:n * k + len(x)] += x * forca ** k
    return y


def fm(freq, dur, brilho=0.0):
    """freq: função do tempo (Hz)."""
    t = t_(dur)
    f = np.vectorize(freq)(t)
    fase = 2 * np.pi * np.cumsum(f) / TX
    return np.sin(fase) + brilho * np.sin(2 * fase) + brilho * 0.4 * np.sin(3 * fase)


def assobio():
    a = fm(lambda t: 1250 + 900 * min(1, t / 0.35) + 25 * np.sin(38 * t), 0.7)
    b = fm(lambda t: 2150 - 850 * (t / 0.9) + 30 * np.sin(36 * t), 0.9)
    sopro = lambda n: suave(rng.normal(0, 1, n), 3) * 0.08
    a = (a + sopro(len(a))) * envelope(len(a), 0.06, 0.15)
    b = (b + sopro(len(b))) * envelope(len(b), 0.05, 0.4)
    return eco(np.concatenate([a, np.zeros(int(0.12 * TX)), b]), 0.19, 0.4)


def canto_iara():
    notas = [(440, .9), (523, .7), (587, .7), (523, .5), (440, .8), (392, .8), (440, 1.6)]
    partes, ant = [], 440
    for f, d in notas:
        a = ant
        v = fm(lambda t, a=a, f=f: a + (f - a) * min(1, t / 0.18) + 5 * np.sin(2 * np.pi * 5.2 * t) * min(1, t / 0.4), d, 0.18)
        partes.append(v * envelope(len(v), 0.09, 0.14))
        ant = f
    x = np.concatenate(partes)
    quinta = np.concatenate([fm(lambda t, f=f: f * 1.5 + 4 * np.sin(33 * t), d) * envelope(int(d * TX), 0.2, 0.2) for f, d in notas])
    return eco(x + 0.22 * quinta[:len(x)], 0.27, 0.45, 5)


def mosquito():
    x = fm(lambda t: 610 + 70 * np.sin(2 * np.pi * 0.9 * t) + 25 * np.sin(2 * np.pi * 7 * t), 2.6, 0.6)
    t = t_(2.6)
    perto = np.exp(-((t - 1.3) / 0.55) ** 2)
    return x * perto * (0.85 + 0.15 * np.sin(2 * np.pi * 23 * t))


def rabeta():
    dur = 1.1
    t = t_(dur)
    x = np.zeros(len(t))
    pulso = np.exp(-t_(0.07) * 60) * (np.sin(2 * np.pi * 85 * t_(0.07)) + 0.5 * rng.normal(0, 1, len(t_(0.07))))
    for k in range(int(dur * 17)):  # 17 explosões por segundo: motor de popa pequeno
        i = int(k * TX / 17 + rng.integers(-60, 60))
        if 0 <= i < len(x) - len(pulso):
            x[i:i + len(pulso)] += pulso * rng.uniform(0.7, 1)
    return suave(x, 4) * envelope(len(x), 0.05, 0.05)


def mapinguari():
    dur = 2.4
    x = fm(lambda t: 68 + 38 * np.sin(np.pi * min(1, t / dur)) + 9 * np.sin(2 * np.pi * 21 * t), dur, 0.9)
    r = suave(rng.normal(0, 1, len(x)), 9) * 2.2
    t = t_(dur)
    return eco(np.tanh(2.4 * (x * 0.8 + r * (0.6 + 0.4 * np.sin(2 * np.pi * 27 * t)))) * envelope(len(x), 0.12, 0.9), 0.23, 0.35)


def mata_dia():
    dur = 9.0
    t = t_(dur)
    x = suave(rng.normal(0, 1, len(t)), 40) * 0.5  # vento nas folhas
    # Cigarras: chiado agudo que sobe e desce
    for f, c, l in ((4300, 3.0, 1.7), (5100, 6.4, 1.4)):
        x += 0.10 * np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 96 * t)) * np.exp(-((t - c) / l) ** 2)
    # Passarinhos: piados curtos
    for i in (0.7, 1.05, 2.6, 4.4, 4.62, 4.84, 7.3, 7.9):
        b = rng.uniform(1700, 2900)
        p = fm(lambda u, b=b: b + 900 * np.sin(np.pi * u / 0.14), 0.14) * envelope(int(0.14 * TX), 0.02, 0.06)
        k = int(i * TX)
        x[k:k + len(p)] += 0.22 * p
    return x * envelope(len(x), 1.0, 1.5)


def mata_noite():
    dur = 9.0
    t = t_(dur)
    x = suave(rng.normal(0, 1, len(t)), 60) * 0.35
    grilo = np.sin(2 * np.pi * 3900 * t) * (np.sin(2 * np.pi * 28 * t) > 0) * (np.sin(2 * np.pi * 1.7 * t) > -0.2)
    x += 0.07 * suave(grilo, 5)
    for f, passo, ini in ((210, 0.62, 0.3), (330, 0.95, 0.7), (155, 1.7, 1.1)):  # sapos
        i = ini
        while i < dur - 0.4:
            d = 0.17
            p = fm(lambda u, f=f: f * (1 + 0.25 * u / d), d, 0.8) * (0.5 + 0.5 * np.sin(2 * np.pi * 62 * t_(d))) * envelope(int(d * TX), 0.02, 0.07)
            k = int(i * TX)
            x[k:k + len(p)] += rng.uniform(0.12, 0.26) * p
            i += passo * rng.uniform(0.85, 1.2)
    return x * envelope(len(x), 1.0, 1.5)


def festa():
    """Baião próprio: sanfona, zabumba e triângulo, 16 s, em dó mixolídio."""
    bpm = 105
    b = 60 / bpm  # uma semínima
    total = 16.0
    x = np.zeros(int((total + 1) * TX))

    def soma(i, y, g):
        k = int(i * TX)
        y = y[:len(x) - k]
        x[k:k + len(y)] += g * y
    midi = lambda n: 440 * 2 ** ((n - 69) / 12)

    def sanfona(n, d):
        t = t_(d)
        y = sum((np.sign(np.sin(2 * np.pi * midi(n) * k * t)) * 0.5 + np.sin(2 * np.pi * midi(n) * k * 1.003 * t)) / k for k in (1, 2, 3))
        return suave(y, 5) * envelope(len(t), 0.02, min(0.08, d / 3))
    zab = lambda: np.sin(2 * np.pi * (95 * np.exp(-t_(0.25) * 6) + 45) * t_(0.25)) * np.exp(-t_(0.25) * 14)
    bac = lambda: suave(rng.normal(0, 1, int(0.06 * TX)), 2) * np.exp(-t_(0.06) * 60)
    tri = lambda d: (np.sin(2 * np.pi * 4100 * t_(d)) + 0.6 * np.sin(2 * np.pi * 6300 * t_(d))) * np.exp(-t_(d) * (9 if d > .1 else 40))
    compassos = int(total / (2 * b))
    melodia = [[(72, .5), (76, .5), (79, .5), (76, .5)], [(77, .75), (76, .25), (74, 1)], [(72, .5), (74, .5), (76, .5), (79, .5)], [(82, .5), (79, .5), (77, 1)],
               [(79, .5), (82, .5), (79, .5), (77, .5)], [(76, .75), (74, .25), (72, 1)], [(70, .5), (72, .5), (74, .5), (70, .5)], [(72, 2)]]
    baixo = [48, 53, 48, 46, 48, 53, 46, 48]
    for c in range(compassos):
        i = c * 2 * b
        soma(i, zab(), 1.0), soma(i + .75 * b, zab(), .7), soma(i + b, bac(), .5)  # baião: tum... tum ta
        soma(i + 1.5 * b, zab(), .45)
        for q in range(8):
            soma(i + q * b / 4, tri(.16 if q % 4 == 2 else .05), .05)
        p = i
        for n, d in melodia[c % 8]:
            soma(p, sanfona(n, d * b * .95), .16)
            p += d * b
        for q in (.5, 1.5):
            for iv in (0, 4, 7):
                soma(i + q * b, sanfona(baixo[c % 8] + 12 + iv, .22), .05)
    x = x[:int(total * TX)]
    return x * envelope(len(x), 0.01, 0.05)




def matinta():
    """Assobio agudo e comprido, três vezes: "Matiiiinta Pereeeira"."""
    p = []
    for dur, a, b in ((0.35, 2100, 2500), (0.75, 2500, 3300), (1.1, 3300, 1900)):
        x = fm(lambda t, a=a, b=b, d=dur: a + (b - a) * (t / d) ** 1.4 + 45 * np.sin(44 * t), dur)
        x = x + suave(rng.normal(0, 1, len(x)), 2) * 0.12
        p += [x * envelope(len(x), 0.03, 0.12), np.zeros(int(0.09 * TX))]
    return eco(np.concatenate(p), 0.23, 0.45)


def boitata():
    """Sopro de fogo: ruído grave que cresce, com estalos de brasa e um chiado de cobra no fim."""
    n = int(2.6 * TX)
    t = np.arange(n) / TX
    fogo = suave(rng.normal(0, 1, n), 60) * 6 + suave(rng.normal(0, 1, n), 14) * 1.2
    fogo *= np.minimum(1, t / 0.9) * np.minimum(1, (2.6 - t) / 0.7) * (1 + 0.35 * np.sin(2 * np.pi * 7 * t))
    est = np.zeros(n)
    for i in rng.integers(int(0.2 * TX), n - 600, 38):
        k = int(rng.integers(120, 500))
        est[i:i + k] += rng.normal(0, 1, k) * np.exp(-np.arange(k) / (k / 5)) * rng.uniform(0.4, 1.4)
    chiado = np.diff(rng.normal(0, 1, n + 1)) * np.clip((t - 1.2) / 0.3, 0, 1) * np.clip((2.4 - t) / 0.5, 0, 1) * 0.28
    return fogo + est + chiado


def anhanga():
    """Bramido de veado que vira sino: some no ar."""
    n = int(3.0 * TX)
    t = np.arange(n) / TX
    f = 210 + 60 * np.sin(np.pi * np.minimum(1, t / 1.1)) + 5 * np.sin(2 * np.pi * 5.5 * t)
    fase = 2 * np.pi * np.cumsum(f) / TX
    bram = sum(np.sin(k * fase) / k for k in range(1, 6)) * np.minimum(1, t / 0.12) * np.exp(-np.maximum(0, t - 0.8) * 4)
    sino = sum(a * np.sin(2 * np.pi * h * t) * np.exp(-t * q) for h, a, q in ((622, 0.5, 1.2), (933, 0.3, 1.6), (1397, 0.2, 2.2)))
    return eco(bram * 0.6 + sino * np.minimum(1, t / 0.5), 0.27, 0.4)


def jaci():
    """Luar: notas de cristal subindo."""
    n = int(3.2 * TX)
    x = np.zeros(n)
    for i, f in enumerate((587, 740, 880, 1175, 1480)):
        a = int(i * 0.22 * TX)
        t = np.arange(n - a) / TX
        x[a:] += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 2.2) * np.minimum(1, t / 0.01)
    x[-int(0.3 * TX):] *= np.linspace(1, 0, int(0.3 * TX))
    return eco(x, 0.2, 0.35)


def capelobo():
    """Grito rouco que sobe e quebra, com o sopro do focinho no fim."""
    dur = 2.2
    x = fm(lambda t: 170 + 330 * np.sin(np.pi * min(1, t / 1.5)) + 26 * np.sin(2 * np.pi * 34 * t), dur, 0.8)
    r = suave(rng.normal(0, 1, len(x)), 4)
    t = t_(dur)
    sopro = r * np.maximum(0, t - 1.4) * 2.5
    return eco(np.tanh(2.2 * (x * np.minimum(1, np.maximum(0, 1.7 - t) * 3) * 0.7 + r * 0.7 + sopro)) * envelope(len(x), 0.08, 0.6), 0.2, 0.4)


def ipupiara():
    """Rugido grave debaixo d'água, com bolhas subindo."""
    dur = 2.4
    t = t_(dur)
    x = fm(lambda u: 62 + 30 * np.sin(np.pi * min(1, u / 1.8)) + 9 * np.sin(2 * np.pi * 17 * u), dur, 1.6)
    r = suave(rng.normal(0, 1, len(x)), 14)
    bolhas = np.zeros(len(x))
    for q in np.linspace(0.3, 2.0, 16):
        m = (t >= q) & (t < q + 0.07)
        bolhas[m] += np.sin(2 * np.pi * (320 + 2600 * (t[m] - q)) * (t[m] - q)) * np.sin(np.pi * (t[m] - q) / 0.07) * 0.35
    return eco(np.tanh(2.4 * x + 1.6 * r) * envelope(len(x), 0.15, 0.7) + bolhas, 0.25, 0.4)


def buzio():
    """Búzio soprado: uma nota longa e redonda que sobe um pouco, com ar."""
    dur = 3.0
    x = fm(lambda u: 196 + 24 * min(1, u / 0.5) + 2.5 * np.sin(2 * np.pi * 5 * u), dur, 0.35)
    r = suave(rng.normal(0, 1, len(x)), 6)
    return eco((x + 0.12 * r) * envelope(len(x), 0.35, 0.9), 0.35, 0.45)


def uirapuru():
    """Canto de flauta: frases curtas, com saltos grandes e pausas, como quem conversa sozinho na mata."""
    frases = [[(1320, .22), (1760, .30), (1480, .16), (2217, .42)], [(1976, .18), (1480, .24), (1661, .50)], [(1320, .16), (1661, .16), (1976, .16), (2637, .55)], [(2217, .20), (1760, .22), (1320, .60)]]
    partes = []
    for frase in frases:
        for f, d in frase:
            v = fm(lambda t, f=f, d=d: f * (1 - 0.035 * np.exp(-t / 0.02)) + 14 * np.sin(2 * np.pi * 6.5 * t) * min(1, t / 0.25), d, 0.10)
            v = v + suave(rng.normal(0, 1, len(v)), 2) * 0.05  # sopro
            partes += [v * envelope(len(v), 0.018, min(0.09, d / 3)), np.zeros(int(0.035 * TX))]
        partes.append(np.zeros(int(0.42 * TX)))
    return eco(np.concatenate(partes), 0.21, 0.42, 5)


def onca_boi():
    """Esturro de onça que termina em mugido."""
    d = 2.6
    t = t_(d)
    esturro = fm(lambda t: 78 + 22 * np.sin(2 * np.pi * 0.9 * t), d, 0.9) * (0.45 + 0.55 * np.sin(2 * np.pi * 17 * t) ** 2)
    ar = suave(rng.normal(0, 1, len(t)), 14) * 2.2 * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * t) ** 2)
    x = (esturro + ar) * envelope(len(t), 0.12, 0.9)
    m = fm(lambda t: 118 + 62 * np.sin(np.pi * min(1, t / 1.7)), 1.7, 0.8)
    m = m * envelope(len(m), 0.25, 0.5) * 0.9
    y = np.zeros(int(3.4 * TX))
    y[:len(x)] += x
    y[int(1.6 * TX):int(1.6 * TX) + len(m)] += m
    return eco(y, 0.17, 0.35)


SONS = {  # nome: (função, categoria, alcance, volume)
    "assobio": (assobio, "hostile", 48, 0.9), "canto_iara": (canto_iara, "hostile", 40, 0.9), "mosquito": (mosquito, "neutral", 8, 0.7),
    "rabeta": (rabeta, "neutral", 32, 0.7), "mapinguari": (mapinguari, "hostile", 64, 1.0), "mata_dia": (mata_dia, "ambient", 16, 0.6),
    "mata_noite": (mata_noite, "ambient", 16, 0.6), "festa": (festa, "record", 48, 0.8),
    "matinta": (matinta, "hostile", 64, 0.9), "boitata": (boitata, "hostile", 48, 1.0), "anhanga": (anhanga, "neutral", 48, 0.8), "jaci": (jaci, "player", 16, 0.8), "capelobo": (capelobo, "hostile", 64, 1.0),
    "ipupiara": (ipupiara, "hostile", 48, 1.0), "buzio": (buzio, "player", 48, 0.9),
    "uirapuru": (uirapuru, "neutral", 40, 0.9), "onca_boi": (onca_boi, "hostile", 64, 1.0),
}

if __name__ == "__main__":
    pasta = os.path.join(R, "RP/sounds/am")
    os.makedirs(pasta, exist_ok=True)
    defs = {}
    for nome, (f, cat, alcance, vol) in SONS.items():
        defs[f"am.{nome}"] = {"category": cat, "max_distance": float(alcance), "sounds": [{"name": f"sounds/am/{nome}", "volume": vol}]}
        if os.path.exists(os.path.join(pasta, nome + ".ogg")) and "--tudo" not in sys.argv:
            continue  # já feito; --tudo refaz todos
        x = f()
        x = x / np.max(np.abs(x)) * 0.85
        wav = os.path.join(pasta, nome + ".wav")
        with wave.open(wav, "wb") as h:
            h.setnchannels(1), h.setsampwidth(2), h.setframerate(TX)
            h.writeframes((x * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libvorbis", "-q:a", "2", wav[:-4] + ".ogg"], check=True)
        os.remove(wav)
        print(f"am.{nome}: {len(x) / TX:.1f} s, {os.path.getsize(wav[:-4] + '.ogg') / 1024:.0f} KB")
    with open(os.path.join(R, "RP/sounds/sound_definitions.json"), "w", encoding="utf8") as h:
        json.dump({"format_version": "1.20.20", "sound_definitions": defs}, h, indent=2)
        h.write("\n")
