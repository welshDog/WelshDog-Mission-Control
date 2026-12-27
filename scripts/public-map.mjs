// public-map.mjs: the version of the ecosystem map that is safe to publish.
//
// This repo is public and the site serves public/ecosystem-map.json, so only
// projects that are public on GitHub may appear in it. Anything we can't prove
// is public is left out.

const REPO_FIELDS = ['folder', 'name', 'emoji', 'tagline', 'category', 'stack', 'first_doc', 'tier', 'url', 'notes', 'has_manifest', 'is_git']
const GIT_FIELDS = ['last_date', 'days_since', 'commits_30d', 'has_commits']
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => k in (obj ?? {})).map((k) => [k, obj[k]]))

/** "owner/repo" in lower case from a GitHub remote URL, or null. */
export function repoSlug(remoteUrl) {
  const m = /github\.com[/:]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i.exec(remoteUrl ?? '')
  return m ? `${m[1]}/${m[2]}`.toLowerCase() : null
}

/**
 * @param {object} map           the full map from gen_repo_map.py
 * @param {Set<string>} publicSlugs  our public repos, as lower-case "owner/repo"
 * @param {(repo: object) => string|null} slugOf  which GitHub repo a project is
 */
export function toPublicMap(map, publicSlugs, slugOf) {
  // A project whose own card calls it private stays out, whatever GitHub says.
  const isPublic = (r) => publicSlugs.has(slugOf(r)) && !/\b(private|confidential|proprietary)\b/i.test(r.tagline ?? '')
  const kept = map.repos.filter(isPublic)
  const leftOut = map.repos.filter((r) => !isPublic(r))

  // A public project's words can still name a private one: blank those words.
  const names = leftOut.flatMap((r) => [r.folder, r.name]).filter(Boolean)
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const namesPrivate = (s) => names.some((n) => new RegExp(`(^|[^\\w-])${escape(n)}($|[^\\w-])`, 'i').test(s ?? ''))

  const repos = kept.map((r) => {
    const out = { ...pick(r, REPO_FIELDS), git: pick(r.git, GIT_FIELDS) }
    for (const k of ['tagline', 'notes']) if (namesPrivate(out[k])) out[k] = ''
    return out
  })
  return { publicMap: { generated: map.generated, generator: map.generator, count: repos.length, repos }, leftOut }
}
