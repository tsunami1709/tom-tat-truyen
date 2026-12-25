"""Cập nhật liên kết cho 1 truyện.

Cách dùng:  python scripts/cap-nhat.py <slug-truyen>      ví dụ: python scripts/cap-nhat.py pham-nhan-tu-tien

Script làm 3 việc:
1. Gắn [[liên kết]] cho tên nhân vật / thuật ngữ / địa danh trong các file "Chương *.md"
   (chỉ lần xuất hiện ĐẦU TIÊN trong mỗi mục "## Chương ..."). Tên lấy từ title + aliases
   của các trang trong nhan-vat/, thuat-ngu/, dia-danh/.
2. Ghi danh sách "Xuất hiện ở: Ch.858, Ch.863..." vào từng trang (giữa 2 dấu %%tu-dong...%%).
3. Ghi lại danh sách trong index.md của mỗi thư mục, xếp theo trường `nhom`.
Link luôn ghi ĐƯỜNG DẪN ĐẦY ĐỦ, ví dụ [[pham-nhan-tu-tien/nhan-vat/Hàn Lập|Hàn Lập]], vì các truyện
có thể trùng tên trang (Hàn Lập, Chương 1-50...). Link viết ngắn [[Hàn Lập]] trong thư mục của truyện
sẽ được script tự đổi sang đường dẫn đầy đủ.
Chạy lại bao nhiêu lần cũng được (không gắn trùng).
"""
import os, re, sys, unicodedata

FOLDERS = ["nhan-vat", "thuat-ngu", "dia-danh"]
START, END = "%%tu-dong-bat-dau%%", "%%tu-dong-ket-thuc%%"


def nfc(s):
    return unicodedata.normalize("NFC", s)


def read(p):
    with open(p, encoding="utf-8") as f:
        return nfc(f.read())


def write(p, s):
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)


def split_fm(text):
    if text.startswith("---\n"):
        end = text.index("\n---\n", 4)
        return text[: end + 5], text[end + 5 :]
    return "", text


def fm_value(fm, key):
    m = re.search(rf"^{key}:\s*(.*)$", fm, re.M)
    if not m:
        return None
    v = m.group(1).strip()
    if v.startswith('"') and v.endswith('"'):
        v = v[1:-1].replace('\\"', '"')
    return v


def fm_list(fm, key):
    m = re.search(rf"^{key}:\s*\n((?:\s+- .*\n)+)", fm, re.M)
    if not m:
        return []
    return [x.strip()[2:].strip().strip('"') for x in m.group(1).splitlines()]


def load_entities(base):
    ents = []  # dict(file, folder, title, group, names)
    for folder in FOLDERS:
        d = os.path.join(base, folder)
        if not os.path.isdir(d):
            continue
        for fn in sorted(os.listdir(d)):
            if not fn.endswith(".md") or fn == "index.md":
                continue
            p = os.path.join(d, fn)
            fm, _ = split_fm(read(p))
            name = nfc(fn[:-3])
            title = fm_value(fm, "title") or name
            names = {name, title} | set(fm_list(fm, "aliases"))
            ents.append(dict(path=p, folder=folder, file=name, title=title,
                             group=fm_value(fm, "nhom") or "Khác", names=names))
    return ents


def is_letter(ch):
    return ch.isalpha() or ch.isdigit()


def protected_spans(text):
    spans = [m.span() for m in re.finditer(r"\[\[.*?\]\]|\[[^\]]*\]\([^)]*\)|`[^`]*`|%%.*?%%", text)]
    return spans


LINK = re.compile(r"\[\[([^\]|#\\]+)(#[^\]|\\]*)?(?:(\\?\|)([^\]]*))?\]\]")


def full_links(text, paths):
    """Đổi link ngắn [[Tên]] thành [[<slug>/<thư mục>/Tên|Tên]]. paths: tên ngắn -> đường dẫn đầy đủ."""
    def fix_line(line):
        in_table = line.lstrip().startswith("|")

        def sub(m):
            target = m.group(1).strip()
            if target not in paths:
                return m.group(0)
            bar = m.group(3) or ("\\|" if in_table else "|")
            return f"[[{paths[target]}{m.group(2) or ''}{bar}{m.group(4) or target}]]"

        return LINK.sub(sub, line)

    return "\n".join(fix_line(x) for x in text.split("\n"))


def link_section(text, ents):
    """Gắn link lần đầu cho mỗi thực thể trong 1 đoạn văn (không đụng tiêu đề)."""
    full = {e["full"]: e["file"] for e in ents}
    already = {full[m.group(1).strip()] for m in LINK.finditer(text) if m.group(1).strip() in full}
    pats = []
    for e in ents:
        for n in e["names"]:
            pats.append((n, e))
    pats.sort(key=lambda x: -len(x[0]))
    lines = text.split("\n")
    out_lines = []
    done = set(already)
    for line in lines:
        if line.startswith("#"):
            out_lines.append(line)
            continue
        prot = protected_spans(line)
        cands = []
        for n, e in pats:
            if n not in line:
                continue
            for m in re.finditer(re.escape(n), line):
                s, t = m.span()
                if s > 0 and is_letter(line[s - 1]):
                    continue
                if t < len(line) and is_letter(line[t]):
                    continue
                cands.append((s, t, n, e))
        cands.sort(key=lambda c: (c[0], -(c[1] - c[0])))
        chosen, used = [], list(prot)
        for s, t, n, e in cands:
            if any(s < b and t > a for a, b in used):
                continue
            if e["file"] in done:
                # Đã gắn link rồi, nhưng vẫn giữ chỗ để tên ngắn nằm bên trong
                # (ví dụ "Kim Tiên" trong "Phệ Kim Tiên") không bị gắn nhầm.
                used.append((s, t))
                continue
            chosen.append((s, t, n, e))
            used.append((s, t))
            done.add(e["file"])
        for s, t, n, e in sorted(chosen, key=lambda c: -c[0]):
            link = f"[[{e['full']}|{n}]]"
            line = line[:s] + link + line[t:]
        out_lines.append(line)
    return "\n".join(out_lines)


def chapter_files(base):
    def key(f):
        m = re.search(r"\d+", f)
        return (int(m.group()) if m else 0, f)

    return sorted((f for f in os.listdir(base) if f.startswith("Chương") and f.endswith(".md")), key=key)


def process(base):
    slug = os.path.basename(base)
    ents = load_entities(base)
    for e in ents:
        e["full"] = f"{slug}/{e['folder']}/{e['file']}"
    by_file = {e["file"]: e for e in ents}
    by_full = {e["full"]: e["file"] for e in ents}
    paths = {e["file"]: e["full"] for e in ents}
    paths.update({fn[:-3]: f"{slug}/{fn[:-3]}" for fn in chapter_files(base)})

    # Trang giới thiệu truyện và các trang tra cứu: đổi link viết tay dạng ngắn sang đường dẫn đầy đủ.
    for p in [os.path.join(base, "index.md")] + [e["path"] for e in ents]:
        if os.path.exists(p):
            fm, body = split_fm(read(p))
            write(p, fm + full_links(body, paths))
    appear = {e["file"]: [] for e in ents}

    for fn in chapter_files(base):
        p = os.path.join(base, fn)
        fm, body = split_fm(read(p))
        body = full_links(body, paths)
        # Frontmatter "khong-gan-link": các trang KHÔNG gắn link trong file này (trùng tên người khác).
        # Viết "Tên @82" thì chỉ chặn ở chương 82.
        skip = set()
        m_skip = re.search(r"(?m)^khong-gan-link:\s*\n((?:\s+- .*\n?)+)", fm)
        if m_skip:
            skip = {x.strip().strip('"') for x in re.findall(r"- (.*)", m_skip.group(1))}
            for s_ in skip:
                if s_ in paths:
                    body = re.sub(r"\[\[" + re.escape(paths[s_]) + r"\|([^\]]+)\]\]", r"\1", body)
        file_ents = [e for e in ents if e["file"] not in skip]
        parts = re.split(r"(?m)^(?=## )", body)
        new_parts = []
        for part in parts:
            so = re.match(r"## Chương\s+(\d+)", part)
            chan = {e["file"] for e in file_ents if so and f"{e['file']} @{so.group(1)}" in skip}
            for f_ in chan:
                part = re.sub(r"\[\[" + re.escape(paths[f_]) + r"\|([^\]]+)\]\]", r"\1", part)
            new = link_section(part, [e for e in file_ents if e["file"] not in chan])
            new_parts.append(new)
            h = re.match(r"## (.+)", new)
            if not h:
                continue
            heading = h.group(1).strip()
            num = re.match(r"Chương\s+([\d–-]+)", heading)
            nt = re.match(r"Ngoại truyện\s+(\d+)", heading)
            label = f"Ch.{num.group(1)}" if num else f"Ngoại truyện {nt.group(1)}" if nt else heading
            for m in LINK.finditer(new):
                target = by_full.get(m.group(1).strip())
                if target:
                    ref = (fn[:-3], heading, label)
                    if ref not in appear[target]:
                        appear[target].append(ref)
        write(p, fm + "".join(new_parts))

    # 2. Xuất hiện ở
    for e in ents:
        text = read(e["path"])
        refs = appear[e["file"]]
        if refs:
            items = ", ".join(f"[[{slug}/{f}#{h}|{lab}]]" for f, h, lab in refs)
            block = f"{START}\n{len(refs)} chương: {items}\n{END}"
        else:
            block = f"{START}\n*Chưa xuất hiện trong phần đã tóm tắt.*\n{END}"
        text = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda _: block, text, flags=re.S)
        write(e["path"], text)

    # 3. index của từng thư mục
    for folder in FOLDERS:
        p = os.path.join(base, folder, "index.md")
        if not os.path.exists(p):
            continue
        groups = {}
        for e in ents:
            if e["folder"] == folder:
                groups.setdefault(e["group"], []).append(e)
        lines = []
        for g, items in groups.items():
            lines.append(f"## {g}\n")
            for e in items:
                fm, _ = split_fm(read(e["path"]))
                desc = fm_value(fm, "description") or ""
                lines.append(f"- [[{e['full']}|{e['file']}]] — {desc}")
            lines.append("")
        block = START + "\n" + "\n".join(lines) + END
        text = read(p)
        text = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda _: block, text, flags=re.S)
        write(p, text)

    print(f"{len(ents)} trang tra cứu, {len(chapter_files(base))} file chương đã cập nhật.")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content", sys.argv[1])
    process(os.path.normpath(root))
