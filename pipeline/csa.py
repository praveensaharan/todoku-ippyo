"""Connection Scan Algorithm (earliest arrival), multi-source, with footpaths.

One query = one origin (the centre of a 250 m mesh) leaving at one time. The origin reaches every
stop within max_walk_to_stop_m on foot; the scan returns the earliest arrival at every stop.
"""
from bisect import bisect_left

INF = float("inf")


class CSA:
    def __init__(self, conns, n_stops, foot):
        self.dep = [c[0] for c in conns]
        self.arr = [c[1] for c in conns]
        self.frm = [c[2] for c in conns]
        self.to = [c[3] for c in conns]
        self.trip = [c[4] for c in conns]
        self.n = n_stops
        self.foot = foot

    def run(self, t0, access, horizon_s):
        """access: [(stop, walk_s)]. Returns the list of earliest arrival times (INF if unreached)."""
        best = [INF] * self.n
        foot = self.foot
        for s, w in access:
            t = t0 + w
            if t < best[s]:
                best[s] = t
        for s, w in access:
            bs = best[s]
            for j, fw in foot[s]:
                if bs + fw < best[j]:
                    best[j] = bs + fw
        on = set()
        dep, arr, frm, to, trip = self.dep, self.arr, self.frm, self.to, self.trip
        end = t0 + horizon_s
        i = bisect_left(dep, t0)
        n = len(dep)
        while i < n:
            d = dep[i]
            if d > end:
                break
            tr = trip[i]
            if tr in on or best[frm[i]] <= d:
                on.add(tr)
                a = arr[i]
                b = to[i]
                if a < best[b]:
                    best[b] = a
                    for j, fw in foot[b]:
                        if a + fw < best[j]:
                            best[j] = a + fw
            i += 1
        return best
