#!/usr/bin/env python3
"""Masters a chapter recording for the tapes and measures its sync.

    python3 tools/master_audio.py take.mp3 audio/ar/chapter-1.mp3

This is how the Arabic recordings (v12.11) were made, and it matches the English ones (v9). What it does to the take
(anything ffmpeg can read):
- a 30 ms fade in and a 100 ms fade out, so the silence around the take meets its room tone without a click;
- loudness to about -18.5 LUFS with the true peak under -1.5 dBTP (ffmpeg's loudnorm, measured first, then a limiter at
  -2 dBFS for the odd peak the MP3 would push over);
- 1.9 s of silence in front (the tape's leader, while the screen says LOADING and TRACKING) and 1.4 s after the take;
- mono, 44.1 kHz, 96 kbps MP3.

Then it prints the loudness, the length and the sync to put in STORY (src/01-content.js): [where the story starts after
the spoken chapter title, where the last word ends]. It finds them from the stretches of sound between pauses of at least
a quarter of a second (quieter than -40 dBFS): the first stretch should be the spoken title ("Chapter one. The summer of
maps.", "الفصل الأول · صيف الخرايط"), so check that its length looks like the title. Needs ffmpeg and ffprobe.
"""
import json, re, subprocess, sys

TARGET = -18.0  # loudnorm's dynamic mode lands about half a dB under its target: this comes out near -18.5 LUFS
LEADER, TAIL = 1.9, 1.4  # seconds of silence before and after the take


def ff(*args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *args], capture_output=True, text=True)


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True).stdout
    return float(out)


def master(src, dst):
    fades = f'afade=t=in:d=0.03,afade=t=out:st={duration(src) - 0.1:.3f}:d=0.1'
    ln = f'loudnorm=I={TARGET}:TP=-1.5:LRA=7'
    err = ff('-i', src, '-af', f'{fades},{ln}:print_format=json', '-f', 'null', '-').stderr
    m = json.loads(err[err.rindex('{'):err.rindex('}') + 1])
    ln += (f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
           f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    chain = (f'{fades},{ln},alimiter=limit=0.8:attack=5:release=60:level=false,'
             f'adelay={round(LEADER * 1000)}:all=1,apad=pad_dur={TAIL},asetpts=N/SR/TB')
    r = ff('-v', 'error', '-y', '-i', src, '-af', chain, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', dst)
    if r.returncode:
        sys.exit(r.stderr)


def measure(path):
    err = ff('-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr
    loud = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])
    peak = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', err)[-1])
    end = duration(path)
    err = ff('-i', path, '-af', 'silencedetect=noise=-40dB:d=0.25', '-f', 'null', '-').stderr
    starts = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    sound, t = [], 0.0  # the stretches between the pauses
    for a, b in zip(starts, ends + [end] * (len(starts) - len(ends))):
        if a > t + 0.001:
            sound.append((t, a))
        t = b
    if t < end - 0.001:
        sound.append((t, end))
    sound = [s for s in sound if not (s[1] >= end - 0.01 and s[1] - s[0] < 0.1)]  # the MP3's last frame, not a word
    return loud, peak, end, sound


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    master(sys.argv[1], sys.argv[2])
    loud, peak, end, sound = measure(sys.argv[2])
    print(f'{sys.argv[2]}: {end:.2f} s, {loud:.1f} LUFS, true peak {peak:.1f} dBTP')
    print('  sound at: ' + ', '.join(f'{a:.2f}-{b:.2f}' for a, b in sound[:4]) + ' … ' + f'{sound[-1][0]:.2f}-{sound[-1][1]:.2f}')
    if len(sound) >= 2:
        print(f'  spoken title {sound[0][1] - sound[0][0]:.1f} s; sync: [{sound[1][0]:.1f}, {sound[-1][1]:.1f}]')
