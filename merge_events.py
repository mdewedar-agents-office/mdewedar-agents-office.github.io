#!/usr/bin/env python3
"""Merge new events into office.json (rolling 7 days, max 300 events).
Usage: python3 merge_events.py office.json new_events.json > out.json
new_events.json: list of {agent, place, state, text, ts, [with], [approx]}
  agent: sara|angie|yasmin|darah|farida (old ids engy and mustafa still accepted)
  place: desk|table|mohamed   state: working|meeting|waiting|done|notstarted
  ts: ISO time with offset, e.g. 2026-11-30T23:10:00+02:00
Optional second output keys can be set by editing meta/board in the input file.
"""
import sys, json, datetime as dt
cur = json.load(open(sys.argv[1])); new = json.load(open(sys.argv[2]))
if isinstance(new, list): new = {'events': new}
# Optional keys in new_events.json (dict form):
#   events:   list, appended (history)
#   work:     list of {agent, task, progress 0-100 or null, ts}   REPLACES current list
#   pending:  list of {id, title, detail, from, ts, status}        REPLACES current list
#   positions:list of {id, name, role, reason, proposed_by, ts, status: proposed|approved|rejected}  REPLACES
#   outputs:  list of {agent, title, ts, [link]}                   APPENDED (dedupe, keep newest 100)
#   meta:     dict merged into meta (e.g. status text)
for k in ('work', 'pending', 'positions', 'goals'):
    if k in new: cur[k] = new[k]
if 'outputs' in new:
    o = {(x['agent'], x['title'], x.get('ts')): x for x in cur.get('outputs', []) + new['outputs']}
    cur['outputs'] = sorted(o.values(), key=lambda x: x.get('ts', ''), reverse=True)[:100]
#   decisions:list of {id, decision: approve|reject, comment, ts, status} merged by id (after the company handled it)
#   pending items for videos: {id, type:'video', title, detail, from, video (relative path e.g. videos/v1.mp4 committed to the repo, H.264/AAC mp4, faststart), poster (optional), preview(optional URL), ts, status:'waiting'}
#   goals:    list of {agent, goal, progress 0-100 or null, week}     REPLACES
#   ideas:    list of {id, title, status: proposed|approved|in_work|rejected, ts, note}  merged by id
#   meetings: list of {ts, title, with:[ids], decisions:[text]}     APPENDED (dedupe by ts+title, keep 60)
#   qa:       list of {id, question, answer, ts}  merged by id (answer fills the page's Ask tab; question ids come from the ntfy topic)
for k, key in (('ideas', 'id'), ('qa', 'id'), ('decisions', 'id')):
    if k in new:
        d = {x[key]: x for x in cur.get(k, [])}
        for x in new[k]: d[x[key]] = x
        cur[k] = sorted(d.values(), key=lambda x: x.get('ts', ''), reverse=True)[:100]
if 'meetings' in new:
    d = {(x.get('ts'), x.get('title')): x for x in cur.get('meetings', []) + new['meetings']}
    cur['meetings'] = sorted(d.values(), key=lambda x: x.get('ts', ''), reverse=True)[:60]
cur.setdefault('meta', {}).update(new.get('meta', {}))
ev = cur.get('events', []) + new.get('events', [])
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
