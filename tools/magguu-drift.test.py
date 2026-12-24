#!/usr/bin/env python3
"""Regression tests for tools/magguu-drift.py pack checks (stdlib only, no network).

Run: python3 tools/magguu-drift.test.py   (exit 0 = all checks pass)
"""
import base64
import importlib.util
import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("magguu_drift", ROOT / "tools" / "magguu-drift.py")
assert spec is not None and spec.loader is not None
drift = importlib.util.module_from_spec(spec)
spec.loader.exec_module(drift)
FOREVER_SRC = getattr(drift, "FOREVER_SRC", "utils/foreverWowup.ts")
FOREVER_LUA = getattr(drift, "FOREVER_LUA", "Game/Camelot/Modules/Data/AddOns/WowUp.lua")

fails = 0


def check(name, ok, detail=""):
    global fails
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else f"  -> {detail}"))
    if not ok:
        fails += 1


REAL_READ = drift.read
FOREVER_TS = REAL_READ(str(ROOT / "utils" / "foreverWowup.ts"))


def run_packs(files, env_dir=None):
    """Run check_packs on in-memory files; utils/foreverWowup.ts comes from the real repo."""
    drift.findings.clear()
    contents = {k: v.split("\n") for k, v in files.items()}
    contents.setdefault(FOREVER_SRC, FOREVER_TS)

    def fake_read(path):
        if path in contents:
            return contents[path]
        if env_dir and path.startswith(env_dir):
            return REAL_READ(path)
        return None

    old_env = os.environ.get("MAGGUUUI_DIR")
    os.environ["MAGGUUUI_DIR"] = env_dir or "/nonexistent-magguuui"
    setattr(drift, "read", fake_read)
    try:
        drift.check_packs(list(contents), drift.REPOS["website"])
    finally:
        setattr(drift, "read", REAL_READ)
        if old_env is None:
            os.environ.pop("MAGGUUUI_DIR", None)
        else:
            os.environ["MAGGUUUI_DIR"] = old_env
    return list(drift.findings)


FOREVER_GUIDE = (
    "<p>Copy the packs (WowUp 2.24.1 or newer). Starter: EllesmereUI, MagguuUI, BigWigs, BigWigs Forever, LittleWigs.\n"
    "  Optional: Auctionator, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber, "
    "Polestar Guides, OneForAll - Forever, Layer-Swap.\n</p>"
)
RETAIL_LINE = (
    "- **WowUp starter:** EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, EXCore. **Optional:** "
    "BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, "
    "Whisper Messenger, Waypoint UI, GTFO, Auctionator, Smart Reminders.\n"
)

# 1. The Forever guide copy from 839430b is clean (was: Retail expectation -> 2 errors + 1 warning).
out = run_packs({"pages/forever/guide.vue": FOREVER_GUIDE})
check("forever guide lists match the Forever packs", out == [], out)

# 2. A Forever list that still has Northern Sky in the Starter is an error.
out = run_packs({"pages/forever/guide.vue": FOREVER_GUIDE.replace("LittleWigs.", "LittleWigs, Northern Sky Raid Tools.")})
check("forever starter with Northern Sky is an error",
      any(f[2] == "ERROR" and "Forever starter" in f[4] and "northernsky" in f[4] for f in out), out)

# 2b. BigWigs Forever is its own addon: missing, or replaced by a second BigWigs, is an error that names it.
for label, text in (("missing", "BigWigs, LittleWigs."), ("replaced by a second BigWigs", "BigWigs, BigWigs, LittleWigs.")):
    out = run_packs({"pages/forever/guide.vue": FOREVER_GUIDE.replace("BigWigs, BigWigs Forever, LittleWigs.", text)})
    check(f"forever starter with BigWigs Forever {label} is an error",
          any(f[2] == "ERROR" and "Forever starter" in f[4] and "bigwigsforever" in f[4] for f in out), out)

# 3. A Forever optional list missing Layer-Swap is an error (exact set, not a subset).
out = run_packs({"pages/forever/guide.vue": FOREVER_GUIDE.replace(", Layer-Swap", "")})
check("forever optional missing Layer-Swap is an error",
      any(f[2] == "ERROR" and "Forever optional" in f[4] and "layerswap" in f[4] for f in out), out)

# 4. "Forever" earlier on the line marks a list as Forever outside pages/forever.
line = "- **WoW Forever WowUp:** Starter: EllesmereUI, MagguuUI, BigWigs, BigWigs Forever, LittleWigs. Optional: Auctionator, Whisper Messenger, " \
       "Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber, Polestar Guides, OneForAll - Forever, Layer-Swap.\n"
out = run_packs({"docs/notes.md": line})
check("a Forever-labelled line outside pages/forever uses the Forever packs", out == [], out)

# 5. Retail stays on the Retail expectation: the current Retail line is clean, a Forever list there is an error.
out = run_packs({"docs/retail.md": RETAIL_LINE})
check("retail line is clean against the Retail packs", out == [], out)
out = run_packs({"docs/retail.md": "Starter: EllesmereUI, MagguuUI, BigWigs, LittleWigs.\n"})
check("a 4-addon starter without Forever context is still a Retail error",
      any(f[2] == "ERROR" and f[4].startswith("starter list") for f in out), out)

# 7. Premade Groups Filter: an error in current Retail copy, exempt only in earlier versions' release notes.
PGF = RETAIL_LINE.replace("Smart Reminders.", "Smart Reminders, Premade Groups Filter.")
out = run_packs({"docs/retail.md": PGF})
check("Premade Groups Filter in current Retail copy is an error",
      any(f[2] == "ERROR" and "premadegroupsfilter" in f[4] for f in out), out)
changelog = "export const CURRENT_ADDON_CHANGELOG = {\n" + RETAIL_LINE + "}\nexport const PREVIOUS_ADDON_CHANGELOGS = [\n" + PGF + "]\n"
out = run_packs({"server/database/defaultAddonChangelog.ts": changelog})
check("earlier release notes may list Premade Groups Filter", out == [], out)
out = run_packs({"server/database/defaultAddonChangelog.ts": changelog.replace(RETAIL_LINE, PGF, 1)})
check("the current release notes are still checked", any("premadegroupsfilter" in f[4] for f in out), out)

# 6. With a MagguuUI checkout, utils/foreverWowup.ts is compared with the decoded Camelot WowUp.lua.
def coll(names):
    return base64.b64encode(json.dumps({"client_type": "Forever", "addons": [{"name": n} for n in names]}).encode()).decode()


with tempfile.TemporaryDirectory() as tmp:
    lua = Path(tmp) / FOREVER_LUA
    lua.parent.mkdir(parents=True)
    starter = ["EllesmereUI", "MagguuUI", "BigWigs (Boss Timers & Tools)",
               "BigWigs_Forever - The Forever content pack for BigWigs", "LittleWigs"]
    optional = ["Auctionator", "Whisper Messenger (WhisperMessenger)", "Waypoint UI", "Talent Tree Tweaks", "GTFO", "BugSack",
                "BugGrabber", "Polestar Guides", "OneForAll - Forever", "Layer-Swap"]
    lua.write_text(f'D.WowUpForever = "{coll(starter)}"\n\nD.WowUpForeverOptional = "{coll(optional)}"\n')
    out = run_packs({}, env_dir=tmp)
    check("foreverWowup.ts matches a MagguuUI WowUp.lua with the same packs", out == [], out)
    lua.write_text(f'D.WowUpForever = "{coll(starter + ["Northern Sky Raid Tools"])}"\n\nD.WowUpForeverOptional = "{coll(optional)}"\n')
    out = run_packs({}, env_dir=tmp)
    check("foreverWowup.ts drifting from MagguuUI WowUp.lua is an error",
          any(f[2] == "ERROR" and "Forever starter" in f[4] and "northernsky" in f[4] for f in out), out)

print("magguu-drift tests: " + ("all checks passed" if not fails else f"{fails} failed"))
sys.exit(1 if fails else 0)
