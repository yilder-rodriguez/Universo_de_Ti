#!/usr/bin/env python3
"""
==============================================================================
  UNIVERSO DE TI — generar_sonidos.py
  Crea TODOS los sonidos del proyecto con matemáticas (síntesis):
  nada de descargar audios con derechos de autor.

    musica.mp3   ambiente melancólico del sistema solar (loop)
    vacio.mp3    drone oscuro del "universo sin ti" (loop)
    renacer.mp3  final: música luminosa con campanitas (loop)
    piano.mp3    final: piano suave (loop)
    epica.mp3    final: épica con tambores (loop)
    tecla.mp3    teclado de la terminal
    whoosh.mp3   viento al volar la cámara
    latido.mp3   corazón (lub-dub)
    boom.mp3     la explosión de la Tierra
    bigbang.mp3  el Big Bang
    clic.mp3     botón

  USO:
      pip install numpy
      python scripts/generar_sonidos.py
  Requiere ffmpeg para convertir a .mp3 (si no está, deja los .wav).
==============================================================================
"""
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
SALIDA = Path(__file__).resolve().parent.parent / "frontend" / "audio"
rng = np.random.default_rng(7)


# ----------------------------------------------------------------------------
#  Herramientas básicas
# ----------------------------------------------------------------------------
def tiempo(seg):
    return np.arange(int(seg * SR)) / SR


def nota(nombre):
    """'A3' -> frecuencia en Hz"""
    nombres = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3,
               "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    letra, octava = nombre[:-1], int(nombre[-1])
    return 440.0 * 2 ** ((nombres[letra] + (octava - 4) * 12) / 12)


def paso_bajo(x, corte):
    """Filtro paso-bajo de un polo. corte puede ser número o arreglo (filtro que se mueve)."""
    corte = np.broadcast_to(np.asarray(corte, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * corte / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def paso_bajo_rapido(x, corte):
    """Paso-bajo fijo usando FFT (para señales largas)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / corte) ** 4)
    return np.fft.irfft(X, len(x))


def reverb(x, segundos=2.5, mezcla=0.35):
    """Reverb por convolución con ruido que decae (en estéreo)."""
    n = int(segundos * SR)
    t = np.arange(n) / SR
    salida = []
    for canal in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 4.5 / segundos)
        ir = paso_bajo_rapido(ir, 6000)
        ir /= np.sqrt(np.sum(ir ** 2))
        L = len(x) + n
        y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[: len(x)]
        salida.append(x * (1 - mezcla) + y * mezcla)
    return np.stack(salida, axis=1)


def envolvente(n, ataque, caida):
    e = np.ones(n)
    a = int(ataque * SR)
    c = int(caida * SR)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if c:
        e[-c:] *= np.linspace(1, 0, c) ** 2
    return e


def normalizar(x, pico=0.9):
    m = np.max(np.abs(x))
    return x if m == 0 else x / m * pico


def a_estereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def loop_perfecto(x, cruce=3.0):
    """Mezcla el final con el principio para que el loop no se note."""
    n = int(cruce * SR)
    x = x.copy()
    f = np.linspace(0, 1, n)[:, None] if x.ndim == 2 else np.linspace(0, 1, n)
    x[:n] = x[:n] * f + x[-n:] * (1 - f)
    return x[:-n]


def guardar(nombre, x):
    x = a_estereo(normalizar(x))
    SALIDA.mkdir(parents=True, exist_ok=True)
    wav = SALIDA / f"{nombre}.wav"
    datos = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(datos.tobytes())
    if shutil.which("ffmpeg"):
        mp3 = SALIDA / f"{nombre}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                        "-codec:a", "libmp3lame", "-q:a", "3", str(mp3)], check=True)
        wav.unlink()
        print(f"  ✓ {mp3.name}")
    else:
        print(f"  ✓ {wav.name}  (instala ffmpeg para tener .mp3)")


# ----------------------------------------------------------------------------
#  Instrumentos
# ----------------------------------------------------------------------------
def pad(frecuencias, dur, brillo=1.0):
    """Colchón suave: varias ondas un poco desafinadas (efecto coro)."""
    t = tiempo(dur)
    x = np.zeros_like(t)
    for f in frecuencias:
        for desafine in (-0.15, 0.0, 0.17):
            ff = f * 2 ** (desafine / 12)
            fase = rng.uniform(0, 2 * np.pi)
            x += np.sin(2 * np.pi * ff * t + fase)
            x += 0.35 * brillo * np.sin(2 * np.pi * 2 * ff * t + fase)
            x += 0.12 * brillo * np.sin(2 * np.pi * 3 * ff * t + fase)
    tremolo = 1 + 0.08 * np.sin(2 * np.pi * 0.2 * t)
    return x * tremolo * envolvente(len(t), dur * 0.35, dur * 0.4)


def campana(f, dur=2.5):
    t = tiempo(dur)
    x = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.01 * f * t)
         + 0.25 * np.sin(2 * np.pi * 3.98 * f * t) * np.exp(-t * 3))
    return x * np.exp(-t * 2.2) * envolvente(len(t), 0.004, 0.05)


def ruido_marron(n):
    r = np.cumsum(rng.standard_normal(n))
    r -= paso_bajo_rapido(r, 20)     # quita la deriva
    return normalizar(r, 1)


def mezclar_en(destino, sonido, inicio):
    i = int(inicio * SR)
    fin = min(len(destino), i + len(sonido))
    destino[i:fin] += sonido[: fin - i]


# ----------------------------------------------------------------------------
#  Sonidos
# ----------------------------------------------------------------------------
def musica():
    """Am – F – C – G, lento y melancólico."""
    acordes = [["A2", "E3", "A3", "C4", "E4"], ["F2", "C3", "A3", "C4", "F4"],
               ["C3", "G3", "C4", "E4", "G4"], ["G2", "D3", "B3", "D4", "G4"]]
    dur_acorde = 8.0
    total = dur_acorde * len(acordes) + 3
    x = np.zeros(int(total * SR))
    for i, a in enumerate(acordes):
        mezclar_en(x, pad([nota(n) for n in a], dur_acorde + 3, 0.8), i * dur_acorde)
    # notas sueltas lejanas
    melodia = ["E5", "C5", "A4", "G4", "A4", "C5", "D5", "B4"]
    for i, n in enumerate(melodia):
        mezclar_en(x, campana(nota(n), 4) * 0.35, 2 + i * 4)
    x = paso_bajo_rapido(x, 2400)
    return loop_perfecto(reverb(normalizar(x), 3.5, 0.45))


def vacio():
    """Drone grave + viento oscuro."""
    dur = 24
    t = tiempo(dur + 3)
    x = 0.6 * np.sin(2 * np.pi * 55 * t) + 0.3 * np.sin(2 * np.pi * 55.4 * t) + 0.2 * np.sin(2 * np.pi * 82.4 * t)
    viento = paso_bajo_rapido(rng.standard_normal(len(t)), 400) * 4
    viento *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t)
    x = x * (0.8 + 0.2 * np.sin(2 * np.pi * 0.1 * t)) + viento * 0.5
    return loop_perfecto(reverb(normalizar(x), 4, 0.5))


def renacer():
    """C – G – Am – F luminoso con arpegio de campanitas."""
    acordes = [["C3", "G3", "C4", "E4", "G4"], ["G2", "D3", "G3", "B3", "D4"],
               ["A2", "E3", "A3", "C4", "E4"], ["F2", "C3", "F3", "A3", "C4"]]
    dur_acorde = 6.0
    total = dur_acorde * len(acordes) + 3
    x = np.zeros(int(total * SR))
    for i, a in enumerate(acordes):
        mezclar_en(x, pad([nota(n) for n in a], dur_acorde + 3, 1.0) * 0.7, i * dur_acorde)
        arpegio = [nota(n) * 2 for n in a[1:]] + [nota(a[2]) * 4]
        for k in range(12):
            f = arpegio[(k * 2) % len(arpegio)] if k % 3 else arpegio[k % len(arpegio)]
            mezclar_en(x, campana(f, 2.2) * 0.4, i * dur_acorde + k * 0.5)
    x = paso_bajo_rapido(x, 6000)
    return loop_perfecto(reverb(normalizar(x), 3, 0.4))


def whoosh():
    dur = 2.4
    t = tiempo(dur)
    corte = 300 + 3500 * np.sin(np.pi * t / dur) ** 2
    x = paso_bajo(rng.standard_normal(len(t)), corte)
    x -= paso_bajo(x, 150)
    x *= np.sin(np.pi * t / dur) ** 1.5
    return reverb(normalizar(x), 1.2, 0.3)


def latido():
    dur = 1.0
    t = tiempo(dur)
    def golpe(inicio, f, fuerza):
        tt = np.clip(t - inicio, 0, None)
        on = t >= inicio
        return on * fuerza * np.sin(2 * np.pi * f * tt * (1 - 0.3 * tt)) * np.exp(-tt * 22)
    x = golpe(0.0, 58, 1.0) + golpe(0.26, 52, 0.75)
    x = np.tanh(x * 2.2)
    return reverb(normalizar(x), 1.0, 0.18)


def boom():
    dur = 6.5
    t = tiempo(dur)
    # sub-grave que cae de 90 a 28 Hz
    f = 28 + 62 * np.exp(-t * 2.5)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 0.9)
    # golpe de ruido
    golpe = paso_bajo_rapido(rng.standard_normal(len(t)), 900) * np.exp(-t * 3.5) * 6
    # estruendo largo
    estruendo = ruido_marron(len(t)) * np.exp(-t * 0.7) * 0.8
    # crujidos (escombros)
    crujidos = (rng.random(len(t)) < 0.0018) * rng.standard_normal(len(t)) * np.exp(-t * 1.2) * 4
    crujidos = paso_bajo_rapido(crujidos, 2500)
    x = sub * 1.2 + golpe + estruendo + crujidos
    x[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    x = np.tanh(x * 1.6)
    return reverb(normalizar(x), 3.5, 0.35)


def bigbang():
    dur = 9.0
    t = tiempo(dur)
    x = np.zeros_like(t)
    # 1) succión que crece (ruido al revés) durante 1.3 s
    pre = 1.3
    n = int(pre * SR)
    sub = rng.standard_normal(n) * np.linspace(0, 1, n) ** 3
    x[:n] += paso_bajo(sub, np.linspace(200, 6000, n)) * 1.5
    # 2) el golpe
    tt = np.clip(t - pre, 0, None)
    on = t >= pre
    x += on * np.sin(2 * np.pi * (30 + 80 * np.exp(-tt * 4)) * tt) * np.exp(-tt * 0.8) * 1.4
    x += on * paso_bajo_rapido(rng.standard_normal(len(t)), 5000) * np.exp(-tt * 1.8) * 1.2
    # 3) brillo celestial (acorde de Do mayor muy agudo que se apaga)
    for f in (nota("C5"), nota("E5"), nota("G5"), nota("C6"), nota("E6")):
        x += on * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 0.45) * 0.18 * (1 - np.exp(-tt * 8))
    x = np.tanh(x * 1.3)
    return reverb(normalizar(x), 5, 0.45)


def clic():
    t = tiempo(0.4)
    x = np.sin(2 * np.pi * 1320 * t) * np.exp(-t * 18) + 0.5 * np.sin(2 * np.pi * 1980 * t) * np.exp(-t * 25)
    return reverb(normalizar(x), 0.8, 0.3)



def nota_piano(f, dur=3.0, fuerza=1.0):
    """Piano sencillo: armónicos que se apagan a distinta velocidad + golpe del martillo."""
    t = tiempo(dur)
    x = np.zeros_like(t)
    for k, (amp, caida) in enumerate([(1.0, 1.6), (0.45, 2.4), (0.25, 3.2), (0.12, 4.5), (0.06, 6.0)], start=1):
        x += amp * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * caida)
    martillo = rng.standard_normal(len(t)) * np.exp(-t * 90) * 0.08
    return (x + martillo) * fuerza * envolvente(len(t), 0.003, 0.3)


def piano():
    """F – C – Dm – Bb en arpegios lentos, íntimo."""
    acordes = [["F2", "C3", "F3", "A3", "C4", "F4"], ["C2", "G2", "C3", "E3", "G3", "C4"],
               ["D2", "A2", "D3", "F3", "A3", "D4"], ["A#1", "F2", "A#2", "D3", "F3", "A#3"]]
    melodia = [["A4", "C5"], ["G4", "E4"], ["F4", "A4"], ["D4", "F4"]]
    paso = 0.42
    dur_acorde = paso * 16
    total = dur_acorde * len(acordes) + 3
    x = np.zeros(int(total * SR))
    for i, a in enumerate(acordes):
        base = i * dur_acorde
        mezclar_en(x, nota_piano(nota(a[0]), 6, 0.9), base)
        patron = [1, 2, 3, 4, 5, 4, 3, 2] * 2
        for k, idx in enumerate(patron):
            mezclar_en(x, nota_piano(nota(a[idx]) * 2, 3, 0.35 + 0.1 * (k % 4 == 0)), base + k * paso)
        for k, n in enumerate(melodia[i]):
            mezclar_en(x, nota_piano(nota(n) * 2, 4, 0.5), base + k * dur_acorde / 2 + paso)
    x = paso_bajo_rapido(x, 5000)
    return loop_perfecto(reverb(normalizar(x), 3, 0.38))


def tambor(dur=1.6, f0=70):
    t = tiempo(dur)
    f = f0 * (1 + 1.5 * np.exp(-t * 30))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
    x += paso_bajo_rapido(rng.standard_normal(len(t)), 1200) * np.exp(-t * 25) * 0.6
    return np.tanh(x * 1.8)


def epica():
    """Am – F – C – G con cuerdas grandes y tambores tipo taiko."""
    acordes = [["A2", "E3", "A3", "C4", "E4", "A4"], ["F2", "C3", "F3", "A3", "C4", "F4"],
               ["C3", "G3", "C4", "E4", "G4", "C5"], ["G2", "D3", "G3", "B3", "D4", "G4"]]
    dur_acorde = 6.0
    total = dur_acorde * len(acordes) + 3
    x = np.zeros(int(total * SR))
    for i, a in enumerate(acordes):
        mezclar_en(x, pad([nota(n) for n in a], dur_acorde + 3, 1.6) * 0.6, i * dur_acorde)
        mezclar_en(x, pad([nota(a[0]) / 2], dur_acorde + 2, 0.5) * 0.5, i * dur_acorde)
        for k, (cuando, fuerza) in enumerate([(0, 1.0), (1.5, 0.6), (3.0, 0.9), (4.25, 0.5), (4.75, 0.7)]):
            mezclar_en(x, tambor() * fuerza * 0.9, i * dur_acorde + cuando)
    x = paso_bajo_rapido(x, 7000)
    return loop_perfecto(reverb(normalizar(x), 2.5, 0.3))


def tecla():
    t = tiempo(0.09)
    x = paso_bajo_rapido(rng.standard_normal(len(t)), 4000) * np.exp(-t * 120)
    x += np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 200) * 0.4
    return normalizar(x)


# ----------------------------------------------------------------------------
if __name__ == "__main__":
    print(f"Generando sonidos en {SALIDA} ...")
    for nombre, f in [("clic", clic), ("latido", latido), ("whoosh", whoosh), ("boom", boom),
                      ("bigbang", bigbang), ("vacio", vacio), ("musica", musica), ("renacer", renacer),
                      ("piano", piano), ("epica", epica), ("tecla", tecla)]:
        guardar(nombre, f())
    print("Listo ✦")
