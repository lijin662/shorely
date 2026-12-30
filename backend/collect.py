from bs4 import BeautifulSoup
import subprocess, re, json, time, threading, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlsplit
from datetime import datetime, timezone

DATA = Path(__file__).resolve().parent / "data"
ROOT = "https://www.gwy.com/"
regions = dict(
    zip(
        "bj ah fj gs gd gx gz hi hb he hu hn jl js jx nx qh sd sx sa sh sc tj xz xj yn zj cq hlj ln nm".split(),
        "北京 安徽 福建 甘肃 广东 广西 贵州 海南 河北 河南 湖北 湖南 吉林 江苏 江西 宁夏 青海 山东 山西 陕西 上海 四川 天津 西藏 新疆 云南 浙江 重庆 黑龙江 辽宁 内蒙古".split(),
        strict=True,
    )
)
feeds = [
    ("全国", "国考", "gjgwy/ksgg/"),
    ("全国", "国考", "gjgwy/zwb/"),
    ("全国", "事业单位", "sydw/zpxx/"),
]
for code, name in regions.items():
    feeds.extend(
        [
            (name, "省考", code + "gwy/ksgg/"),
            (name, "事业单位", "sydw/zpxx/index_" + code + ".html"),
        ]
    )

lock = threading.Lock()


def fetch(url):
    with lock:
        time.sleep(0.65)
    return subprocess.run(
        [
            "curl",
            "-q",
            "-fsS",
            "--max-time",
            "22",
            "--max-filesize",
            "25000000",
            "-A",
            "Shorely/0.2",
            url,
        ],
        stdout=subprocess.PIPE,
        check=True,
    ).stdout


def save(file, obj):
    tmp = file.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False))
    tmp.replace(file)


def read(file, default):
    return json.loads(file.read_text()) if file.exists() else default


def parse_list(raw, region, category):
    soup = BeautifulSoup(raw.decode("utf8"), "html.parser")
    cards = soup.select("a.article_item_wrap[href]")
    if not cards:
        raise ValueError("未发现列表")
    items = []
    for card in cards:
        url = urljoin(ROOT, card["href"])
        m = re.fullmatch(r"https://www.gwy.com/[a-z]+/(\d+)\.html", url)
        title = card.select_one(".title").get_text(strip=True)
        date = re.search(r"(\d{4})年(\d+)月(\d+)日", card.select_one(".time").text)
        if not m or not date:
            continue
        if not re.search(
            "公告|招录|招聘|职位表|岗位表|招考简章|录用公务员|招考计划", title
        ):
            continue
        if re.search(
            "预计|预测|怎么|如何|哪里|在哪|什么时候|[?？]|备考|盘点|培训班|解读|历年|往年|指南|报名流程|参考|面试名单|拟录用|体检名单",
            title,
        ):
            continue
        items.append(
            dict(
                id="gwy-" + m[1],
                title=title,
                url=url,
                published="-".join(x.zfill(2) for x in date.groups()),
                category=category,
                region=region,
                provider="上岸鸭公考",
            )
        )
    return items


def collect(feed):
    region, category, path = feed
    file = DATA / (path.replace("/", "_") + ".json")
    obj = read(file, dict(region=region, category=category, url=ROOT + path, items=[]))
    try:
        items = parse_list(fetch(ROOT + path), region, category)
        merged = {r["id"]: r for r in obj["items"] + items}
        obj.update(
            items=list(merged.values()),
            updatedAt=datetime.now(timezone.utc).isoformat(),
            error=None,
        )
    except Exception as e:
        obj["error"] = str(e)[:180]
    save(file, obj)
    print(region, category, len(obj["items"]), obj["error"] or "", flush=True)


if __name__ == "__main__" and "--lists" in sys.argv:
    DATA.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(collect, feeds))

# Verified workbooks remain available even after rolling portals change cycle.
books = [
    (
        "全国",
        "国考",
        "2027 国考招考简章 · 高考直通车转载",
        "https://img.gaokaozhitongche.com/uploads/file/2026/1013/1791872116553492.xls",
    ),
    (
        "北京",
        "省考",
        "2027 北京市考 · 北京市人社局",
        "https://ks3-cn-beijing.ksyun.com/zgw/article/3000213524/content/20261109100727_658.xls",
    ),
    (
        "上海",
        "事业单位",
        "2026 上海事业单位集中招聘 · 上海市人社局",
        "https://rsj.sh.gov.cn/cmsres/dc/dc7be59af9c54cbbb30643a8788bde6a/5c318df0949a93dd14aef1da75dd4778.xlsx",
    ),
]
aliases = {
    "code": "岗位编号 职位代码 岗位代码 职位编号",
    "unit": "用人单位 单位名称 招聘单位 部门名称 招录机关 招考单位",
    "name": "职位名称 招考职位 岗位名称 招聘岗位 职位 岗位",
    "count": "招考人数 招聘人数 招录人数 计划人数 录用人数",
    "major": "专业 专业要求 所需专业",
    "education": "学历 学历要求 最低学历",
    "location": "工作地点 工作地区 所在地",
    "degree": "学位要求 学位",
    "politics": "政治面貌",
    "other": "其它条件 其他条件 备注",
}


def sheets(raw):
    import io, xlrd, python_calamine

    if raw.startswith(b"PK"):
        wb = python_calamine.CalamineWorkbook.from_filelike(io.BytesIO(raw))
        for i, name in enumerate(wb.sheet_names):
            sheet = wb.get_sheet_by_index(i, load_merged_cells=False)
            if sheet.width <= 200 and sheet.height <= 100000:
                yield name, sheet.iter_rows()
    else:
        wb = xlrd.open_workbook(file_contents=raw, on_demand=True)
        for name in wb.sheet_names():
            sheet = wb.sheet_by_name(name)
            yield name, (sheet.row_values(i) for i in range(sheet.nrows))
            wb.unload_sheet(name)


def parse_rows(rows):
    fields = {}
    for i, row in enumerate(rows):
        if not fields:
            if i > 25:
                break
            headers = [re.sub(r"\s", "", str(x)) for x in row]
            mapping = {
                key: next(
                    (headers.index(v) for v in names.split() if v in headers), None
                )
                for key, names in aliases.items()
            }
            if all(mapping[k] != None for k in ["name", "count"]):
                fields = mapping
            continue
        job = {}
        for k, j in fields.items():
            if j is None or j >= len(row):
                continue
            v = row[j]
            job[k] = str(
                int(v) if isinstance(v, float) and v.is_integer() else v
            ).strip()
        if job.get("name") and job.get("count", "").isdigit() and int(job["count"]) > 0:
            yield job


def import_book(region, category, title, url, raw):
    import hashlib

    jobs = []
    for sheet, rows in sheets(raw):
        for job in parse_rows(rows):
            location = job.get("location", "")
            area = next((r for r in regions.values() if location.startswith(r)), region)
            jobs.append(dict(**job, region=area, category=category, sheet=sheet))
    if not jobs:
        raise ValueError("未识别职位表")
    key = hashlib.sha256(url.encode()).hexdigest()[:20]
    save(DATA / ("jobs-" + key + ".json"), dict(url=url, title=title, jobs=jobs))
    print(title, len(jobs), sum(int(r["count"]) for r in jobs), flush=True)


def allowed(url):
    p = urlsplit(url)
    return p.scheme == "https" and (
        p.netloc
        in {
            "www.gwy.com",
            "attachment.gwy.com",
            "rsj.sh.gov.cn",
            "img.gaokaozhitongche.com",
            "ks3-cn-beijing.ksyun.com",
        }
        or p.netloc.endswith(".gov.cn")
    )


def inspect_notice(row):
    from urllib.parse import unquote

    if not allowed(row["url"]):
        return
    soup = BeautifulSoup(fetch(row["url"]).decode("utf8"), "html.parser")
    for a in soup.select("a[href]"):
        url = urljoin(row["url"], a["href"])
        if not allowed(url) or not re.search(r"\.xlsx?$", urlsplit(url).path, re.I):
            continue
        if not re.search(
            "职位|岗位|招聘|招录|简章|计划表", a.get_text() + unquote(url)
        ):
            continue
        import_book(row["region"], row["category"], row["title"], url, fetch(url))


def refresh_jobs():
    import hashlib

    for book in books:
        key = hashlib.sha256(book[3].encode()).hexdigest()[:20]
        file = DATA / ("jobs-" + key + ".json")
        if file.exists() and time.time() - file.stat().st_mtime < 86400:
            continue
        try:
            import_book(*book, fetch(book[3]))
        except Exception as e:
            print(book[2], str(e), file=sys.stderr)
    seen = DATA / "checked.json"
    checked = read(seen, {})
    notices = read(DATA.parent / "announcements.json", {"items": []})["items"]
    for f in DATA.glob("*_*.json"):
        notices.extend(read(f, {})["items"])
    pending = {
        r["id"]: r
        for r in notices
        if time.time() - checked.get(r["id"], 0) > 30 * 86400
    }
    batch = sorted(pending.values(), key=lambda r: r["published"], reverse=True)[:24]

    def scan(row):
        try:
            inspect_notice(row)
            checked[row["id"]] = time.time()
        except Exception as e:
            print(row["url"], str(e), file=sys.stderr)

    with ThreadPoolExecutor(3) as pool:
        list(pool.map(scan, batch))
    save(seen, checked)


if __name__ == "__main__" and "--jobs" in sys.argv:
    DATA.mkdir(exist_ok=True)
    refresh_jobs()
