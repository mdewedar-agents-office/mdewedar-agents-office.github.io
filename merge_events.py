#!/usr/bin/env python3
"""Merge new events into office.json (rolling 7 days, max 300 events).
Usage: python3 merge_events.py office.json new_events.json > out.json
new_events.json: list of {agent, place, state, text, ts, [with], [approx]}
  agent: sara|engy|yasmin|mustafa|farida
  place: desk|table|mohamed   state: working|meeting|waiting|done|notstarted
  ts: ISO time with offset, e.g. 2026-11-30T23:10:00+02:00
Optional second output keys can be set by editing meta/board in the input file.
"""
import sys, json, datetime as dt
cur = json.load(open(sys.argv[1])); new = json.load(open(sys.argv[2]))
ev = cur.get('events', []) + new
seen = set(); out = []
for e in sorted(ev, key=lambda e: e.get('ts', ''), reverse=True):
    k = (e.get('agent'), e.get('ts'), e.get('text'))
    if k in seen: continue
    seen.add(k); out.append(e)
cut = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=7)).isoformat()
out = [e for e in out if not e.get('ts') or dt.datetime.fromisoformat(e['ts']).astimezone(dt.timezone.utc).isoformat() >= cut][:300]
for e in out:
    e['t'] = e['ts'][11:16] if e.get('ts') else e.get('t', '')
cur['events'] = sorted(out, key=lambda e: e.get('ts', ''))
cur.setdefault('meta', {})['sample'] = False
cur['meta']['updated'] = dt.datetime.now(dt.timezone(dt.timedelta(hours=2))).isoformat(timespec='seconds')
json.dump(cur, sys.stdout, ensure_ascii=False, indent=1)
