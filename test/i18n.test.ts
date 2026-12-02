import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { ARCHETYPES } from '../src/constants.ts'
import {
  MESSAGES,
  SUPPORTED_LOCALES,
  detectLocale,
  getHtmlLang,
  getLocale,
  getLocalePref,
  hasKey,
  resolveLocale,
  setLocalePref,
  t
} from '../src/i18n.ts'
import { createMemoryStorage, createStorageAdapter } from '../src/storage.ts'
import { PRISM_CORES, UPGRADE_CATALOG } from '../src/upgrades.ts'

function extractPlaceholders(template: string): string[] {
  const matches = [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
  return [...new Set(matches)].sort()
}

describe('Prism Ricochet Internationalization (i18n)', () => {
  it('detectLocale resolves zh-CN, zh-TW, ja-JP, en-US, fr-FR, and empty values accurately', () => {
    assert.equal(detectLocale({ languages: ['zh-CN', 'en-US'], language: 'zh-CN' }), 'zh')
    assert.equal(detectLocale({ languages: ['zh-TW'], language: 'zh-TW' }), 'zh')
    assert.equal(detectLocale({ languages: ['ZH-Hant-HK'] }), 'zh')
    assert.equal(detectLocale({ languages: ['ja-JP', 'en-US'], language: 'ja-JP' }), 'ja')
    assert.equal(detectLocale({ languages: ['JA'] }), 'ja')
    assert.equal(detectLocale({ languages: ['en-US'], language: 'en-US' }), 'en')
    assert.equal(detectLocale({ languages: ['fr-FR', 'de-DE'], language: 'fr-FR' }), 'en')
    assert.equal(detectLocale({ languages: [], language: '' }), 'en')
    assert.equal(detectLocale({ languages: null, language: null }), 'en')
    assert.equal(detectLocale({}), 'en')
  })

  it('detectLocale respects priority order: URL query > non-default documentLang > navigator.languages > navigator.language', () => {
    assert.equal(
      detectLocale({
        search: '?lang=ja',
        documentLang: 'zh-CN',
        documentLangIsDefault: false,
        languages: ['en-US']
      }),
      'ja'
    )
    assert.equal(
      detectLocale({
        search: '?locale=zh-TW',
        documentLang: 'en-US',
        documentLangIsDefault: false,
        languages: ['ja-JP']
      }),
      'zh'
    )
    assert.equal(
      detectLocale({
        search: '?lang=auto',
        documentLang: 'ja-JP',
        documentLangIsDefault: false,
        languages: ['zh-CN']
      }),
      'ja'
    )
    // Default documentLang must be ignored in favor of navigator.languages
    assert.equal(
      detectLocale({
        search: '',
        documentLang: 'en',
        documentLangIsDefault: true,
        languages: ['zh-CN'],
        language: 'zh-CN'
      }),
      'zh'
    )
    // Fallback to navigator.language when languages is empty
    assert.equal(
      detectLocale({
        search: '',
        documentLang: null,
        documentLangIsDefault: true,
        languages: [],
        language: 'ja-JP'
      }),
      'ja'
    )
    // Primary navigator language wins over secondary
    assert.equal(
      detectLocale({
        languages: ['en-US', 'zh-CN'],
        language: 'en-US'
      }),
      'en'
    )
  })

  it('zh, en, and ja dictionaries have 100% matching keys, non-empty values, and matching placeholders', () => {
    const zhKeys = Object.keys(MESSAGES.zh).sort()
    const enKeys = Object.keys(MESSAGES.en).sort()
    const jaKeys = Object.keys(MESSAGES.ja).sort()

    assert.ok(zhKeys.length > 70)
    assert.deepEqual(enKeys, zhKeys)
    assert.deepEqual(jaKeys, zhKeys)

    for (const locale of SUPPORTED_LOCALES) {
      const dict = MESSAGES[locale]
      for (const key of zhKeys) {
        const val = dict[key as keyof typeof dict]
        assert.equal(typeof val, 'string', `Expected string for ${locale}.${key}`)
        assert.ok(val.trim().length > 0, `Empty translation for ${locale}.${key}`)
        assert.deepEqual(
          extractPlaceholders(val),
          extractPlaceholders(MESSAGES.zh[key as keyof typeof MESSAGES.zh]),
          `Placeholder mismatch for ${locale}.${key}`
        )
      }
    }
  })

  it('all prism cores, archetypes, and 16 upgrades resolve to valid non-empty translations in all locales', () => {
    assert.equal(PRISM_CORES.length, 3)
    assert.equal(UPGRADE_CATALOG.length, 16)

    for (const locale of SUPPORTED_LOCALES) {
      for (const arch of Object.values(ARCHETYPES)) {
        assert.equal(hasKey(arch.nameKey), true)
        assert.ok(t(arch.nameKey, undefined, locale).trim().length > 0)
      }
      for (const core of PRISM_CORES) {
        assert.ok(t(core.nameKey, undefined, locale).trim().length > 0)
        assert.ok(t(core.taglineKey, undefined, locale).trim().length > 0)
        assert.ok(t(core.descriptionKey, undefined, locale).trim().length > 0)
      }
      for (const upg of UPGRADE_CATALOG) {
        assert.ok(t(upg.nameKey, undefined, locale).trim().length > 0)
        assert.ok(t(upg.summaryKey, undefined, locale).trim().length > 0)
      }
    }
  })

  it('template interpolation and locale preference switching work cleanly', () => {
    assert.equal(t('hud.bestWave', { wave: 12 }, 'zh'), '最高 W12')
    assert.equal(t('hud.bestWave', { wave: 12 }, 'en'), 'Best W12')
    assert.equal(t('hud.bestWave', { wave: 12 }, 'ja'), '最高 W12')
    assert.equal(t('canvas.boardClear', { bonus: 250 }, 'en'), 'CLEAR +250!')

    assert.equal(resolveLocale('auto', { language: 'ja-JP' }), 'ja')
    assert.equal(resolveLocale('zh', { language: 'en-US' }), 'zh')

    setLocalePref('ja')
    assert.equal(getLocalePref(), 'ja')
    assert.equal(getLocale(), 'ja')
    assert.equal(getHtmlLang(), 'ja')

    setLocalePref('zh')
    assert.equal(getHtmlLang(), 'zh-CN')

    setLocalePref('auto', { language: 'en-US' })
    assert.equal(getLocalePref(), 'auto')
    assert.equal(getLocale(), 'en')
    assert.equal(getHtmlLang(), 'en')
  })

  it('storage adapter remains backward-compatible with legacy prefs lacking locale field', () => {
    const mem = createMemoryStorage()
    // Simulate a v1.0.0 saved prefs object without a `locale` key
    mem.setItem(
      'prism_ricochet_prefs_v1',
      JSON.stringify({
        muted: true,
        lastCoreId: 'beam',
        lastMode: 'daily'
      })
    )

    const adapter = createStorageAdapter(mem)
    const loaded = adapter.loadPrefs()
    assert.equal(loaded.muted, true)
    assert.equal(loaded.lastCoreId, 'beam')
    assert.equal(loaded.lastMode, 'daily')
    assert.equal(loaded.locale, 'auto')

    // Persisting locale preserves existing preferences
    const updated = adapter.savePrefs({ locale: 'ja' })
    assert.equal(updated.locale, 'ja')
    assert.equal(updated.muted, true)
    assert.equal(updated.lastCoreId, 'beam')
    assert.equal(adapter.loadPrefs().locale, 'ja')

    // Invalid locale in storage falls back safely to 'auto'
    mem.setItem(
      'prism_ricochet_prefs_v1',
      JSON.stringify({
        muted: false,
        lastCoreId: 'nova',
        lastMode: 'endless',
        locale: 'klingon'
      })
    )
    const sanitized = adapter.loadPrefs()
    assert.equal(sanitized.locale, 'auto')
    assert.equal(sanitized.lastCoreId, 'nova')
  })
})
