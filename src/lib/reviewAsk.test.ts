import { describe, expect, it } from 'vitest'
import { answerReviewAsk, reviewAskAnswered, shouldAskForReview } from './reviewAsk'

function memory() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

describe('review ask', () => {
  it('asks on Android until answered, then never again', () => {
    const store = memory()
    expect(shouldAskForReview('android', store)).toBe(true)
    answerReviewAsk('dismissed', store)
    expect(reviewAskAnswered(store)).toBe(true)
    expect(shouldAskForReview('android', store)).toBe(false)
  })

  it('counts a review the same as a dismissal', () => {
    const store = memory()
    answerReviewAsk('reviewed', store)
    expect(shouldAskForReview('android', store)).toBe(false)
  })

  it('never asks on the web, where there is no installed app to review', () => {
    expect(shouldAskForReview('web', memory())).toBe(false)
    expect(shouldAskForReview('ios', memory())).toBe(false)
  })

  it('stays quiet when storage throws instead of asking every time', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(shouldAskForReview('android', broken)).toBe(false)
    expect(() => answerReviewAsk('dismissed', broken)).not.toThrow()
  })
})
