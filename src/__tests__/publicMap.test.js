import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { repoSlug, toPublicMap } from '../../scripts/public-map.mjs'

const repo = (folder, extra = {}) => ({
  folder, path: `../${folder}`, name: folder, tagline: 'about it', notes: '', tier: 'LIVE',
  git: { branch: 'secret-plan', last_subject: 'secret work', days_since: 3 }, ...extra,
})
const run = (repos, open) =>
  toPublicMap({ generated: 'now', root: 'H:\\x', count: repos.length, repos }, new Set(open), (r) => (r.folder === 'NoRemote' ? null : `me/${r.folder.toLowerCase()}`))

describe('public ecosystem map', () => {
  it('keeps only projects known to be public', () => {
    const { publicMap, leftOut } = run([repo('Open'), repo('Hidden'), repo('NoRemote')], ['me/open'])
    expect(publicMap.repos.map((r) => r.folder)).toEqual(['Open'])
    expect(publicMap.count).toBe(1)
    expect(leftOut.map((r) => r.folder)).toEqual(['Hidden', 'NoRemote'])
  })
  it('leaves out a project whose own card says private', () => {
    expect(run([repo('Odd', { tagline: 'Private repo (confidential)' })], ['me/odd']).publicMap.repos).toEqual([])
  })
  it('drops local paths, branches and commit messages', () => {
    const text = JSON.stringify(run([repo('Open')], ['me/open']).publicMap)
    expect(text).not.toMatch(/secret|H:|\.\.\//)
    expect(text).toContain('"days_since":3')
  })
  it('blanks words that name a left-out project, but not a longer name', () => {
    const { publicMap } = run([repo('Vid-Page', { tagline: 'Vid-Page is nice', notes: 'the real one is Vid.' }), repo('Vid')], ['me/vid-page'])
    expect(publicMap.repos[0].notes).toBe('')
    expect(publicMap.repos[0].tagline).toBe('Vid-Page is nice')
  })
  it('reads GitHub remotes', () => {
    expect(repoSlug('https://github.com/Me/Some-Repo.git')).toBe('me/some-repo')
    expect(repoSlug('git@github.com:Me/Some-Repo.git')).toBe('me/some-repo')
    expect(repoSlug('https://example.com/a/b')).toBeNull()
  })
  it('the committed map holds no local-only details', () => {
    const map = JSON.parse(readFileSync('public/ecosystem-map.json', 'utf-8'))
    expect(map.root).toBeUndefined()
    for (const r of map.repos) expect([r.path, r.git.last_subject, r.git.branch]).toEqual([undefined, undefined, undefined])
  })
})
