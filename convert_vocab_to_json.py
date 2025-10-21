import csv
import json
from collections import defaultdict
from pathlib import Path

# ----------------------------------------------
# Configuration
# ----------------------------------------------
INPUT_CSV = "master_vocab.csv"
OUTPUT_DIR = Path("data")
LANGUAGES = ["Spanish", "Italian", "German"]

# Ensure output directory exists
OUTPUT_DIR.mkdir(exist_ok=True)

# ----------------------------------------------
# Validation & Data Collection
# ----------------------------------------------
categories = defaultdict(list)
missing = []        # track missing translations
duplicates = set()  # track duplicate (category, english)

with open(INPUT_CSV, newline='', encoding="utf-8") as f:
    reader = csv.DictReader(f)
    line_num = 2  # account for header row

    for row in reader:
        category = row["Category"].strip()
        english = row["English"].strip()

        # Check for duplicate English entries within a category
        key = (category.lower(), english.lower())
        if key in duplicates:
            print(f"⚠️ Duplicate detected on line {line_num}: '{english}' in category '{category}'")
        else:
            duplicates.add(key)

        # Validate that all languages have values
        for lang in LANGUAGES:
            foreign = row[lang].strip()
            if not foreign:
                missing.append((line_num, lang, english, category))
            else:
                categories[(lang, category)].append({
                    "foreign": foreign,
                    "english": english
                })
        line_num += 1

# ----------------------------------------------
# Report validation issues
# ----------------------------------------------
if missing:
    print("\n⚠️ Missing translations found:")
    for line_num, lang, eng, cat in missing:
        print(f"  Line {line_num}: missing {lang} translation for '{eng}' ({cat})")
    print("")
else:
    print("✅ All translations present and consistent.\n")

# ----------------------------------------------
# Build JSON structures per language & summary stats
# ----------------------------------------------
summary = {}

for lang in LANGUAGES:
    lang_categories = []
    seen_categories = set()
    word_count = 0

    for (l, cat), words in categories.items():
        if l == lang:
            if cat not in seen_categories:
                seen_categories.add(cat)
                lang_categories.append({
                    "name": cat,
                    "words": words
                })
                word_count += len(words)

    data = {
        "language": lang,
        "categories": lang_categories
    }

    # Write output file
    output_path = OUTPUT_DIR / f"{lang.lower()}.json"
    with open(output_path, "w", encoding="utf-8") as out:
        json.dump(data, out, ensure_ascii=False, indent=2)

    summary[lang] = {"categories": len(lang_categories), "words": word_count}
    print(f"✅ Generated {output_path}")

# ----------------------------------------------
# Print summary stats
# ----------------------------------------------
print("\n📊 Summary Statistics")
print("─────────────────────────────")
for lang, stats in summary.items():
    print(f"{lang:8} → {stats['categories']} categories, {stats['words']} words")
print("─────────────────────────────")
print("\n🎯 Conversion complete!")
