import { expect, test } from 'vitest'
import { slugify } from '@/lib/slugify'

test('handles Icelandic letters in upper and lower case', () => {
  expect(slugify('Ásinn')).toBe('asinn')
  expect(slugify('Þrír Frakkar')).toBe('thrir-frakkar')
  expect(slugify('Óðinn & co.')).toBe('odinn-co')
  expect(slugify('Ægir')).toBe('aegir')
  expect(slugify('Ölverk')).toBe('olverk')
  expect(slugify('Ðak')).toBe('dak')
})

test('produces ASCII kebab-case and trims dashes', () => {
  expect(slugify('  --Café & Bar!!--  ')).toBe('cafe-bar')
})
