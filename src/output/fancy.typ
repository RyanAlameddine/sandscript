// Sandscript's fancy sheets, in the manner of the printed ones in the box. Reads the script with the official Script Tool's own data.typ.
#import "/data.typ" as data: options
#import "/utils.typ" as utils
#import "/themes/shared/meta.typ" as meta
#import "/themes/shared/nightsheet.typ" as nightsheet

#let theme = options.theme.sandscript
#let caps = "Dumbledor  KERNED 02"
#let serif = "OFL Sorts Mill Goudy"
#let bodyFont = "Trade Gothic LT Std"
#let ink = rgb(theme.ink)

// This matches fancy-art.ts, which draws the background.
#let sidebar = 14mm

// Measured from the printed Trouble Brewing and Sects & Violets sheets, as are the sizes below.
#let left-edge = 23mm
#let right-edge = 6mm
#let gutter = 5.2mm
#let body-size = 7.9pt
// From the start of an icon to its text, in ems.
#let icon-width = 5
#let icon-gap = 2.2

#let bold-serif(body, fill, size) = text(font: serif, size: size, fill: fill, stroke: 0.03em + fill, tracking: 0.01em, body)

// Breaks a text into lines of about the same length, in as few lines as it would take anyway.
#let balanced(width, body) = {
  let tall = measure(block(width: width, body)).height
  let (low, high) = (width * 0.45, width)
  for _ in range(6) {
    let middle = (low + high) / 2
    if measure(block(width: middle, body)).height > tall + 0.1pt { low = middle } else { high = middle }
  }
  block(width: high, body)
}

// The printed sheets break an ability where the sentence breathes. These are its phrases, each with its width at 1em.
#let phrases(id) = {
  let parts = data.ability(id).replace(regex("([:,.;)?!\\]][\"”’]?) +"), m => m.captures.first() + "\n").replace(regex(" +([(\\[])"), m => "\n" + m.captures.first()).split("\n").filter(p => p.trim() != "")
  parts.map(p => (words: p, width: measure(text(size: 100pt, font: bodyFont, data.boldOMod(p))).width / 100pt))
}
#let space = 0.28

// The best way to set phrases on exactly `count` lines: the one whose longest line is shortest. None if a line will not fit.
#let arrange(parts, count, room) = {
  let long(ps) = ps.map(p => p.width).sum() + space * (ps.len() - 1)
  if parts.len() < count { return none }
  if count == 1 { return if long(parts) <= room { (longest: long(parts), shortest: long(parts), lines: (parts.map(p => p.words).join(" "),)) } }
  let best = none
  for n in range(1, parts.len() - count + 2) {
    let first = long(parts.slice(0, n))
    if first > room { break }
    let rest = arrange(parts.slice(n), count - 1, room)
    if rest == none { continue }
    let longest = calc.max(first, rest.longest)
    if best == none or longest < best.longest { best = (longest: longest, shortest: calc.min(first, rest.shortest), lines: (parts.slice(0, n).map(p => p.words).join(" "), ..rest.lines)) }
  }
  best
}
// `loose` may take one line more than the text needs, up to three.
#let phrased(parts, room, loose) = {
  let least = calc.max(1, calc.ceil((parts.map(p => p.width).sum(default: 0) + space * calc.max(0, parts.len() - 1)) / room))
  for count in range(least, if loose { calc.max(least, calc.min(3, least + 1)) } else { least } + 1) {
    let found = arrange(parts, count, room)
    // A stranded word or two looks worse than an ordinary break.
    if found != none and found.shortest > found.longest * 0.36 { return found.lines }
  }
  none
}

// `lines` are the ability's lines; without them it wraps by itself.
#let entry(ctx, id, width, lines: none, balance: false) = {
  let own = data.jinx(id)
  let jinxes = if own != none { data.parseJinxes(data.rawJinxes + ((id: data.identifier(id), jinx: own),)) } else { data.jinxes }
  let partners = ctx.filter(j => data.identifier(j) in jinxes.at(data.identifier(id), default: (:)))
  block(width: width, inset: (y: 0.2em), grid(
    columns: (icon-width * 1em, 1fr),
    column-gutter: icon-gap * 1em,
    align: horizon,
    box(width: icon-width * 1em, height: 4.3em, align(center + horizon, context scale(data.cimage(id, height: 4.4em), if text.size < 7.4pt { 160% } else { 192% }))),
    {
      box(bold-serif(data.name(id), data.nameColor(id).darken(14%), 1.3em))
      for j in partners { box(inset: (left: 0.4em), baseline: 0.15em, width: 1.5em, height: 0.8em, align(center + horizon, scale(data.cimage(j, height: 1em), 190%))) }
      v(0.5em, weak: false)
      if lines != none { lines.map(data.boldOMod).join(linebreak()) } else if balance { context balanced(width - (icon-width + icon-gap) * 1em, data.boldOMod(data.ability(id))) } else { data.boldOMod(data.ability(id)) }
    },
  ))
}

// The script's name, as large as fits `width`; very long names wrap.
#let title(name, width) = {
  let set-title(size, fill) = text(font: "LHF Unlovable", size: size, fill: fill, number-type: "lining", spacing: 65%, top-edge: "bounds", bottom-edge: "bounds", name)
  let natural = measure(set-title(32pt, black)).width
  let size = calc.max(18pt, calc.min(35pt, 32pt * (width / natural)))
  let wide = calc.min(width, natural * (size / 32pt) + 1pt)
  let layer(fill) = block(width: wide, align(center, par(leading: 0.2em, set-title(size, fill))))
  block(width: wide, {
    for (d, a) in ((1.1pt, 72%), (0.6pt, 45%)) { place(dx: d * 0.8, dy: d, layer(black.transparentize(a))) }
    layer(gradient.linear(..theme.title.map(rgb), angle: 90deg, relative: "parent"))
  })
}

#let npc-row(npcs) = grid(
  columns: npcs.len(),
  column-gutter: 1.6em,
  ..npcs.map(id => grid(
    columns: 2, column-gutter: 0.6em, align: horizon,
    box(width: 1.5em, height: 1em, align(center + horizon, scale(data.cimage(id, height: 1.4em), 190%))),
    text(fill: if data.isLoric(id) { data.loricGreen } else { rgb("#6b4d2a") }, font: serif, size: 1.08em, data.name(id)),
  )),
)

// Which characters go left and right: an odd one goes left, as in print, unless the columns come out much shorter with it on the right.
#let split(chars, height) = {
  let half = calc.quo(chars.len(), 2)
  let sum(cs) = cs.map(height).sum(default: 0pt)
  let ways = (half + calc.rem(chars.len(), 2), half).dedup()
  ways.map(n => (sides: (chars.slice(0, n), chars.slice(n)), height: calc.max(sum(chars.slice(0, n)), sum(chars.slice(n))))).sorted(key: w => w.height * if w.sides.first().len() > half { 0.88 } else { 1 }).first()
}

#let pageLayout(scriptName, scriptAuthor, characters, townsfolk, outsiders, minions, demons) = {
  set page(margin: 0pt, footer: none, background: image("/backgrounds/fancy-player.jpg", width: 100%, height: 100%, fit: "stretch"))
  set par(leading: 0.63em, spacing: 0pt)
  set text(font: bodyFont, fill: rgb("#1d130c"))

  layout(size => {
    let inner = size.width - left-edge - right-edge
    let column = (inner - gutter) / 2
    let paper = size.width - sidebar
    let npcs = characters.filter(id => data.isLoric(id)) + characters.filter(id => data.isFabled(id))
    let teams = (("townsfolk", townsfolk), ("outsider", outsiders), ("minion", minions), ("demon", demons)).filter(t => t.at(1).len() > 0)

    // The emblem and the title stand together in the middle of the whole page, binding included, as on the printed sheets, with the small print under the title.
    let crest = if characters.len() > 26 { 15mm } else { 17mm }
    let crest-width = crest * 44 / 28
    let words = align(center, {
      title(scriptName, paper - crest-width - 20mm)
      if scriptAuthor.len() > 0 {
        v(2mm)
        text(font: serif, style: "italic", size: 10pt, fill: ink, data.translations.at("by-author-isolated", default: "by") + " " + scriptAuthor)
      }
      if npcs.len() > 0 { v(1.8mm); text(size: 7.4pt, npc-row(npcs)) }
    })
    let words-size = measure(words)
    let head-top = 5.5mm
    let head-height = calc.max(crest, words-size.height)
    let head-width = crest-width + words-size.width
    let head-left = calc.max(sidebar + 3mm, (size.width - head-width) / 2)
    place(dx: head-left, dy: head-top + (head-height - crest) / 2, image("/backgrounds/fancy-emblem.svg", height: crest))
    place(dx: head-left + crest-width, dy: head-top + (head-height - words-size.height) / 2, block(width: words-size.width, words))

    // Scrollwork to either side, where the title leaves room for it. Its tips are even about the paper; the emblem hides the inner end of the left one.
    let half = paper / 2
    let head-right = head-left + head-width
    let tip = half * 0.85
    let scroll = calc.min(42mm, sidebar + half + tip - head-right - 1mm)
    let shown = head-left - 1mm - (sidebar + half - tip)
    if calc.min(scroll, shown) > 14mm {
      let pen = image("/backgrounds/fancy-flourish.svg", width: scroll)
      let level = head-top + (head-height - words-size.height) / 2 + 5.8mm - scroll / 6
      place(dx: sidebar + half - tip, dy: level, block(width: calc.min(scroll, shown), clip: true, pen))
      place(dx: sidebar + half + tip - scroll, dy: level, scale(x: -100%, pen))
    }

    let gap = 0.8mm
    let parts = (:)
    for (team, chars) in teams { for id in chars { parts.insert(data.identifier(id), phrases(id)) } }
    let lines(id, pt, loose) = phrased(parts.at(data.identifier(id)), column / pt - icon-width - icon-gap - 0.05, loose)
    let plan(pt, loose) = teams.map(((team, chars)) => (
      team: team,
      rows: calc.ceil(chars.len() / 2),
      ..split(chars, id => measure(text(size: pt, entry(characters, id, column, lines: lines(id, pt, loose)))).height),
    ))
    let need(p) = p.map(t => t.height + gap * 2).sum(default: 0pt)
    let top = head-top + head-height + 0.5mm
    // The foot keeps room for the sprays and the seal.
    let room = size.height - 18mm - top

    // The largest text that fits the page, with airy line breaks if that costs no size.
    let (low, high) = (4pt, body-size)
    let loose = true
    let best = plan(high, loose)
    if need(best) > room { loose = false; best = plan(high, loose) }
    if need(best) > room {
      for _ in range(7) {
        let middle = (low + high) / 2
        if need(plan(middle, loose)) > room { high = middle } else { low = middle }
      }
      best = plan(low, loose)
    } else { low = high }
    set text(size: low)

    // A last team with a single row sits high, as the Imp does, and the sprays grow into the space under it.
    let spare = calc.max(0pt, room - need(best))
    let below = if best.last().rows == 1 { calc.min(spare * 0.7, best.last().height) } else { 0pt }
    let spare = spare - below
    let spray = if below > 6mm { 22mm } else { 19mm }
    // Arrakis is one landscape: its two halves are each 20 longer, run in behind the seal and meet there, between the seal's lace and its face.
    let under = if theme.art == "arrakis" { spray * 20 / 26 } else { 0mm }
    place(dx: sidebar + half - 26mm, dy: size.height - 36mm, image(if under > 0mm { "/backgrounds/fancy-lace.svg" } else { "/backgrounds/fancy-seal.svg" }, height: 36mm))
    place(dx: sidebar + half - 14mm - spray * 66 / 26, dy: size.height - spray, image("/backgrounds/fancy-left.svg", height: spray))
    place(dx: sidebar + half + 14mm - under, dy: size.height - spray, image("/backgrounds/fancy-right.svg", height: spray))
    if under > 0mm { place(dx: sidebar + half - 26mm, dy: size.height - 36mm, image("/backgrounds/fancy-face.svg", height: 36mm)) }

    let shares = best.map(t => t.rows + 1.5).sum(default: 1)
    let y = top
    for (i, t) in best.enumerate() {
      let tall = t.height + gap * 2 + spare * ((t.rows + 1.5) / shares)
      if i > 0 {
        place(dx: 0mm, dy: y, line(length: sidebar, stroke: 0.5pt + rgb(theme.spine).transparentize(45%)))
        place(dx: sidebar, dy: y, line(length: paper - 3mm, stroke: 0.55pt + ink.transparentize(45%)))
        place(dx: sidebar, dy: y + 0.6pt, line(length: paper - 3mm, stroke: 0.4pt + white.transparentize(55%)))
      }
      let name = upper(data.translations.keyword.at(t.team, default: "|" + t.team).split("|").last())
      let letters = name.clusters()
      let pt = calc.min(10.8pt, (tall - 4mm) / (letters.len() * 1.06))
      place(dx: 0mm, dy: y, block(width: sidebar - 3.2mm, height: tall, align(center + horizon, grid(row-gutter: 0.36 * pt, align: center, ..letters.map(l => text(font: caps, size: pt, fill: rgb(theme.spine), top-edge: "cap-height", bottom-edge: "baseline", l))))))
      // Each column spreads its own characters over the team's space.
      for (side, chars) in t.sides.enumerate() {
        if chars.len() == 0 { continue }
        let heights = chars.map(id => measure(text(size: low, entry(characters, id, column, lines: lines(id, low, loose)))).height)
        let extra = (tall - gap * 2 - heights.sum()) / chars.len()
        let at = y + gap
        for (id, h) in chars.zip(heights) {
          place(dx: left-edge + side * (column + gutter), dy: at + extra / 2, entry(characters, id, column, lines: lines(id, low, loose), balance: true))
          at += h + extra
        }
      }
      y += tall
    }

    // On the seal.
    place(dx: sidebar + half - 13mm, dy: size.height - 11.4mm, block(width: 26mm, align(center, {
      set par(leading: 0.28em)
      text(font: serif, size: 8.4pt, fill: ink, data.translations.print.at("not-first-night", default: "* Not the first night").replace("Not the first", "Not the\nfirst"))
      v(1.3mm)
      text(size: 3.6pt, fill: ink)[© Steven Medway \ bloodontheclocktower.com]
    })))
  })
}

#let on-paper(body) = {
  set page(background: image("/backgrounds/fancy-paper.jpg", width: 100%, height: 100%, fit: "stretch"))
  body
}
#let ornate(name) = text(font: "LHF Unlovable", size: 1.35em, spacing: 65%, fill: rgb(theme.title.first()), name)
#let metaLayout(name, ..rest) = on-paper(meta.layout(ornate(name), ..rest))
#let mainNightSheet(name, ..rest) = on-paper(nightsheet.layout(ornate(name), ..rest))
