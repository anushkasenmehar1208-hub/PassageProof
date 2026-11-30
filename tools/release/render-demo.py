"""Build a private narrated screenshot walkthrough, not a live screen recording."""
from pathlib import Path
import json, subprocess, math
out=Path(".toolchains/p7-demo")
scenes=json.loads((out/"scenes.json").read_text())["scenes"]
def run(args):
    subprocess.run(args,check=True,stdout=subprocess.DEVNULL)
def duration(path):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(path)]))
parts=[]
for i,scene in enumerate(scenes,1):
    base=out/f"scene-{i:02d}"
    audio=base.with_suffix(".aiff")
    video=base.with_suffix(".mp4")
    run(["say","-r","165","-o",str(audio),scene["narration"]])
    sec=math.ceil(duration(audio)+0.7)
    run(["ffmpeg","-y","-v","error","-loop","1","-framerate","24","-i",scene["path"],"-i",str(audio),"-vf","scale=1440:1000,setsar=1","-af","apad","-t",str(sec),"-c:v","libx264","-preset","ultrafast","-crf","22","-pix_fmt","yuv420p","-c:a","aac","-b:a","96k","-movflags","+faststart",str(video)])
    parts.append(video)
concat=out/"concat.txt"
concat.write_text("".join(f"file '{p.resolve()}'\n" for p in parts))
target=out/"PassageProof-demo-DRAFT.mp4"
run(["ffmpeg","-y","-v","error","-f","concat","-safe","0","-i",str(concat),"-c","copy","-movflags","+faststart",str(target)])
d=duration(target)
assert 120<=d<=240, f"Duration outside 2–4 minute rule: {d}"
print(f"Private narrated screenshot draft: {target}, {d:.2f} seconds, {target.stat().st_size} bytes")
