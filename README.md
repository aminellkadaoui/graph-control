# Graph Control

**Set the Graph right inside Premiere Pro.** Free and open source.

Graph Control changes the Easing of the Keyframes you already have. It never adds a Keyframe, never deletes one and never moves one, so your timing stays yours. After every change it shows the Keyframe count before and after.

![The Graph Control panel](docs/panel.png)

[اقرأها بالعربية](#بالعربية) · [Website](https://aminellkadaoui.com/graph-control/) · [Download](https://github.com/aminellkadaoui/graph-control/releases/latest)

## What it does

- **Speed and Value Graph.** Drag on the Graph, or use the In and Out sliders (0–100%), then press **Apply**.
- **Nine Presets**, and a **+** button that saves your own.
- **Read the Graph** from the selected clip, or **Copy**, **Paste** and **Reverse** it.
- **Choose the moves** it changes: Scale, Position and so on.
- On a move with more than two Keyframes, change all of it or only the part under the playhead (Premiere version).
- Hold Keyframes are left alone.
- No account and no internet connection needed. The code makes no network requests.

## Versions

| | Needs | Status |
|---|---|---|
| Premiere Pro (UXP) | Premiere Pro 2027 (27.0) or newer | Used on a Mac |
| After Effects (CEP) | After Effects 2019 (16.0) or newer | Used on a Mac, not signed (see below) |

Windows has not been tested for either one. If you try it, please open an issue and tell us how it went.

The buttons are in English. The short status messages, the tooltips and the switch between the whole move and the playhead are in Arabic for now.

## Install in Premiere Pro

1. Download `Graph-Control.ccx` from the [latest release](https://github.com/aminellkadaoui/graph-control/releases/latest), or [from the website](https://aminellkadaoui.com/graph-control/download/Graph-Control.ccx) if your network blocks GitHub downloads.
2. Double-click it. The Creative Cloud app opens and warns you that the plugin does not come from Adobe's marketplace. Press **Install**.
3. In Premiere: **Window › UXP Plugins › Graph Control**.

Select a clip that has at least two Keyframes, pick a Preset or shape the Graph, and press **Apply**.

## Install in After Effects

This version is not signed, so After Effects ignores it until you allow unsigned extensions. That setting covers **every** unsigned extension on your computer, not only this one, so skip this part if you are not comfortable with it.

1. Close After Effects. Download `Graph-Control-After-Effects.zip` from the latest release, or [from the website](https://aminellkadaoui.com/graph-control/download/Graph-Control-After-Effects.zip), and unzip it.
2. Move the folder `com.amine.graphcontrol` here (create `extensions` if it is missing):
   - Mac: `~/Library/Application Support/Adobe/CEP/extensions/`
   - Windows: `%APPDATA%\Adobe\CEP\extensions\`
3. Allow unsigned extensions. The number depends on your After Effects version, so set all of them:
   - Mac, in Terminal: `for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done`
   - Windows, in the Registry Editor: under `HKEY_CURRENT_USER\Software\Adobe\CSXS.9` (then 10, 11, 12 and 13) add a **String** named `PlayerDebugMode` with the value `1`.
4. Open After Effects: **Window › Extensions › Graph Control**.

To undo step 3 on a Mac, run the same line with `0` instead of `1`.

## How it works in Premiere

Premiere's plugin API can read and add Keyframes, but it cannot set how strongly they ease. So Graph Control writes a small helper project with the exact easing you asked for, opens it, checks the resulting curve, copies that easing onto your own Keyframes and closes the helper again. If the check fails, your clip is not touched. The whole change is one step in Undo.

Very complex Position paths are refused instead of being changed inexactly, and audio is skipped.

## Build it yourself

You need a Mac (or any system with `zsh`, `zip` and Node.js).

```bash
./build.sh
```

It runs the tests, then makes in `dist/`:

- `Premiere/Graph-Control.ccx`
- `After Effects/com.amine.graphcontrol/` and `Graph-Control-After-Effects.zip`

| Folder | What is in it |
|---|---|
| `ui/` | The panel both apps share |
| `premiere/` | The Premiere side: reading, checking and applying the easing |
| `after-effects/` | The After Effects side |
| `tests/` | Tests that run without Adobe apps |

## More for After Effects

Graph Control does one thing. If you work in After Effects, [Fast Workflow Pro](https://aminellkadaoui.com/fast-workflow-pro/) is my full extension for it, and you can try it free for 21 days.

---

<div dir="rtl">

## بالعربية

**اضبط الـGraph مباشرة داخل Premiere.** إضافة مجانية ومفتوحة المصدر.

تغيّر Graph Control الـEasing على الـKeyframes التي وضعتها أنت. لا تضيف Keyframe ولا تحذفه ولا تحرّكه، فيبقى توقيتك كما هو. وبعد كل تعديل ترى عدد الـKeyframes قبله وبعده.

### ماذا تفعل

- **Speed وValue:** اسحب على الـGraph أو استخدم In وOut، ثم اضغط **Apply**.
- **تسعة Presets** جاهزة، وزر **+** يحفظ الـGraph الخاص بك.
- تقرأ الـGraph من المقطع المحدد، وتنسخه وتلصقه وتعكسه.
- تختار الحركات التي يصلها التعديل: Scale أو Position أو غيرهما.
- في الحركة التي فيها أكثر من اثنين من الـKeyframes، تعدّلها كلها أو الجزء الذي يقف عليه المؤشر فقط (نسخة Premiere).
- لا حساب ولا إنترنت.

### التثبيت في Premiere

تحتاج Premiere Pro 2027 أو أحدث.

1. حمّل `Graph-Control.ccx` من [آخر إصدار](https://github.com/aminellkadaoui/graph-control/releases/latest)، أو [من الموقع](https://aminellkadaoui.com/graph-control/download/Graph-Control.ccx) إذا كانت شبكتك تمنع التحميل من GitHub.
2. اضغط عليه مرتين فيفتح Creative Cloud. ستظهر رسالة لأن الإضافة من خارج متجر Adobe، فاضغط **Install**.
3. داخل Premiere: ‏**Window › UXP Plugins › Graph Control**.

حدّد مقطعًا فيه اثنان من الـKeyframes على الأقل، واختر Preset أو عدّل الـGraph، ثم اضغط **Apply**.

### التثبيت في After Effects

هذه النسخة غير موقّعة، فلا يفتحها After Effects إلا إذا سمحت بالإضافات غير الموقّعة. هذا السماح يشمل **كل** إضافة غير موقّعة على جهازك، فلا تفعله إن لم تكن مرتاحًا له. الخطوات والأوامر مكتوبة في قسم [Install in After Effects](#install-in-after-effects).

### ملاحظات

- جرّبناها على ماك فقط، ولم نجرّبها على ويندوز بعد.
- الأزرار بالإنجليزية كما في Premiere، والرسائل القصيرة بالعربية.
- إذا واجهت مشكلة، اكتبها في صفحة Issues.

</div>

---

## License

The code is under the [MIT License](LICENSE). The IBM Plex Sans Arabic font in `ui/fonts/` has its own licence, the [SIL Open Font License](ui/fonts/OFL.txt).

Premiere Pro and After Effects are trademarks of Adobe. Graph Control is not made by Adobe or connected to it.
