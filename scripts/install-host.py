"""Install a private rendering service under the current macOS login."""
import json
import os
from pathlib import Path
import plistlib
import re
import secrets
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

os.umask(0o077)
root = Path(__file__).resolve().parent.parent
base = Path.home() / "Library/Application Support/ShxkirStudio"
app = base / "app"
agents = Path.home() / "Library/LaunchAgents"
domain = f"gui/{os.getuid()}"
model = os.getenv("LOCAL_MODEL", "qwen3:4b-instruct")
if sys.platform != "darwin" or len(sys.argv) != 2 or not re.fullmatch(
        r"https://[a-z0-9-]+\.ngrok-free\.dev", sys.argv[1]):
    sys.exit("Usage on macOS: python3 scripts/install-host.py https://YOUR-DOMAIN.ngrok-free.dev")
url = sys.argv[1]
for tool in ["node", "npm", "ffmpeg", "ffprobe", "ngrok"]:
    if not shutil.which(tool):
        sys.exit(f"Missing {tool}")
with urllib.request.urlopen("http://127.0.0.1:11434/api/tags", timeout=4) as r:
    if model not in [m["name"] for m in json.load(r)["models"]]:
        sys.exit(f"Pull {model} with Ollama first")
base.mkdir(mode=0o700, parents=True, exist_ok=True)
agents.mkdir(parents=True, exist_ok=True)
if (base/"url").exists() and (base/"url").read_text().strip() != url:
    sys.exit("Refusing to change the domain of an existing installation")
for f in (base/"jobs").glob("*.json"):
    if json.loads(f.read_text())["status"] in ("queued", "running"):
        sys.exit("Wait for active jobs to finish before upgrading")
if not (base/"key").exists():
    with (base/"key").open("x") as f:
        f.write(secrets.token_urlsafe(40)+"\n")
(base/"key").chmod(0o600)
node = shutil.which("node")
env = dict(HOME=str(Path.home()), VIDEO_STATE_DIR=str(base), LOCAL_MODEL=model, PORT="18876",
           PATH=":".join([str(Path(node).parent),str(Path(shutil.which("ffprobe")).parent),
                          "/opt/homebrew/bin","/usr/local/bin","/usr/bin","/bin","/usr/sbin","/sbin"]))
services = {
    "video": [node, "scripts/video-api.mjs"],
    "tunnel": [shutil.which("ngrok"),"http","127.0.0.1:18876","--url="+url,"--inspect=false","--log=stdout","--log-level=warn"],
}
def label(name):
    return "com.shxkir.studio."+name

for name in reversed(services):
    subprocess.run(["launchctl","bootout",domain+"/"+label(name)],capture_output=True)
for filename in [
    "package.json","package-lock.json","examples/brief.json","scripts/video-api.mjs",
    "scripts/prompt-video.mjs","scripts/verify-video.mjs","creative-automation/Film.jsx",
    "creative-automation/render.mjs","creative-automation/voice.mjs","creative-automation/public/.gitkeep",
]:
    target = app/filename
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(root/filename,target)
subprocess.run(["npm","ci","--no-audit","--no-fund"],cwd=app,check=True)
subprocess.run([str(app/"node_modules/.bin/remotion"),"browser","ensure"],cwd=app,check=True)
for name, args in services.items():
    file = agents/(label(name)+".plist")
    file.write_bytes(plistlib.dumps(dict(Label=label(name),ProgramArguments=args,
        WorkingDirectory=str(app),EnvironmentVariables=env,RunAtLoad=True,KeepAlive=True,
        ThrottleInterval=30,StandardErrorPath=str(base/(name+".err")),
        StandardOutPath=str(base/(name+".log")))))
    subprocess.run(["launchctl","bootstrap",domain,str(file)],check=True)
    address = ("http://127.0.0.1:18876" if name=="video" else url)
    for i in range(30):
        time.sleep(1)
        try:
            with urllib.request.urlopen(urllib.request.Request(address+"/healthz",
                    headers={"ngrok-skip-browser-warning":"true"}),timeout=4) as r:
                if json.load(r).get("status") != "ready":
                    continue
            req = urllib.request.Request(address+"/v1/videos",data=b"{}",headers={"ngrok-skip-browser-warning":"true"})
            try:
                urllib.request.urlopen(req,timeout=4)
                sys.exit("Unexpected access without a token")
            except urllib.error.HTTPError as e:
                if e.code==401:
                    break
        except (OSError,ValueError):
            pass
    else:
        sys.exit("Health or access check failed. Check "+str(base))
    print(name,"ready, anonymous generation denied",flush=True)
(base/"url").write_text(url+"\n")
