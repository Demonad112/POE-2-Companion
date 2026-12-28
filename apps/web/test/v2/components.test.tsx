/**
 * Gilded Atlas v2, PR 3: the v2 components render the design system's markup from props alone, and leave out any slot
 * they are not given (owner decision 4: a mockup slot with no data is left out, never faked).
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Badge, Callout, CharBanner, GradeCard, GradeTrio, HitChain, GradeMark, HomeHero, Icon, ICON_NAMES, Meter, MeterList,
  ModuleCard, ModuleGrid, SplitBar, StepList, TopNav, V2Card, sortParts,
} from '@/components/v2'

const html = (el: React.ReactElement) => renderToStaticMarkup(el)
const count = (s: string, re: RegExp) => (s.match(new RegExp(re, 'g')) ?? []).length

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('Icon', () => {
  it('is decorative by default and points at public/icons/v2', () => {
    const out = html(<Icon name="defence" />)
    expect(out).toContain('alt=""')
    expect(out).toContain('src="/icons/v2/defence.svg"')
    expect(out).toContain('class="icon"')
  })

  it('takes an alt and maps the four sizes', () => {
    expect(html(<Icon name="search" alt="Search" />)).toContain('alt="Search"')
    expect(html(<Icon name="gear" size={16} />)).toContain('class="icon icon-sm"')
    expect(html(<Icon name="gear" size={28} />)).toContain('class="icon icon-lg"')
    const big = html(<Icon name="gaps" size={32} />)
    expect(big).toContain('width="32"')
    expect(big).toContain('width:32px')
  })

  it('builds URLs under the basePath', async () => {
    vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/poe-2-companion')
    vi.resetModules()
    const { Icon: Based, iconUrl } = await import('@/components/v2/Icon')
    expect(iconUrl('map')).toBe('/poe-2-companion/icons/v2/map.svg')
    expect(renderToStaticMarkup(<Based name="map" />)).toContain('src="/poe-2-companion/icons/v2/map.svg"')
  })

  it('lists exactly the 17 shipped icons', async () => {
    const { readdirSync } = await import('node:fs')
    const { join } = await import('node:path')
    const files = readdirSync(join(__dirname, '../../public/icons/v2')).map((f) => f.replace(/\.svg$/, ''))
    expect([...ICON_NAMES].sort()).toEqual(files.sort())
  })
})

describe('Badge and GradeMark', () => {
  it('defaults to gold (no tone attribute) and passes other tones', () => {
    expect(html(<Badge>Cost: a few exalts</Badge>)).toBe('<span class="badge">Cost: a few exalts</span>')
    expect(html(<Badge tone="warn">x</Badge>)).toContain('data-tone="warn"')
    expect(html(<Badge tone="solid">Patch 0.5.5</Badge>)).toContain('data-tone="solid"')
  })

  it('draws every grade as one mark, toned by its worst letter (CHAR-11)', () => {
    const out = html(<GradeMark letter="S" label="Gear grade" />)
    expect(out).toContain('class="grade-mark" data-size="md" data-tone="good"')
    expect(out.replace(/<[^>]+>/g, '')).toBe('Gear grade S')
    expect(html(<GradeMark letter="C–A" />)).toMatch(/data-tone="warn" data-range=""/)
    const none = html(<GradeMark letter={null} />)
    expect(none).toContain('<span data-seal-letter="true">—</span>')
    expect(none).not.toContain('data-tone')
  })
})

describe('GradeCard', () => {
  it('leads with the grade mark, then the category in small caps and the headline', () => {
    const out = html(<GradeCard icon="defence" category="Defence" letter="A" headline="5,182 Max Phys Hit" />)
    expect(out).toContain('data-size="lg" data-tone="good"')
    expect(out).toContain('<span class="caps">Defence</span></p>')
    expect(out).toContain('<h3 class="grade-headline">5,182 Max Phys Hit</h3>')
    expect(html(<GradeCard icon="defence" category="Defence" letter="A" scale="endgame scale" headline="h" />)).toContain('</span> · endgame scale</p>')
  })

  it('leaves out the body and its phone toggle when there is nothing under the headline', () => {
    const out = html(<GradeCard icon="gear" category="Gear" letter="B" headline="Wasted res" />)
    expect(out).not.toContain('grade-body')
    expect(out).not.toContain('<button')
  })

  it('folds the working on phones, unless the card has something to press', () => {
    const folded = html(<GradeCard icon="gear" category="Gear" letter="B" headline="h" meta={['m']} />)
    expect(folded).toContain('aria-expanded="false"')
    expect(folded).toContain('data-folded=""')
    const open = html(<GradeCard icon="gear" category="Gear" letter={null} headline="h" meta={[<button key="r">Retry</button>]} open />)
    expect(open).not.toContain('data-folded')
    expect(open).not.toContain('aria-expanded')
  })

  it('renders meta lines, a ruled trio foot and a plain badge foot', () => {
    const trio = html(
      <GradeCard
        icon="defence"
        category="Defence"
        letter="A"
        headline="h"
        meta={['EHP: 42,850']}
        foot={<GradeTrio><Meter label="Physical" value="84%" percent={84} tone="gold" /></GradeTrio>}
      />,
    )
    expect(count(trio, /class="grade-meta"/)).toBe(1)
    expect(trio).toContain('<div class="grade-foot"><div class="grade-trio">')
    const plain = html(<GradeCard icon="gear" category="Gear" letter="B" headline="h" foot={<Badge>x</Badge>} footRule={false} />)
    expect(plain).not.toContain('grade-foot')
    expect(plain).toContain('<span class="badge">x</span>')
  })
})

describe('Meter', () => {
  it('shows value / cap with its note and a clamped fill', () => {
    const out = html(<Meter label="Fire resistance" value={75} cap={75} capNote="[75%]" percent={130} tone="fire" />)
    expect(out).toContain('<span class="meter-value">75 / 75 <small>[75%]</small></span>')
    expect(out).toContain('data-tone="fire" style="width:100%"')
    expect(out).not.toContain('badge')
  })

  it('swaps a short row for the warn badge and keeps the damage colour (CHAR-13)', () => {
    const out = html(<Meter label="Chaos resistance" value={53} cap={75} percent={70.6} tone="chaos" short={{ needs: 22 }} />)
    expect(out).toContain('<span class="badge" data-tone="warn">53 / 75 · needs 22% to cap</span>')
    expect(out).not.toContain('meter-value')
    expect(out).toContain('data-tone="chaos" style="width:70.6%"')
  })

  it('names the weakest row instead of recolouring it (CHAR-13)', () => {
    const out = html(<Meter label="Physical max hit" value="5,918" percent={28} tone="physical" weakest />)
    expect(out).toContain('Physical max hit<span class="badge" data-tone="warn">Weakest</span>')
    expect(out).toContain('data-tone="physical" style="width:28%"')
  })

  it('stacks rows in a meter list with an optional 16px icon', () => {
    const out = html(<MeterList><Meter label="Chaos" value="52%" percent={52} tone="chaos" icon="chaos" /></MeterList>)
    expect(out).toContain('<div class="meter-list"><div class="meter">')
    expect(out).toContain('class="icon icon-sm"')
  })
})

describe('SplitBar', () => {
  const parts = [
    { type: 'physical', percent: 5.3 },
    { type: 'fire', percent: 0 },
    { type: 'cold', percent: 35.3 },
    { type: 'lightning', percent: 54.4 },
  ] as const

  it('sorts largest first and drops empty parts', () => {
    expect(sortParts(parts).map((p) => p.type)).toEqual(['lightning', 'cold', 'physical'])
    const out = html(<SplitBar parts={parts} total="420,111 DPS" />)
    expect([...out.matchAll(/<span data-tone="(\w+)" style="flex:([\d.]+)"/g)].map((m) => m[1])).toEqual(['lightning', 'cold', 'physical'])
    expect(out).not.toContain('fire')
  })

  it('always shows the legend with percentages and the total', () => {
    const out = html(<SplitBar parts={parts} total="420,111 DPS" />)
    expect(out).toContain('class="split-legend"')
    expect(out.replace(/<[^>]+>/g, '|')).toMatch(/54% Lightning.*35% Cold.*5% Physical.*420,111 DPS/)
    const compact = html(<SplitBar parts={parts} legend={false} />)
    expect(compact).not.toContain('split-legend')
    expect(compact).toContain('<p class="grade-meta">54% Lightning / 35% Cold / 5% Physical</p>')
  })

  it('renders nothing without a share', () => {
    expect(html(<SplitBar parts={[]} />)).toBe('')
  })
})

describe('HitChain', () => {
  it('renders two steps with one arrow and accents the last', () => {
    const out = html(<HitChain steps={[{ icon: 'avoid', text: 'Avoid 44%' }, { icon: 'breaks', text: 'Breaks at 5,182' }]} />)
    expect(count(out, /class="hit-step"/)).toBe(2)
    expect(count(out, /class="hit-arrow"/)).toBe(1)
    expect(out).toMatch(/data-tone="accent"><img[^>]*breaks\.svg[^>]*>Breaks at 5,182/)
    expect(out).not.toContain('absorb')
  })

  it('caps at three steps and renders one alone', () => {
    const step = { icon: 'breaks', text: 'x' } as const
    expect(count(html(<HitChain steps={[step, step, step, step]} />), /class="hit-step"/)).toBe(3)
    const one = html(<HitChain steps={[step]} />)
    expect(count(one, /class="hit-step"/)).toBe(1)
    expect(one).not.toContain('hit-arrow')
    expect(html(<HitChain steps={[]} />)).toBe('')
  })
})

describe('StepList', () => {
  const step = (title: string) => ({ title, desc: 'One reason.', action: <button className="btn">Find on trade</button> })

  it('marks only the first row current and shows at most three', () => {
    const out = html(<StepList steps={[step('a'), step('b'), step('c'), step('d')]} />)
    expect(count(out, /<li class="step-card"/)).toBe(3)
    expect(count(out, /data-current=""/)).toBe(1)
    expect(out).toMatch(/^<ol class="step-list"><li class="step-card" data-current=""><span class="step-num" aria-hidden="true">1<\/span>/)
    expect(out).not.toContain('>d<')
  })

  it('leaves out the description, badges and action when not given, and keeps the action last', () => {
    const bare = html(<StepList steps={[{ title: 'Swap your body armour' }]} />)
    expect(bare).not.toContain('step-desc')
    expect(bare).not.toContain('step-meta')
    const full = html(<StepList steps={[{ ...step('a'), badges: [<Badge key="c">Cost: 2 ex</Badge>] }]} />)
    expect(full).toMatch(/<div class="step-meta"><span class="badge">Cost: 2 ex<\/span><\/div><button class="btn">Find on trade<\/button><\/li>/)
  })
})

describe('Callout and V2Card', () => {
  it('picks the icon from the tone and keeps the status word as the title', () => {
    const good = html(<Callout tone="good" title="Holding up">Life is stable.</Callout>)
    expect(good).toContain('data-tone="good"')
    expect(good).toContain('holding-up.svg')
    expect(good).toContain('<p class="callout-title">Holding up</p>')
    expect(html(<Callout tone="warn" title="Gaps">x</Callout>)).toContain('gaps.svg')
  })

  it('keeps the aside out of the heading', () => {
    const out = html(<V2Card title="Max Effective Hit Taken" aside={<Badge>x</Badge>}>body</V2Card>)
    expect(out).toContain('<h2>Max Effective Hit Taken</h2>')
    expect(html(<V2Card title="Resistances &amp; Cap">body</V2Card>)).not.toContain('margin-left')
  })
})

describe('Home pieces', () => {
  it('renders the hero over the star map with both lines and the actions', () => {
    const out = html(<HomeHero />)
    expect(out).toContain('<span class="hero-line-1">Path of Exile 2</span><span class="hero-line-2">Endgame Companion</span>')
    expect(out).toContain('url(/images/starmap.svg)')
    expect(out).toContain('<p class="hero-motto">Stay sane exile</p>')
  })

  it('makes the whole module card the link and gives each tool its own figure', () => {
    const card = (t: 'campaign' | 'atlas') => <ModuleCard key={t} icon="map" figure={t} title={t} desc="Acts 1–6 progress" count="1 saved" href="/campaign" />
    const out = html(<ModuleGrid>{[card('campaign'), card('atlas')]}</ModuleGrid>)
    expect(out).toContain('<div class="module-grid" style="--n:2">')
    expect(out).toMatch(/<a class="module-card" href="\/campaign">.*<h2 class="module-title">campaign<\/h2>.*Open <span aria-hidden="true">→<\/span><\/span><\/div><\/a>/)
    const figures = out.match(/<svg class="module-deco".*?<\/svg>/g)!
    expect(new Set(figures.map((f) => f.replace(/ data-figure="\w+"/, ''))).size).toBe(2)
  })
})

describe('Shells', () => {
  it('marks one current nav link and fills only the slots given', () => {
    const out = html(<TopNav links={[{ href: '/start', label: 'Start here' }, { href: '/character', label: 'Character', current: true }]} patch="Patch 0.5.5" />)
    expect(count(out, /aria-current="page"/)).toBe(1)
    expect(out).toContain('<a aria-current="page" href="/character">Character</a>')
    expect(out).toContain('<span class="badge" data-tone="solid">Patch 0.5.5</span>')
    expect(out).toContain('src="/images/logo.svg"')
    expect(html(<TopNav links={[]} />)).not.toContain('badge')
  })

  it('is one navigation landmark, names the brand, and labels icon links by their text', () => {
    const out = html(
      <TopNav
        label="Primary"
        links={[{ href: '/builds', label: 'Builds', icon: <svg /> }]}
        status={<span>Offline</span>}
        account={<button type="button" aria-label="Menu" />}
      />
    )
    expect(out).toContain('<nav class="topnav v2" aria-label="Primary">')
    expect(count(out, /<nav/)).toBe(1)
    expect(out).toContain('aria-label="PoE2 Endgame Companion"')
    expect(out).toContain('<a aria-label="Builds" href="/builds"><svg></svg><span class="nav-label">Builds</span></a>')
    expect(out.indexOf('nav-label')).toBeLessThan(out.indexOf('Offline'))
    expect(out.indexOf('Offline')).toBeLessThan(out.indexOf('aria-label="Menu"'))
  })

  it('renders the banner with the defence avatar and the star map', () => {
    const out = html(<CharBanner name="Martial Artist · Level 90" meta="Overview · S2 league" tabs={<nav className="subtabs" />} />)
    expect(out).toContain('<h1 class="cb-title" tabindex="-1">Martial Artist · Level 90</h1>')
    expect(out).toContain('/icons/v2/defence.svg')
    expect(out).toContain('url(/images/starmap.svg)')
    expect(out).toContain('<nav class="subtabs"></nav>')
    expect(out).not.toContain('cb-actions')
  })
})
