import json
import os

from dotenv import load_dotenv

from scraper_sources import fetch_all

OUTPUT_FILE = "scraper_output.json"


def main():
    load_dotenv()
    sec_email = os.getenv("SEC_EMAIL")
    if not sec_email:
        raise RuntimeError("SEC_EMAIL is missing from .env")

    sec_headers = {"User-Agent": f"ArbiSuits ingestion scraper {sec_email}"}
    raw_count, matched = fetch_all(sec_headers)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(matched, file, indent=2)

    print(f"Fetched {raw_count} raw records")
    print(f"Saved {len(matched)} keyword-matched records to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
