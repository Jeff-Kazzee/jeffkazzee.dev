"""Compare full commit IDs supplied by the review provider and its receipts."""
import argparse
import re
import sys

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("head", help="current full commit ID from the PR or Trail")
parser.add_argument("receipts", nargs="+", help="full commit ID from each receipt")
args = parser.parse_args()
ids = [args.head, *args.receipts]
if any(not re.fullmatch(r"(?:[0-9a-fA-F]{40}|[0-9a-fA-F]{64})", value) for value in ids):
    sys.exit("Unverified: supply a full hexadecimal commit ID for each source.")
if any(value.lower() != args.head.lower() for value in args.receipts):
    sys.exit("Stale or unrelated receipt: fetch evidence for the current revision.")
print("All supplied commit IDs match. Check outcomes and approvals separately.")
