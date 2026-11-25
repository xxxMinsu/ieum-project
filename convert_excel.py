import json, re, zipfile, xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
XLSX_FILES = [
    ROOT / "지역별 장학금.xlsx",
]
XLSX = ROOT / "지역별 장학금.xlsx"
NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

def read_first_sheet(path):
    with zipfile.ZipFile(path) as z:
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels_xml = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rels = {r.attrib["Id"]: r.attrib["Target"] for r in rels_xml}
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            ss = ET.fromstring(z.read("xl/sharedStrings.xml"))
            shared = ["".join(t.text or "" for t in si.findall(".//m:t", NS))
                      for si in ss.findall("m:si", NS)]
        sheet = wb.find("m:sheets/m:sheet", NS)
        target = rels[sheet.attrib["{" + NS["r"] + "}id"]]
        sheet_path = target if target.startswith("xl/") else "xl/" + target
        root = ET.fromstring(z.read(sheet_path))
        rows = []
        for row in root.findall(".//m:sheetData/m:row", NS):
            values = {}
            for cell in row.findall("m:c", NS):
                col = re.match(r"[A-Z]+", cell.attrib["r"]).group()
                v = cell.find("m:v", NS)
                value = "" if v is None else v.text
                if cell.attrib.get("t") == "s" and value:
                    value = shared[int(value)]
                elif cell.attrib.get("t") == "inlineStr":
                    value = "".join(t.text or "" for t in cell.findall(".//m:t", NS))
                values[col] = value
            rows.append(values)
        return [sheet.attrib["name"], rows]

def infer_income(text):
    patterns = [
        r"(?:지원\s*)?(\d+)\s*구간\s*이하",
        r"(?:지원\s*)?(\d+)\s*분위\s*이하",
        r"\d+\s*[~〜-]\s*(\d+)\s*구간",
        r"\d+\s*[~〜-]\s*(\d+)\s*분위",
    ]
    found = []
    for pat in patterns:
        found += [int(x) for x in re.findall(pat, text)]
    return min(max(found), 10) if found else 10

def has_low_income(text):
    return bool(re.search(r"저소득|기초\s*생활|차상위|교육급여|수급자", text))

def infer_scholarship_type(value):
    text = str(value or "").strip()
    if "민간" in text or "재단" in text:
        return "private"
    if "국가" in text or "정부" in text or "공공" in text:
        return "national"
    return "other"

def infer_gpa(text):
    m = re.search(r"(\d+(?:\.\d+)?)\s*/\s*4\.5\s*이상", text)
    return float(m.group(1)) if m else 0

def infer_children(text):
    m = re.search(r"(\d+)\s*자녀\s*(?:이상|가구)", text)
    if m:
        return int(m.group(1))
    if "둘째 이상" in text:
        return 2
    return 0

def infer_grade(text):
    m = re.search(r"(\d+)\s*학년\s*이상", text)
    return int(m.group(1)) if m else 1

def parse_deadline(value):
    """마감일 열의 날짜나 모집시기 안에 명시된 마감일만 YYYY-MM-DD로 변환"""
    text = str(value or "").strip()
    if not text:
        return None

    # Excel 날짜 셀은 1899-12-30 기준 숫자로 저장될 수 있음
    if re.fullmatch(r"\d+(?:\.\d+)?", text):
        serial = float(text)
        if 20000 <= serial <= 80000:
            return (datetime(1899, 12, 30) + timedelta(days=serial)).strftime("%Y-%m-%d")

    # 날짜만 적힌 셀 또는 '마감일: 2026-11-30'처럼 마감이라고 명시한 문장만 인식
    date_pattern = r"(20\d{2})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})"
    match = re.fullmatch(date_pattern + r"일?", text)
    if not match:
        labelled = re.search(r"(?:마감일?|접수\s*마감|신청\s*마감)\s*[:：]?\s*" + date_pattern, text)
        match = labelled
        if not match:
            return None
        year, month, day = match.group(1), match.group(2), match.group(3)
    else:
        year, month, day = match.group(1), match.group(2), match.group(3)

    try:
        return datetime(int(year), int(month), int(day)).strftime("%Y-%m-%d")
    except ValueError:
        return None

def summarize_amount(text):
    text = re.sub(r"\s+", " ", text)
    if not text:
        return "금액 공고 확인"
    if "등록금 전액" in text:
        return "등록금 전액"
    if "등록금 범위" in text:
        return "등록금 범위 내"
    # 총사업비처럼 전체 예산만 적힌 경우 개인 지원액으로 오해하지 않도록 건너뜀
    if any(w in text for w in ("총액", "총 예산", "총사업비", "총 2억", "총 1억")) and not any(w in text for w in ("1인", "1명당", "개인별")):
        return "금액 공고 확인"
    m = re.search(r"(최대\s*)?(\d[\d,]*(?:\.\d+)?)\s*(억|만)\s*원?", text)
    if m:
        prefix = "최대 " if m.group(1) else ""
        return prefix + m.group(2).replace(",", "") + m.group(3) + " 원"
    return "금액 공고 확인"

def infer_major(text):
    if any(w in text for w in ("공학", "이공계", "과학기술")):
        return "공학계열"
    if any(w in text for w in ("인문계", "인문학")):
        return "인문계열"
    if any(w in text for w in ("예체능", "예술계", "체육계")):
        return "예체능계열"
    return "전체"

def convert_rows(rows, sheet_name):
    if not rows:
        raise SystemExit("첫 번째 시트에 데이터가 없습니다.")
    headers = {v: k for k, v in rows[0].items()}
    def get(row, header):
        col = headers.get(header)
        return str(row.get(col, "") or "").strip() if col else ""
    required = ["ID", "장학금명", "지역", "운영기관", "지원대상", "지원내용", "접수마감일", "모집시기·비고", "신청처"]
    missing = [h for h in required if h not in headers]
    if missing:
        raise SystemExit("예상한 열을 찾지 못했습니다: " + ", ".join(missing) + " / 시트: " + sheet_name)

    skipped = []
    items = []
    for row in rows[1:]:
        name = get(row, "장학금명")
        if not name:
            continue
        # 대출 이자 지원 같은 비장학 정책은 장학금 큐레이션에서 제외
        if "대출" in name and not any(w in name for w in ("장학금", "장학생")):
            skipped.append(name)
            continue
        region_src = get(row, "지역")
        region = "전국" if "전국" in region_src else region_src
        target = get(row, "지원대상")
        # 원본 파일은 '자격조건' 열을 쓰고, 더미 파일은 '지원대상' 열이
        # 중복으로 들어 있으므로 자격조건 값이 없을 때 지원대상을 사용한다.
        eligibility = get(row, "자격조건") or get(row, "지원대상")
        support = get(row, "지원내용")
        schedule = get(row, "모집시기·비고")
        combined = target + " " + eligibility + " " + name
        condition_parts = [x for x in (target, eligibility, ("지원내용: " + support) if support else "",
                                       ("모집시기: " + schedule) if schedule else "") if x]
        apply_text = get(row, "신청처")
        urls = re.findall(r"https?://[^\s)]+", apply_text)
        items.append({
            "id": get(row, "ID"),
            "name": name,
            "org": get(row, "운영기관"),
            "scholarshipType": infer_scholarship_type(get(row, "구분")),
            "lowIncome": has_low_income(combined),
            "region": region or "전국",
            "sigungu": "",
            "major": infer_major(combined),
            "minGpa": infer_gpa(eligibility),
            "maxIncome": infer_income(eligibility),
            "minChildren": infer_children(combined),
            "minGrade": infer_grade(combined),
            "amount": None,
            "amountText": summarize_amount(support),
            "deadline": parse_deadline(get(row, "접수마감일")) or parse_deadline(schedule),
            "condition": " / ".join(condition_parts) or "공고 참고",
            "link": urls[0] if urls else "",
            "applyText": apply_text,
            "sourceText": get(row, "출처"),
            "verified": get(row, "확인상태"),
        })

    return items, skipped


def main():
    items = []
    skipped = []
    sheet_names = []
    for xlsx in XLSX_FILES:
        if not xlsx.exists():
            raise SystemExit("엑셀 파일을 찾을 수 없습니다: " + str(xlsx))
        sheet_name, rows = read_first_sheet(xlsx)
        sheet_names.append(sheet_name)
        file_items, file_skipped = convert_rows(rows, sheet_name)
        items.extend(file_items)
        skipped.extend(file_skipped)
        print(f"파일: {xlsx.name} / 시트: {sheet_name} / 변환: {len(file_items)}건")

    manual_output = ROOT / "manual-data.json"
    manual_output.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"처리한 시트: {', '.join(sheet_names)}")
    print(f"manual-data.json에 저장한 장학금: {len(items)}건")
    print(f"대출 이자 지원 등 제외: {len(skipped)}건")
    print(f"출력: {manual_output}")

if __name__ == "__main__":
    main()

