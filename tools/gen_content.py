#!/usr/bin/env python3
"""PLAN.md + bbox-overrides.json → src/content/books.json（每本书的活页清单：在哪一页、哪个位置）。

PLAN.md 表格每行：| id | 节 | 图 | PDF页 | 做什么 | 状态 |
额外的挂载点（同一个实验挂在第二张图上）写在 EXTRA_SPOTS。
"""
import json, re
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from find_bbox import plan_rows

ROOT = Path(__file__).resolve().parent.parent
BOX = json.loads((ROOT / "tools" / "bbox-overrides.json").read_text())
EXTRA_SPOTS = [
    {"lesson": "freespring", "page": 38, "bbox": [101, 166, 153, 289], "label": "图2.1-4 · 翻开活页"},
    {"lesson": "pendulum", "page": 101, "bbox": [138, 236, 386, 416], "label": "图11.4-3 · 翻开活页"},
]
TITLES = {"wuli-8s": "物理 八年级上册", "wuli-8x": "物理 八年级下册", "wuli-9": "物理 九年级全一册", "huaxue-9s": "化学 九年级上册", "huaxue-9x": "化学 九年级下册", "dili-7s": "地理 七年级上册", "dili-8s": "地理 八年级上册", "dili-8x": "地理 八年级下册", "dili-xb1": "地理 选择性必修1", "dili-bx1": "地理 必修第一册", "dili-bx2": "地理 必修第二册", "dili-xb2": "地理 选择性必修2",
          "wuli-hs1": "物理 必修第一册", "wuli-hs2": "物理 必修第二册", "wuli-hs3": "物理 必修第三册", "wuli-hsx1": "物理 选择性必修第一册", "wuli-hsx2": "物理 选择性必修第二册", "wuli-hsx3": "物理 选择性必修第三册",
          "huaxue-hs1": "化学 必修第一册", "huaxue-hs2": "化学 必修第二册", "huaxue-hsx1": "化学 选择性必修1", "huaxue-hsx2": "化学 选择性必修2", "huaxue-hsx3": "化学 选择性必修3",
          "shuxue-7s": "数学 七年级上册", "shuxue-8s": "数学 八年级上册", "shuxue-8x": "数学 八年级下册", "shuxue-9s": "数学 九年级上册", "shuxue-7x": "数学 七年级下册",
          "shengwu-7s": "生物 七年级上册", "shengwu-7x": "生物 七年级下册", "shengwu-8s": "生物 八年级上册", "shengwu-8x": "生物 八年级下册",
          "shengwu-bx1": "生物 必修1 分子与细胞", "shengwu-bx2": "生物 必修2 遗传与进化", "shengwu-xb1": "生物 选择性必修1 稳态与调节",
          "shengwu-xb2": "生物 选择性必修2 生物与环境", "shengwu-xb3": "生物 选择性必修3 生物技术与工程"}


FIG_RE = r"(图[\d.\-]+|图\d+|实验活动\d+|实验\d+-\d+|探究|实验|思考)"


def short_fig(fig):
    """图 x-y；没有图的：实验活动 8 / 实验 9-4 / 探究"""
    m = re.match(FIG_RE, fig)
    return m.group(1) if m else "问题"


def main():
    books = {b: {"id": b, "title": t, "base": f"/books/{b}/", "lessons": {}, "spots": []} for b, t in TITLES.items()}
    for r in plan_rows():
        if r["id"] not in BOX:
            print("缺图框：", r["id"]); continue
        fig = r["fig"]
        title = re.sub(r"^(图[\d.\-/]+\s*)+", "", fig).strip() if fig.startswith("图") else re.sub(r"^(实验活动\d+|实验\d+-\d+|探究|实验|思考)\s*", "", fig).strip()
        title = title or r["sec"]
        title = title.replace("问题：", "")
        sec = re.sub(r"^[\d.]+\s*", "", r["sec"])
        b = books[r["book"]]
        cap = title
        if r["book"].startswith("dili-"):          # 地理一个活页讲一个知识点（可以用几张图）：名字用活页自己的标题，图题留着给搜索用
            src = ROOT / "src" / "lessons" / f'{r["id"]}.js'
            m = src.exists() and re.search(r"(?:^|[\s{,])title:\s*'([^']+)'", src.read_text())          # 活页定义里的 title（有的写在 id、fig 同一行）
            if m: title = m.group(1)
        b["lessons"][r["id"]] = {"title": title, "fig": short_fig(fig), "sec": sec, **({"cap": cap} if cap != title else {})}
        # 实验类型（活页导出的 stampText，首页书架按它分格）：文件还没写的不带
        lsrc = ROOT / "src" / "lessons" / f'{r["id"]}.js'
        if lsrc.exists():
            m = re.search(r"stampText:\s*'([^']+)'", lsrc.read_text())
            if m: b["lessons"][r["id"]]["stamp"] = m.group(1)
        b["spots"].append({"lesson": r["id"], "page": r["page"], "bbox": BOX[r["id"]], "label": f"{short_fig(fig)} · 翻开活页"})
    for s in EXTRA_SPOTS:
        for b in books.values():
            if s["lesson"] in b["lessons"]:
                b["spots"].append(s)
    out = ROOT / "src" / "content" / "books.json"
    out.write_text(json.dumps(books, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v["lessons"]) for k, v in books.items()})


if __name__ == "__main__":
    main()
