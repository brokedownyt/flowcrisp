def sound(T, C, S, put, cut, mus, fx, day0, wide):
    e0 = T["lines"][0][1]; this = C["this"]
    # suspense until the reveal, a hole of silence, a low piano note, then the bright part starts with the day
    put(mus, cut(S["m_tense"], 0, this - .10, .01, .05), 0, .42)
    put(mus, cut(S["m_tense"], this + 1.0, day0 + .05, .8, .25), this + 1.0, .22)
    put(mus, cut(S["m_bright"], 0, T["end"] - day0, .005, .5), day0, .46)
    c0, c1 = e0 + .12, this - .12
    for i in range(3): put(fx, S["tick"], c0 + (c1 - c0) * i / 3, .55, True); put(fx, S["tick"], c0 + (c1 - c0) * (i + .5) / 3, .28, True)
    put(fx, S["whoosh"], this + .12, .34, True); put(fx, S["powerdown"], this + .02, .38); put(fx, S["boom"], this + .06, .5, True); put(fx, S["slump"], this + .5, .6, True)
    put(fx, S["tag"], C["tag"] - .1, .5)
    a, b = C["tag"] + .2, C["days"] + .1   # the tag counts to eleven
    for i in range(1, 11): put(fx, S["tick"], a + (b - a) * i / 11, .16 + .03 * i, True)
    put(fx, S["whoosh"], C["and"] + .1, .2, True); put(fx, S["whoosh"], C["worst"] + .05, .26, True); put(fx, S["sad"], C["worst"] - .05, .42)
    put(fx, S["pop"], C["done"], .3, True); put(fx, S["whoosh"], C["post"] - .12, .22, True)
    put(fx, S["lights"], day0 + .02, .42, True); put(fx, S["whoosh"], day0 + .28, .3, True)
    put(fx, S["tap"], C["tapAll"], .55, True); put(fx, S["whoosh"], C["row"] - .1, .2, True); put(fx, S["pop"], C["row"] + .08, .34, True)
    put(fx, S["whoosh"], T["lines"][4][0] - .05, .2, True); put(fx, S["tap"], C["tap"] + .12, .7, True); put(fx, S["chime"], C["sched"] - .06, .4)
    for k in ("yt", "ig", "fb"): put(fx, S["pop"], C[k] - .02, .5, True)
    put(fx, S["powerup"], C["six"] - .05, .42); put(fx, S["slump"], C["six"] + .46, .3, True)
    for i in range(5): put(fx, S["pop"], C["alive"] - .05 + i * .06, .2, True)
    put(fx, S["boom"], C["name"] - .1, .32, True); put(fx, S["pop"], C["name"] + .25, .3, True); put(fx, S["chime"], C["free"] - .05, .22)
